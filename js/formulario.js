/* Bottom sheet de criar/editar. Mesmas regras do contrato: só alterados (editar), só preenchidos (criar), sem fórmulas. */
App.formulario = {
  tipoCampo(nome) {
    const u = App.utils;
    if (u.ehSegredo(nome)) return ['password', 'text'];
    if (/e-?mail/i.test(nome)) return ['email', 'email'];
    if (/link|url|site/i.test(nome)) return ['url', 'url'];
    if (/^(qtd|total|numero)/i.test(nome)) return ['text', 'numeric'];
    return ['text', 'text'];
  },
  abrir(modo, tabela, registro) {
    const u = App.utils, dlg = document.getElementById('dlgForm');
    const campos = tabela.colunas.map((c, i) => {
      const v = registro ? registro[c.chave] : '';
      const formula = registro ? (registro._formulas || []).includes(c.chave)
        : tabela.registros.length > 0 && tabela.registros.every(r => (r._formulas || []).includes(c.chave));
      const id = 'f' + i;
      if (u.ehFlag(c.nome)) return `<div class="campo campo-flag"><label for="${id}">${u.esc(c.nome)}</label>
        <input type="checkbox" role="switch" id="${id}" data-i="${i}" ${u.verdadeiro(v) ? 'checked' : ''} ${formula ? 'disabled' : ''}></div>`;
      const [tipo, modoInp] = this.tipoCampo(c.nome);
      return `<div class="campo"><label for="${id}">${u.esc(c.nome)}${formula ? ' <span class="fx">fx</span>' : ''}</label>
        <input type="${tipo}" inputmode="${modoInp}" id="${id}" data-i="${i}" value="${u.esc(v)}" autocomplete="off" autocapitalize="none" ${formula ? 'disabled' : ''}>
        ${formula ? '<span class="dica">Coluna de fórmula, somente leitura.</span>' : ''}</div>`;
    }).join('');
    dlg.innerHTML = `<form method="dialog"><div class="alca" aria-hidden="true"></div>
      <h2>${modo === 'criar' ? 'Novo registro' : 'Editar registro'}</h2>
      <div class="campos">${campos}</div>
      <div class="rodape"><button type="button" class="btn" data-fechar>Cancelar</button><button type="submit" class="btn btn-primario">Salvar</button></div></form>`;
    dlg.showModal();
    dlg.querySelector('[data-fechar]').onclick = () => dlg.close();
    dlg.querySelector('form').onsubmit = async ev => {
      ev.preventDefault();
      const btn = ev.submitter; btn.disabled = true;
      try { await this.salvar(modo, tabela, registro, dlg); dlg.close(); u.toast('Salvo'); await App.recarregar(); }
      catch (e) { u.toast(this.msg(e), true); }
      btn.disabled = false;
    };
  },
  msg(e) {
    if (/planilha mudou/i.test(e.message)) return 'A planilha mudou. Atualize a lista e tente de novo.';
    if (e instanceof TypeError) return 'Sem conexão com a planilha. Verifique a internet.';
    return e.message;
  },
  lerCampos(tabela, dlg) {
    return [...dlg.querySelectorAll('[data-i]')].filter(el => !el.disabled).map(el => {
      const c = tabela.colunas[el.dataset.i];
      return { coluna: c.indice, cabecalho: c.nome, valor: el.type === 'checkbox' ? el.checked : el.value, chave: c.chave };
    });
  },
  async salvar(modo, tabela, registro, dlg) {
    const aba = App.state.aba().nome, todos = this.lerCampos(tabela, dlg);
    const strip = ({ chave, ...resto }) => resto;
    const erro = todos.find(a => typeof a.valor === 'string' && a.valor.trim().startsWith('='));
    if (erro) throw new Error('Texto iniciado em “=” não é aceito (campo ' + erro.cabecalho + ').');
    if (modo === 'editar') {
      const mudou = todos.filter(a => typeof a.valor === 'boolean'
        ? a.valor !== App.utils.verdadeiro(registro[a.chave]) : String(a.valor) !== String(registro[a.chave] ?? ''));
      if (!mudou.length) throw new Error('Nada foi alterado.');
      return App.api.atualizar(aba, registro._linha, mudou.map(strip));
    }
    const preenchidos = todos.filter(a => a.valor !== '' && a.valor !== false);
    if (!preenchidos.length) throw new Error('Preencha ao menos um campo.');
    const ini = tabela.colunas[0].indice, fim = tabela.colunas[tabela.colunas.length - 1].indice;
    return App.api.criar(aba, ini, fim, preenchidos.map(strip));
  },
  async limpar(tabela, registro) {
    if (!confirm('Limpar os dados desta linha? Fórmulas são preservadas.')) return;
    const ini = tabela.colunas[0].indice, fim = tabela.colunas[tabela.colunas.length - 1].indice;
    await App.api.limpar(App.state.aba().nome, registro._linha, ini, fim);
    App.utils.toast('Registro limpo');
    await App.recarregar();
  }
};
