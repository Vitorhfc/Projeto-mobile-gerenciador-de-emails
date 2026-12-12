/* Entrada: SWR, offline, eventos, conexão, bloqueio e pull-to-refresh. */
(function () {
  const S = App.state, U = App.utils, $ = id => document.getElementById(id);
  let primeira = true, assinatura = '';
  const hora = t => new Date(t).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
  const semRede = () => S.offline || !navigator.onLine;

  function ajustarSelecao() {
    S.abaIdx = Math.max(0, Math.min(S.abaIdx, S.abas.length - 1));
    S.tabelaIdx = Math.min(S.tabelaIdx, Math.max(0, (S.aba()?.tabelas.length || 1) - 1));
  }

  /* Mostra o cache na hora e SEMPRE busca na planilha em seguida. */
  App.recarregar = async function () {
    if (S.atualizando) return;
    if (!S.abas.length) {
      const salvo = App.cache.ler();
      if (salvo) { S.abas = salvo.abas; S.salvoEm = salvo.salvoEm; ajustarSelecao(); desenhar(); }
      else $('conteudo').innerHTML = U.esqueleto();
    }
    S.atualizando = true; faixa();
    try {
      const r = await App.api.listar();
      S.abas = r.abas; S.salvoEm = Date.now(); S.offline = false;
      App.cache.gravar(r.abas); ajustarSelecao();
    } catch (e) {
      if (S.abas.length) S.offline = true;
      else $('conteudo').innerHTML = `<p class="vazio">Não foi possível carregar: ${U.esc(e.message)}<br>Confira a internet, a URL e o token em Conexão.</p>`;
    }
    S.atualizando = false;
    if (S.abas.length) desenhar(); else faixa();
  };

  function faixa() {
    const f = $('faixa');
    const [cls, txt] = !App.config.completa() ? ['', 'Desconectado']
      : S.atualizando ? ['carregando', 'Atualizando…']
      : semRede() ? ['offline', S.salvoEm ? 'Offline, dados de ' + hora(S.salvoEm) : 'Offline']
      : S.salvoEm ? ['online', 'Atualizado às ' + hora(S.salvoEm)] : ['', ''];
    f.className = 'faixa ' + cls; f.textContent = txt; f.hidden = !txt;
    document.body.classList.toggle('sem-escrita', semRede());
    $('btnNovo').disabled = semRede() || !S.tabela();
    $('btnNovo').title = semRede() ? 'Disponível quando houver internet' : 'Novo registro';
  }

  function montarNav() {
    const nav = $('listaAbas'), assin = S.abas.map(a => a.nome).join('|');
    if (assin !== assinatura) {
      assinatura = assin;
      nav.innerHTML = S.abas.map((a, i) => `<button class="aba-item" data-aba="${i}">${U.icone(a.nome)}<span>${U.esc(a.nome)}</span></button>`).join('');
    }
    [...nav.children].forEach((b, i) => b.setAttribute('aria-current', String(i === S.abaIdx)));
  }

  function desenhar() {
    primeira = false; montarNav();
    const a = S.aba(), t = S.tabela();
    $('tabelas').innerHTML = a && a.tabelas.length > 1 ? a.tabelas.map((x, i) =>
      `<button class="tab" role="tab" data-tab="${i}" aria-selected="${i === S.tabelaIdx}">${U.esc(x.colunas[0].nome)} (${x.totalRegistros})</button>`).join('') : '';
    $('tituloAba').textContent = a ? a.nome : 'Painel';
    $('subAba').textContent = t ? t.totalRegistros + ' registros' : '';
    App.cartoes.chips($('chips'), t, S.filtros);
    App.cartoes.render($('conteudo'), t, S.busca, S.filtros, semRede());
    faixa();
  }

  function trocar() { S.busca = ''; S.filtros = {}; $('busca').value = ''; desenhar(); $('principal').scrollTop = 0; }

  $('listaAbas').onclick = e => { const b = e.target.closest('[data-aba]'); if (b) { S.abaIdx = +b.dataset.aba; S.tabelaIdx = 0; trocar(); } };
  $('tabelas').onclick = e => { const b = e.target.closest('[data-tab]'); if (b) { S.tabelaIdx = +b.dataset.tab; trocar(); } };
  $('busca').oninput = e => { S.busca = e.target.value; desenhar(); };
  $('chips').onclick = e => {
    const b = e.target.closest('[data-chave]'); if (!b) return;
    const { chave, val } = b.dataset;
    if (S.filtros[chave] === val) delete S.filtros[chave]; else S.filtros[chave] = val;
    desenhar();
  };
  $('btnNovo').onclick = () => App.formulario.abrir('criar', S.tabela());

  /* Ações nos cartões */
  let longo = false, timer;
  $('conteudo').addEventListener('pointerdown', e => {
    const l = e.target.closest('[data-link]'); if (!l) return;
    longo = false; timer = setTimeout(() => { longo = true; App.cartoes.copiar(l.dataset.link); }, 550);
  });
  ['pointerup', 'pointercancel', 'pointermove'].forEach(ev => $('conteudo').addEventListener(ev, () => clearTimeout(timer)));
  $('conteudo').addEventListener('contextmenu', e => { if (e.target.closest('[data-link]')) e.preventDefault(); });
  $('conteudo').onclick = e => {
    if (longo) { longo = false; e.preventDefault(); return; }
    const seg = e.target.closest('[data-segredo]'); if (seg) return App.cartoes.revelar(seg);
    const cp = e.target.closest('[data-copiar]'); if (cp) return App.cartoes.copiar(cp.dataset.copiar);
    const b = e.target.closest('[data-acao]'); if (!b || b.disabled) return;
    const reg = S.tabela().registros.find(r => r._linha === +b.closest('[data-linha]').dataset.linha);
    if (b.dataset.acao === 'editar') App.formulario.abrir('editar', S.tabela(), reg);
    else App.formulario.limpar(S.tabela(), reg).catch(err => U.toast(App.formulario.msg(err), true));
  };
  $('conteudo').onkeydown = e => { const cp = e.target.closest?.('[data-copiar]'); if (cp && e.key === 'Enter') App.cartoes.copiar(cp.dataset.copiar); };

  /* Pull-to-refresh */
  (function () {
    const p = $('principal'), ind = $('ptr'); let y0 = null, dy = 0;
    p.addEventListener('touchstart', e => { y0 = p.scrollTop === 0 ? e.touches[0].clientY : null; dy = 0; }, { passive: true });
    p.addEventListener('touchmove', e => {
      if (y0 === null) return;
      dy = Math.max(0, e.touches[0].clientY - y0);
      ind.style.transform = `translateY(${Math.min(dy, 90) - 40}px)`; ind.style.opacity = Math.min(dy / 70, 1);
    }, { passive: true });
    p.addEventListener('touchend', () => {
      if (y0 !== null && dy > 70) App.recarregar();
      ind.style.transform = ''; ind.style.opacity = 0; y0 = null;
    });
  })();

  /* Online/offline */
  window.addEventListener('online', () => { if (App.config.completa()) App.recarregar(); else faixa(); });
  window.addEventListener('offline', faixa);

  /* Conexão */
  function abrirConfig() {
    const c = App.config.ler(), dlg = $('dlgConfig'), bio = App.bloqueio;
    dlg.innerHTML = `<form method="dialog"><div class="alca" aria-hidden="true"></div><h2>Conexão</h2>
      <div class="campos"><div class="campo"><label for="cUrl">URL do Web App (Apps Script)</label><input type="url" id="cUrl" inputmode="url" autocapitalize="none" value="${U.esc(c.url || '')}"></div>
      <div class="campo"><label for="cTok">Token (API_TOKEN)</label><input type="password" id="cTok" autocapitalize="none" value="${U.esc(c.token || '')}"></div>
      <span class="dica">Salvo só neste aparelho. O cache offline contém senhas em texto.</span>
      ${bio.suportado() ? `<div class="campo campo-flag"><label for="cBio">Exigir biometria/PIN</label><input type="checkbox" role="switch" id="cBio" ${bio.ativo() ? 'checked' : ''}></div>` : '<span class="dica">Biometria indisponível (requer HTTPS e aparelho compatível).</span>'}</div>
      <div class="rodape rodape-col"><button class="btn btn-primario">Conectar</button>
      <button type="button" class="btn" data-limpar>Limpar dados salvos</button>
      <button type="button" class="btn btn-perigo" data-desconectar>Desconectar</button>
      <button type="button" class="btn" data-fechar>Fechar</button></div></form>`;
    dlg.showModal();
    dlg.querySelector('[data-fechar]').onclick = () => dlg.close();
    dlg.querySelector('[data-limpar]').onclick = () => { App.cache.limpar(); U.toast('Dados salvos removidos'); };
    dlg.querySelector('[data-desconectar]').onclick = () => {
      localStorage.removeItem(App.config.CHAVE); App.cache.limpar(); App.bloqueio.desativar();
      S.abas = []; S.salvoEm = null; S.offline = false; assinatura = '';
      $('listaAbas').innerHTML = ''; $('conteudo').innerHTML = '<p class="vazio">Desconectado.</p>'; $('tabelas').innerHTML = ''; $('chips').innerHTML = '';
      dlg.close(); faixa(); abrirConfig();
    };
    dlg.querySelector('form').onsubmit = async () => {
      const cb = $('cBio');
      if (cb) {
        if (cb.checked && !bio.ativo()) { try { await bio.ativar(); } catch (_) { U.toast('Não foi possível ativar a biometria', true); } }
        if (!cb.checked && bio.ativo()) bio.desativar();
      }
      App.config.gravar($('cUrl').value, $('cTok').value);
      S.abas = []; assinatura = ''; primeira = true; App.recarregar();
    };
  }
  $('btnConfig').onclick = abrirConfig;

  /* Bloqueio ao abrir */
  async function iniciar() {
    if (App.bloqueio.ativo()) {
      const tela = $('bloqueio'); tela.hidden = false;
      const tentar = async () => { if (await App.bloqueio.verificar()) { tela.hidden = true; seguir(); } };
      $('btnDesbloquear').onclick = tentar; tentar();
    } else seguir();
  }
  function seguir() { faixa(); if (App.config.completa()) App.recarregar(); else abrirConfig(); }

  if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
  iniciar();
})();
