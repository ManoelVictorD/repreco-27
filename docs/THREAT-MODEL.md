# Modelo de ameaça — repreco-27

> Método: ativos → atacantes → controles. Revisar a cada mudança de escopo.

## Ativos (o que precisa de proteção)

| Ativo | Valor | Onde vive |
|---|---|---|
| Catálogo da empresa (produtos, preços, custos, margens) | Alto — é o negócio dela: preço errado é margem perdida ou venda perdida | IndexedDB do navegador (Dexie), só no aparelho |
| Integridade do cálculo (base líquida, alíquota efetiva, preço novo, margem preservada) | Alto — um cálculo errado faz a empresa reprecificar o catálogo inteiro errado | `src/lib/calc.ts` (funções puras, testadas) |
| Alíquotas versionadas (`src/data/aliquotas.json`) | Alto — alíquota errada contamina todos os preços novos | Arquivo versionado no repo + cópia editável no IndexedDB |
| Código e pipeline (repo, CI, Pages) | Médio — adulteração no deploy atinge todos os usuários | GitHub (repo, Actions, Pages) |
| Disponibilidade offline | Médio — o app precisa funcionar sem internet | Service worker + cache do app shell |

## O que NÃO existe aqui (e por quê isso é um controle)

Não há servidor, conta, login, senha, pagamento, nem dado enviado para
terceiros. Não há segredo no código, no log ou no histórico. Essa ausência é
deliberada: a maior parte das superfícies de ataque de um SaaS comum
simplesmente não existe neste projeto.

## Atacantes e cenários

| Atacante / cenário | Como atacaria | Probabilidade | Impacto |
|---|---|---|---|
| CSV malicioso (importação) | Arquivo CSV com campos gigantes, linhas malformadas ou valores que quebram o parser | Baixa–média | Médio (negação de uso local) |
| Injeção de fórmula no CSV exportado | Nome de produto começando com `=`, `+`, `-` ou `@` vira fórmula ao abrir no Excel/Sheets | Baixa (exige produto com esse nome) | Médio (execução no computador de quem abre) |
| Alíquota errada (edição do usuário ou dado versionado errado) | Alíquota editada sem validar, ou dado de referência desatualizado | Média (é onde projetos assim falham) | Alto (todos os preços novos errados) |
| Erro de cálculo (não é ataque, é o maior risco real) | Arredondamento, fator de transição ou redução aplicada errado | Média | Alto (reprecificação errada do catálogo inteiro) |
| Dependência comprometida (supply chain) | Código malicioso num pacote npm | Baixa–média | Alto |
| Adulteração do deploy (Pages/Actions) | Commit malicioso ou Action comprometida | Baixa | Alto |
| Perda de dados pelo usuário | Limpar dados do navegador sem backup | Alta | Médio |
| Interpretação errada (não é ataque) | Usar o simulador como se fosse consultoria tributária e aplicar o preço sem validar com o contador | Média | Alto (decisão fiscal errada) |

## Controles

| Camada | Controle |
|---|---|
| Cálculo | Centavos inteiros (nunca float para R$); preço novo preserva a margem em R$ exatamente; 52 testes automatizados, incluindo casos de borda da transição |
| Entrada | Parser tolerante com validação de todas as entradas (CSV, formulário, alíquotas); linhas inválidas rejeitadas com motivo e número da linha; sem `eval`, sem `dangerouslySetInnerHTML` |
| Exportação | Neutralização de injeção de fórmula: célula que começa com `=`, `+`, `-`, `@`, tab ou CR ganha apóstrofo inicial (marcador de texto do Excel); testado |
| Alíquotas | Dados versionados (versão + fontes + data) em `src/data/aliquotas.json`; edição pelo usuário é explícita e visível; aviso "confirme com o seu contador" na tela e no README |
| Navegador | CSP via `<meta>`; sem script/fonte/imagem de terceiros em runtime; fontes auto-hospedadas |
| Dependências | Lockfile versionado; Dependabot (npm + Actions); `npm audit` no CI; Trivy (HIGH/CRITICAL) no CI; Semgrep (SAST) no CI |
| Segredos | Nenhum segredo existe no projeto; Gitleaks com varredura de histórico completo no CI (bloqueante) |
| Pipeline | CI com checkout de profundidade total (para o Gitleaks); deploy do Pages só via workflow com permissão mínima; branch `main` protegida (status checks obrigatórios do CI — lint+testes+build, Gitleaks, Trivy, Semgrep, CodeQL — sem exigência de PR; force-push e deleção bloqueados) |
| Privacidade | Sem analytics, sem rastreador; nada é enviado — o catálogo nunca sai do navegador |
| Dados | Exportar CSV/PDF é o backup (a v1 não tem importar backup de volta — ver roadmap) |

