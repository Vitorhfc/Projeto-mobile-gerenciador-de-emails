/* Funções auxiliares sem dependência de estado. */
const ICONES = {
  email: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/>',
  netlify: '<path d="M12 3 3 8v8l9 5 9-5V8z"/><path d="M12 12 3 8m9 4 9-4m-9 4v9"/>',
  github: '<circle cx="6" cy="5" r="2"/><circle cx="6" cy="19" r="2"/><circle cx="18" cy="9" r="2"/><path d="M6 7v10M18 11c0 4-6 3-12 6"/>',
  sites: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18"/>',
  tabela: '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M3 10h18M9 4v16"/>'
};
App.utils = {
  /* Ícone do menu pelo nome da aba; desconhecidas recebem o ícone de tabela. */
  icone(nome) {
    const t = String(nome).toLowerCase();
    const d = ICONES[/mail/.test(t) ? 'email' : /netlify/.test(t) ? 'netlify' : /git/.test(t) ? 'github' : /site/.test(t) ? 'sites' : 'tabela'];
    return `<svg class="ico" viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
  },
  esqueleto() {
    return '<div class="esqueleto">' + [0, 1, 2, 3, 4, 5, 6].map(i => `<div class="sk" style="--i:${i}"></div>`).join('') + '</div>';
  },
  ehCopiavel(nome) { return /email|login/i.test(nome); },
  esc(v) {
    return String(v ?? '').replace(/[&<>"']/g, c =>
      ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  },
  ehSegredo(nome) { return /senha|token|secret/i.test(nome); },
  ehFlag(nome) { return /^(logado|publicado)|flg/i.test(nome); },
  verdadeiro(v) { return v === true || /^(true|sim|x|1)$/i.test(String(v).trim()); },
  pill(nome, v) {
    const t = String(v).trim().toLowerCase();
    if (!/^(status|publico)$/i.test(nome)) return null;
    const cls = /finaliz|public|ativo/.test(t) && t !== 'privado' ? 'ok' : /desenvolv|andamento/.test(t) ? 'warn' : 'off';
    return `<span class="pill pill-${cls}">${this.esc(v)}</span>`;
  },
  ehLink(v) { return /^https?:\/\//i.test(String(v)); },
  toast(msg, erro) {
    const t = document.getElementById('toast');
    t.textContent = msg;
    t.className = 'toast on' + (erro ? ' erro' : '');
    clearTimeout(this._t);
    this._t = setTimeout(() => t.classList.remove('on'), 3200);
  }
};
