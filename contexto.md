# contexto.md — Painel Mobile (PWA)

> Documento de contexto para IA. Leia inteiro antes de alterar qualquer arquivo. Mesma API e modelo de dados do `painel/contexto.md` (web); lá está o contrato completo do Apps Script.

## 1. Objetivo e stack
PWA em HTML + CSS + JS puro (sem build, scripts clássicos, tudo em `window.App`), instalável e com leitura offline. Escolhida porque reaproveita `config.js`, `api.js` e `utils.js` **sem alteração** e `state.js` com um campo extra (`filtros`), sem lojas de apps. Requer HTTPS (ou localhost) para service worker, instalação e biometria.

## 2. Estrutura
```
painel-mobile/
├── index.html          # Topo (título, busca, tabs, chips, faixa), lista, FAB, barra de abas, <dialog> sheets, bloqueio, toast
├── manifest.json       # Nome, ícones, display standalone
├── sw.js               # Service worker: pré-cache do app shell (cache-first), versionado
├── contexto.md         # Este arquivo
├── icons/              # icon-192, icon-512, icon-maskable-512 (PNG)
├── css/
│   ├── base.css        # Tokens (cores, fontes), tema escuro, reduced-motion
│   └── mobile.css      # Layout mobile, cartões, chips, sheets, FAB, switches, toast
└── js/
    ├── config.js       # (igual ao web) App.config — URL e token em localStorage `painel_config`
    ├── api.js          # (igual ao web) App.api — GET/POST; token vai no corpo do POST
    ├── utils.js        # (igual ao web) App.utils — esc, detectores, pill, icone, toast
    ├── state.js        # App.state — como o web + `filtros`
    ├── cache.js        # App.cache — cópia do GET em `painel_cache`; avisa uma vez se a cota estourar
    ├── bloqueio.js     # App.bloqueio — biometria/PIN via WebAuthn (opcional)
    ├── cartoes.js      # App.cartoes — cartões, chips, busca/filtro, revelar/copiar
    ├── formulario.js   # App.formulario — bottom sheet criar/editar/limpar
    └── main.js         # Entrada: SWR, offline, eventos, conexão, pull-to-refresh, bloqueio
```
Ordem de carga: config → cache → utils → api → state → bloqueio → cartoes → formulario → main.

## 3. Fluxo de cache e offline
1. **Cache de dados** (`cache.js`): guarda `{ url, salvoEm, abas }` (resposta inteira). Descartado se a URL mudar. Nunca decide se faz GET.
2. **Stale-while-revalidate** (`App.recarregar` em `main.js`): sem dados na tela e com cache válido, desenha na hora; **sempre** faz o GET em seguida; sucesso troca `state.abas`, regrava o cache e redesenha; falha com dados na tela marca `offline`.
3. **Faixa fixa** `#faixa`: “Atualizando…”, “Atualizado às HH:MM” ou “Offline, dados de HH:MM”. Eventos `online`/`offline` do navegador atualizam a faixa; ao voltar a conexão, novo GET.
4. **Offline**: busca, chips, navegação, copiar/revelar senhas e abrir links funcionam com os dados salvos.
5. **Escrita**: criar/editar/limpar exigem internet. Offline, FAB e botões ficam desabilitados com “Disponível quando houver internet”. Sem fila. Após cada escrita OK: `App.recarregar()` (GET + regrava cache).
6. **Service worker** (`sw.js`): pré-cache de HTML/CSS/JS/ícones/manifest, cache-first. Trata só GET de mesma origem; **o Apps Script nunca passa pelo SW** (vai direto à rede). Para publicar nova versão do app, mude `VERSAO` em `sw.js` e inclua novos arquivos em `SHELL`.
7. **Cota**: se `localStorage` estourar, avisa uma vez e segue online. Se passar de ~3 MB, migrar `cache.js` para IndexedDB mantendo a mesma forma `{url, salvoEm, abas}`.
8. **Dados sensíveis**: o cache tem senhas em texto. “Limpar dados salvos” e “Desconectar” (apaga config, cache e bloqueio) ficam no diálogo Conexão.

## 4. Interface
- Topo: título/contagem, busca (todas as colunas), tabs das tabelas da aba (só se houver mais de uma), chips de filtro rápido (colunas STATUS/PUBLICO e flags; toque de novo remove).
- Lista de **cartões**: título = primeira coluna preenchida; demais colunas como rótulo/valor; colunas de fórmula em âmbar com selo `fx`, somente leitura.
- Barra inferior = abas da planilha (dinâmicas, rolagem horizontal); FAB “+” cria registro.
- Segredos: mascarados; toque → (biometria/PIN se ativo) → mostra 4s e copia. E-mail/login: toque copia. Links: toque abre; toque longo (≥550 ms) copia.
- Pull-to-refresh no topo da lista. Formulário em bottom sheet, flags como switch, teclado por tipo (email, url, numérico), fonte 16 px, alvos ≥ 44 px, `safe-area-inset`.

## 5. Convenções
- Português nos nomes, JS ES2020 puro, sem dependências; um objeto por módulo em `App`.
- Todo dado da planilha passa por `App.utils.esc` antes de entrar no `innerHTML`.
- Nunca gravar fórmulas nem texto iniciado em `=` (validado também no front); editar envia só campos alterados; `cabecalho` enviado conforme o GET atual.
- Nunca registrar token/senhas em logs; token só no corpo do POST.
- Erros vão para `App.utils.toast(msg, true)`.

## 6. Suposições
- Biometria usa WebAuthn de plataforma: é uma **trava de interface**, não criptografa o cache. Depende de HTTPS e suporte do aparelho; sem suporte, o recurso não aparece.
- Cada cartão tem botões Editar/Limpar (não há tela de detalhe separada).
- Limpar usa `confirm()` nativo.

## 7. Limitações conhecidas
- Cache e token em localStorage: use só em aparelho pessoal com tela bloqueada.
- Sem paginação, sem fila de escrita offline, sem push.
- Excluir = limpar conteúdo; linhas não são removidas.
- Ícones são genéricos (troque os PNGs de `icons/` pelos seus).

## 8. Como rodar e testar
1. Hospede a pasta em HTTPS (GitHub Pages, Netlify) ou rode `python3 -m http.server 8080` e abra `localhost:8080` (no celular em rede local, o SW e a biometria só funcionam com HTTPS).
2. Abra, informe URL do Web App e token em Conexão.
3. Instalar: Android/Chrome → menu ⋮ → “Instalar app”; iOS/Safari → Compartilhar → “Adicionar à Tela de Início”.
4. Offline: carregue uma vez com internet; depois modo avião (ou DevTools → Network → Offline) e reabra: dados aparecem com a faixa “Offline, dados de HH:MM”, e os botões de escrita ficam desabilitados.
