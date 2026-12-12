/* Guarda URL do Web App e token no localStorage do navegador. */
window.App = window.App || {};
App.config = {
  CHAVE: 'painel_config',
  ler() {
    try { return JSON.parse(localStorage.getItem(this.CHAVE)) || {}; }
    catch (_) { return {}; }
  },
  gravar(url, token) {
    localStorage.setItem(this.CHAVE, JSON.stringify({ url: url.trim(), token: token.trim() }));
  },
  completa() { const c = this.ler(); return !!(c.url && c.token); }
};
