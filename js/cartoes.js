/* Desenha a lista de registros em cartões, com busca e filtros por chip. */
App.cartoes = {
  /* Colunas filtráveis: status/publico e flags. */
  colunasFiltro(t) {
    const u = App.utils;
    return t.colunas.filter(c => /^(status|publico)$/i.test(c.nome) || u.ehFlag(c.nome));
  },
  norm(c, v) {
    const u = App.utils;
    return u.ehFlag(c.nome) ? (u.verdadeiro(v) ? 'Sim' : 'Não') : String(v ?? '').trim().toLowerCase();
  },
  chips(box, t, filtros) {
    const u = App.utils;
    if (!t) { box.innerHTML = ''; return; }
    box.innerHTML = this.colunasFiltro(t).map(c => {
      const vals = [...new Set(t.registros.map(r => this.norm(c, r[c.chave])).filter(Boolean))].sort();
      return vals.map(v => `<button class="chip" data-chave="${u.esc(c.chave)}" data-val="${u.esc(v)}" aria-pressed="${filtros[c.chave] === v}">${u.esc(c.nome)}: ${u.esc(v)}</button>`).join('');
    }).join('');
  },
  filtrar(t, busca, filtros) {
    const termo = busca.trim().toLowerCase();
    return t.registros.filter(r =>
      (!termo || t.colunas.some(c => String(r[c.chave]).toLowerCase().includes(termo))) &&
      Object.entries(filtros).every(([k, v]) => { const c = t.colunas.find(x => x.chave === k); return !c || this.norm(c, r[k]) === v; }));
  },
  render(box, t, busca, filtros, offline) {
    const u = App.utils;
    if (!t) { box.innerHTML = '<p class="vazio">Esta aba não tem tabelas com cabeçalho na linha 1.</p>'; return; }
    const regs = this.filtrar(t, busca, filtros);
    if (!regs.length) { box.innerHTML = `<p class="vazio">${t.registros.length ? 'Nenhum registro encontrado.' : 'Tabela vazia. Toque em “+” para criar.'}</p>`; return; }
    const dica = offline ? ' disabled title="Disponível quando houver internet"' : '';
    box.innerHTML = regs.map(r => {
      const formulas = r._formulas || [];
      const tit = t.colunas.find(c => String(r[c.chave] ?? '').trim() !== '');
      const pares = t.colunas.filter(c => c !== tit && String(r[c.chave] ?? '') !== '').map(c => {
        const f = formulas.includes(c.chave);
        return `<div class="par${f ? ' formula' : ''}"><dt>${u.esc(c.nome)}${f ? ' <span class="fx" title="Fórmula (somente leitura)">fx</span>' : ''}</dt><dd>${this.celula(c.nome, r[c.chave])}</dd></div>`;
      }).join('');
      return `<article class="cartao" data-linha="${r._linha}">
        <h3 class="cartao-titulo">${tit ? this.celula(tit.nome, r[tit.chave], true) : '(vazio)'}</h3>
        <dl>${pares}</dl>
        <div class="cartao-acoes">
          <button class="btn" data-acao="editar"${dica}>Editar</button>
          <button class="btn btn-perigo" data-acao="limpar"${dica}>Limpar</button>
        </div>${offline ? '<p class="dica">Disponível quando houver internet</p>' : ''}</article>`;
    }).join('');
  },
  celula(nome, v, titulo) {
    const u = App.utils;
    if (v === '' || v === null || v === undefined) return '';
    if (u.ehSegredo(nome)) return `<button class="segredo" data-segredo="${u.esc(v)}" aria-label="Revelar ${u.esc(nome)} e copiar">••••••••</button>`;
    if (u.pill(nome, v)) return u.pill(nome, v);
    if (u.ehFlag(nome)) return u.verdadeiro(v) ? '<span class="pill pill-ok">Sim</span>' : '<span class="pill pill-off">Não</span>';
    if (u.ehLink(v)) return `<a class="lnk" href="${u.esc(v)}" target="_blank" rel="noopener" data-link="${u.esc(v)}">${u.esc(v)}</a>`;
    if (u.ehCopiavel(nome)) return `<span class="copiavel" role="button" tabindex="0" data-copiar="${u.esc(v)}">${u.esc(v)}</span>`;
    return u.esc(v);
  },
  copiar(valor) {
    const ok = () => App.utils.toast('Copiado');
    if (navigator.clipboard?.writeText) navigator.clipboard.writeText(valor).then(ok, () => App.utils.toast('Não foi possível copiar', true));
    else App.utils.toast('Cópia indisponível neste navegador', true);
  },
  /* Segredo: exige biometria/PIN se ativo, revela por 4s e copia. */
  async revelar(btn) {
    if (!(await App.bloqueio.verificar())) return App.utils.toast('Verificação cancelada ou falhou', true);
    const v = btn.dataset.segredo;
    this.copiar(v); btn.textContent = v;
    setTimeout(() => { btn.textContent = '••••••••'; }, 4000);
  }
};
