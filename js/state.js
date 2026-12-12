/* Estado único. Mesmo contrato do app web, mais `filtros` (chips de status/flag). */
App.state = {
  abas: [], abaIdx: 0, tabelaIdx: 0, busca: '',
  filtros: {},        // { [chave]: valorNormalizado }
  salvoEm: null, atualizando: false, offline: false,
  aba() { return this.abas[this.abaIdx]; },
  tabela() { const a = this.aba(); return a && a.tabelas[this.tabelaIdx]; }
};
