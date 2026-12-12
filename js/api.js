/* Comunicação com o Google Apps Script (ver contexto.md > "Contrato da API"). */
App.api = {
  async listar(aba) {
    const { url, token } = App.config.ler();
    const q = new URLSearchParams({ token });
    if (aba) q.set('sheet', aba);
    const r = await fetch(url + '?' + q);
    return this._ler(r);
  },
  /* POST como text/plain evita preflight de CORS. */
  async enviar(acao, dados) {
    const { url, token } = App.config.ler();
    const r = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify({ token, acao, ...dados })
    });
    return this._ler(r);
  },
  atualizar(sheet, linha, alteracoes) { return this.enviar('atualizar', { sheet, linha, alteracoes }); },
  criar(sheet, colunaInicio, colunaFim, valores) { return this.enviar('criar', { sheet, colunaInicio, colunaFim, valores }); },
  limpar(sheet, linha, colunaInicio, colunaFim) { return this.enviar('limpar', { sheet, linha, colunaInicio, colunaFim }); },
  async _ler(resp) {
    const json = await resp.json();
    if (!json.sucesso) throw new Error(json.erro || 'Erro desconhecido.');
    return json;
  }
};
