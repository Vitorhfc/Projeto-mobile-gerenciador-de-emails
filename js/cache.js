/* Cache da resposta inteira do GET (mesma chave e forma do app web). Nunca decide se faz GET. */
App.cache = {
  CHAVE: 'painel_cache',
  avisou: false,
  ler() {
    try {
      const c = JSON.parse(localStorage.getItem(this.CHAVE));
      return c && Array.isArray(c.abas) && c.url === App.config.ler().url ? c : null;
    } catch (_) { return null; }
  },
  gravar(abas) {
    try {
      localStorage.setItem(this.CHAVE, JSON.stringify({ url: App.config.ler().url, salvoEm: Date.now(), abas }));
      return true;
    } catch (_) {
      if (!this.avisou) { this.avisou = true; App.utils.toast('Sem espaço para salvar dados offline. O app segue online.', true); }
      return false;
    }
  },
  limpar() { localStorage.removeItem(this.CHAVE); }
};