## Vulnerabilidades corrigidas (2026-12-06)

O CI passou a bloquear em alta/crítica (`npm audit --audit-level=high`) e
expôs 3 vulnerabilidades nas dependências de build. Todas corrigidas numa
só mudança, validada localmente antes do envio (`npm ci` limpo, typecheck,
52/52 testes, build com PWA gerando o service worker):

1. **vite 5.4.21 — HIGH (GHSA-587h-7wmj-h5pm).** launch-editor: bypass de
   `fs.existsSync()` no Windows. CORRIGIDO: vite 5.4.21 → 6.4.6.
2. **vitest 2.1.9 — CRITICAL (GHSA-5xrq-8626-4rwp).** Vitest UI server:
   leitura/execução arbitrária de arquivo. CORRIGIDO: vitest 2.1.9 → 3.2.7.
3. **tinypool 1.1.1 — 2× CRITICAL RCE (GHSA-5gmw-xhrv-c9v3,
   GHSA-85c8-ppgw-ccpr).** Prototype Pollution gadget em worker options.
   CORRIGIDO: `overrides` no `package.json` fixa tinypool em 2.2.0
   (o vitest 3.2.7 ainda puxa tinypool ^1.1.1 — sem o override o audit
   continuaria vermelho).
4. **vite-plugin-pwa 0.20.5 → 1.3.0.** O plugin 0.20.5 declarava peer
   vite ^3||^4||^5 e impedia o bump do vite 6 (o `npm ci` rejeitava a
   árvore). A 1.3.0 suporta vite 6 (peer vite ^3||^4||^5||^6||^7||^8).
   Breaking change da 1.0.0: só o peer `@vite-pwa/assets-generator` → v1.0.0
   (não usamos `pwaAssets`); a 1.3.0 só adiciona suporte a vite 8 e o
   callback `onNeedReload`. Nenhuma mudança de configuração foi necessária:
   o PWA continua gerando o service worker (`dist/sw.js`, precache de
   7 entradas) e o manifest. Junto: @vitejs/plugin-react 4.7.0 → 5.2.0.

## Riscos aceitos (registrados, não ignorados)

1. **Alíquotas são estimativas, não números oficiais.** O IBS pleno (16,6%) é
   derivado de estimativa; a MP 1.399/2026 (IS) precisa virar lei. Mitigação:
   hipóteses documentadas em `docs/architecture.md`, aviso na tela e no
   README, alíquotas editáveis. Correção: comando de atualização dos dados
   (roadmap v2).
2. **O simulador informa, não aconselha.** Quem aplica o preço sem validar
   com o contador assume o risco. Mitigação: aviso explícito na tela e no
   README.
3. **Sem backup automático na v1.** Limpar os dados do navegador apaga o
   catálogo importado e as alíquotas editadas. Mitigação: exportar CSV/PDF
   (o arquivo exportado é o backup); correção: importar backup de volta
   (roadmap v2).
4. **Trivy/Semgrep só cobrem vulnerabilidades conhecidas.** Zero-day em
   dependência não é detectado. Mitigação: Dependabot contínuo + poucas
   dependências diretas.
5. **@vitest/mocker — CORRIGIDO em 06/12/2026 (pente fino final).** O item
   acima estava desatualizado: o vitest já está em 5.1.2 (lockfile) e não há
   mais alerta aberto do Dependabot para GHSA-82fw-gwwq-j7x9 nem
   GHSA-qxg6-89mg-rqv8. Verificado: `GET /dependabot/alerts?state=open` não
   lista mais vitest.
6. **Advisories MEDIUM transitórios de dev (glob, minimatch) — abertos.**
   glob 11.1.0 (GHSA-c6wh-w8c3-cv3g e GHSA-3g3m-2fjr-6pw4 — este último o
   Dependabot não abriu alerta; o Scorecard/OSV o lista) e minimatch 10.2.6
   (GHSA-g3hv-75wg-m249, GHSA-c859-jr93-m5j4). Afetam só a toolchain de
   build/teste, nunca o bundle; os fixes exigem majors transitórios (glob
   13.0.7+/14.0.2+, minimatch 11.0.8+ via typescript-eslint). Aceito: o
   audit bloqueante (high+) passa; acompanhamento pelo Dependabot.
   Gatilho de revisita: bump do vitest/typescript-eslint que arraste os
   transitórios. Prazo máximo: 31/12/2026 (revisão mensal da baseline).

## Conformidade — baseline v2.1 (pente fino final 2026-12-06)

Verificação item a item (A1–A28 + §3) em 2026-12-06. Itens com
ressalva documentada abaixo; o restante passa sem ressalva.

- **Scorecard (A18):** workflow verde; checks abaixo de 10 em 06/12/2026:
  - Maintained 0 — repositório criado há menos de 90 dias; resolve sozinho com o tempo.
  - CodeReview 0 — 0 changesets aprovados por revisão; por decisão (A15: sem exigência de PR, para não quebrar push via API/bot).
  - Fuzzing 0 — N/A: site estático, sem alvo fuzzável (sem servidor nem parser de rede).
  - CIIBestPractices 0 — selo OpenSSF Best Practices não solicitado (P2, processo externo; avaliar depois).
  - PinnedDependencies 8 — `pip install semgrep` sem hash (o Scorecard exige hash); todas as Actions estão fixadas por SHA (A17). Melhoria P2: avaliar instalação do Semgrep com hash.
  - Vulnerabilities 6 — 4 advisories MEDIUM abertos (glob, minimatch), documentados no item 6 acima; sobe quando os majors transitórios forem avaliados.
- **SBOM (A25):** desde 2026-12-07 o CI tem o job `sbom` (CycloneDX,
  artefato `sbom-cyclonedx`, retenção de 90 dias) a cada push/PR no
  `main`. Sem releases no GitHub — o deploy é o build do Pages a
  partir do lockfile versionado. O SBOM do artefato publicado é o do
  job de CI, não um anexo de release.
- **Plano de incidente (A26):** `docs/INCIDENT-RESPONSE.md` (criado em
  2026-12-07, correção da auditoria baseline v2.3). A seção "Resposta a
  incidente" do `SECURITY.md` continua existindo.
- **Domínio (A27):** N/A — o projeto não tem domínio próprio (publicado
  no subdomínio padrão do GitHub Pages).
- **Monitoramento (A28):** workflow `.github/workflows/uptime.yml`
  (diário, 07:00 BRT) verifica HTTP 200 do site publicado; falha do run
  notifica o dono do repositório. Alertas do GitHub (Dependabot, code
  scanning, secret scanning) ativos.
- **Padrões não-provedor + validity checks (A5):** tentativa de habilitar
  via API em 06/12/2026 retornou HTTP 200 sem alterar os status
  (continuam `disabled`) — não há padrão customizado definido, então não
  há o que verificar; reavaliar via interface do GitHub se um padrão
  customizado for criado.

## Correções 2026-12-07 (auditoria baseline v2.3)

- **A34 (`actions.lock`):** lockfile gerado + job `lockfile` no CI
  (`gh actions-lock --verify`).
- **A21 (teste adversário):** `docs/TESTE-ADVERSARIO.md` + suíte
  `tests/adversario.test.ts` (13 vetores). Achado e correção: redução
  pela cadeia de protótipo (`__proto__`/`constructor`) virava NaN
  silencioso — guarda por propriedade própria em `src/lib/calc.ts`.
- **CI no main:** o CI do `main` estava verde; as 4 falhas de 06/12
  21:07 eram runs de PRs do Dependabot (majors com breaking change),
  não do `main`. Causas com evidência de log: TypeScript 7.0.2
  (`TS2882` — faltava `src/vite-env.d.ts`, criado); React 19
  (ERESOLVE `@types/react-dom` 18 × `@types/react` 19); Tailwind 4
  (exige `@tailwindcss/postcss`). Os PRs de React e Tailwind seguem
  abertos como migração planejada.
- **zizmor:** `zizmor .github/workflows/` limpo em 2026-12-07 (job
  `zizmor` no CI); corrigidos `artipacked` (`persist-credentials: false`
  em todos os checkouts) e `excessive-permissions` do `pages.yml`
  (escritas movidas para o job `deploy`).
- **Dependabot (3 MEDIUM, glob/minimatch):** cobertos pela exceção do
  item 6 acima — verificada contra os alertas abertos #4, #6 e #7 em
  2026-12-07 (mesmos pacotes e GHSAs); sem mudança.

## Canary token — tripwire de detecção (A49, plantada 11/12/2026)

- **URL:** https://canarytokens.com/static/tags/jdnsre342xss7v0s46yysg9z5/post.jsp (tipo URL, nunca credencial)
- **Alerta:** victorduarterabelo@gmail.com — se a URL for acessada, um alerta vai para o e-mail de monitoramento.
