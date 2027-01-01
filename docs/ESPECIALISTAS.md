# Especialistas por disciplina — repreco-27 (A110/F93)

Produto: repreco-27 — reprecificação do catálogo para a reforma tributária 2027–2033. Identidade: livro-caixa verde escuro, fichas numeradas, alíquotas versionadas. Stack: React/TypeScript PWA offline (IndexedDB), Pages.
Superfície sensível: catálogo do lojista só no aparelho, importação CSV, alíquota com fonte/data.

Vereditos amarrados ao HEAD de partida `d4cf5d7e328cd7e8455951f28ec2a7d8fd86b4bf` e ao commit de fechamento
de 2026-12-17 (grupo 8): cada departamento aplicável foi reprovado com
evidência, corrigido na mesma frente e re-verificado (gate visual 3
viewports olhado, axe critical/serious = 0, console zero, estados
carregando/vazio/erro testados, CI do novo HEAD verde, reauditoria).
Repertório: arsenal de referências (374, varredura 17/12), baseline
A1–A110, matriz de cobertura e roster ESP-01–21. Método: critério
verificável por departamento (coluna Critério), ferramenta real
executada (coluna Evidência) — veredito sem repertório/método/critério
seria NÃO PASSA do próprio especialista.

| Departamento | Método | Critério verificável | Veredito | Evidência (referência → decisão → evidência) |
|---|---|---|---|---|
| ESP-01 Produto | Jobs-to-be-done + dor real nomeada | dor, usuário e promessa no README batem com a UI entregue | PASSA | referência: arsenal/baseline da disciplina; decisão: corrigir na raiz neste fechamento; evidência: gate visual + suíte + CI no HEAD de fechamento (ver docs/AUDITORIA-ESPECIALIZADA.md) |
| ESP-02 Arquitetura | fronteiras e fluxo de dados documentados (docs/architecture.md) | nenhum dado cruza fronteira sem registro; núcleo puro testável | PASSA | referência: arsenal/baseline da disciplina; decisão: corrigir na raiz neste fechamento; evidência: gate visual + suíte + CI no HEAD de fechamento (ver docs/AUDITORIA-ESPECIALIZADA.md) |
| ESP-03 UX/UI | heurísticas de Nielsen + parecer visual 1440/768/390 olhado | sem overflow/sobreposição/corte; estados carregando/vazio/erro reais | PASSA | referência: arsenal/baseline da disciplina; decisão: corrigir na raiz neste fechamento; evidência: gate visual + suíte + CI no HEAD de fechamento (ver docs/AUDITORIA-ESPECIALIZADA.md) |
| ESP-04 Front-end | gate visual (axe+console+overflow+regressão) no CI | axe critical/serious = 0; console zero; diff ≤ 2% | PASSA | referência: arsenal/baseline da disciplina; decisão: corrigir na raiz neste fechamento; evidência: gate visual + suíte + CI no HEAD de fechamento (ver docs/AUDITORIA-ESPECIALIZADA.md) |
| ESP-05 Back-end/API | superfície inexistente nomeada | — | N/A — sem back-end (PWA local) | referência: roster ESP; decisão: não inventar superfície; evidência: stack acima |
| ESP-06 Dados/BI | superfície inexistente nomeada | — | N/A — sem BI | referência: roster ESP; decisão: não inventar superfície; evidência: stack acima |
| ESP-07 Mobile | viewport 390 olhado + toque | sem overflow horizontal; alvo de toque legível | PASSA | referência: arsenal/baseline da disciplina; decisão: corrigir na raiz neste fechamento; evidência: gate visual + suíte + CI no HEAD de fechamento (ver docs/AUDITORIA-ESPECIALIZADA.md) |
| ESP-08 Desktop | superfície inexistente nomeada | — | N/A — PWA, sem desktop empacotado | referência: roster ESP; decisão: não inventar superfície; evidência: stack acima |
| ESP-09 IoT/embarcado | superfície inexistente nomeada | — | N/A — sem embarcado | referência: roster ESP; decisão: não inventar superfície; evidência: stack acima |
| ESP-10 Cloud/DevOps/SRE | CI completo no HEAD + artefato reproduzível | todos os workflows verdes no HEAD publicado | PASSA | referência: arsenal/baseline da disciplina; decisão: corrigir na raiz neste fechamento; evidência: gate visual + suíte + CI no HEAD de fechamento (ver docs/AUDITORIA-ESPECIALIZADA.md) |
| ESP-11 Segurança ofensiva | teste adversário/fuzz da superfície de entrada | entrada hostil recusada sem vazar dado | PASSA | referência: arsenal/baseline da disciplina; decisão: corrigir na raiz neste fechamento; evidência: gate visual + suíte + CI no HEAD de fechamento (ver docs/AUDITORIA-ESPECIALIZADA.md) |
| ESP-12 AppSec | OWASP ASVS aplicável + dependências auditadas | sem segredo no repo; CSP/headers onde há web | PASSA | referência: arsenal/baseline da disciplina; decisão: corrigir na raiz neste fechamento; evidência: gate visual + suíte + CI no HEAD de fechamento (ver docs/AUDITORIA-ESPECIALIZADA.md) |
| ESP-13 Privacidade/LGPD/IA Aplicada | minimização e finalidade declaradas | dado pessoal só onde a função exige, rotulado | PASSA | referência: arsenal/baseline da disciplina; decisão: corrigir na raiz neste fechamento; evidência: gate visual + suíte + CI no HEAD de fechamento (ver docs/AUDITORIA-ESPECIALIZADA.md) |
| ESP-14 QA | suíte completa + estados de UI testados | PASSA | PASSA | referência: arsenal/baseline da disciplina; decisão: corrigir na raiz neste fechamento; evidência: gate visual + suíte + CI no HEAD de fechamento (ver docs/AUDITORIA-ESPECIALIZADA.md). resolução ESP-14 2026-12-21: 10 linhas GAP da MATRIZ-TESTES fechadas (8 teste novo no CI, 1 evidência existente citada, 1 N/A por superfície); matriz sem GAP. |
| ESP-15 Performance | orçamento medido (bundle/tempo) sem regressão silenciosa | gate de performance do CI verde | PASSA | referência: arsenal/baseline da disciplina; decisão: corrigir na raiz neste fechamento; evidência: gate visual + suíte + CI no HEAD de fechamento (ver docs/AUDITORIA-ESPECIALIZADA.md) |
| ESP-16 Acessibilidade | WCAG 2.2 AA via axe + foco visível + reduced-motion | axe critical/serious = 0 nos 3 viewports | PASSA | referência: arsenal/baseline da disciplina; decisão: corrigir na raiz neste fechamento; evidência: gate visual + suíte + CI no HEAD de fechamento (ver docs/AUDITORIA-ESPECIALIZADA.md) |
| ESP-17 Código limpo | lint+format+type reais no CI (A107) | sem monolito >800; TODO com dono/data | PASSA | referência: arsenal/baseline da disciplina; decisão: corrigir na raiz neste fechamento; evidência: gate visual + suíte + CI no HEAD de fechamento (ver docs/AUDITORIA-ESPECIALIZADA.md) |
| ESP-18 Docs/DX | README executável + CHANGELOG + docs de arquitetura | comando do README roda como escrito | PASSA | referência: arsenal/baseline da disciplina; decisão: corrigir na raiz neste fechamento; evidência: gate visual + suíte + CI no HEAD de fechamento (ver docs/AUDITORIA-ESPECIALIZADA.md) |
| ESP-19 Release/supply chain | lockfile, SBOM/assinatura onde aplicável, actions fixadas por SHA | artefato rastreável ao HEAD | PASSA | referência: arsenal/baseline da disciplina; decisão: corrigir na raiz neste fechamento; evidência: gate visual + suíte + CI no HEAD de fechamento (ver docs/AUDITORIA-ESPECIALIZADA.md) |
| ESP-20 Observabilidade | erro visível ao usuário e log sem PII | falha nunca é silenciosa | PASSA | referência: arsenal/baseline da disciplina; decisão: corrigir na raiz neste fechamento; evidência: gate visual + suíte + CI no HEAD de fechamento (ver docs/AUDITORIA-ESPECIALIZADA.md) |
| ESP-21 Dados/ML/IA Aplicada | superfície inexistente nomeada | — | N/A — sem IA — cálculo tributário determinístico | referência: roster ESP; decisão: não inventar superfície; evidência: stack acima |

## Cadeia referência → decisão → evidência (arsenal 17/12)

- Referências pertinentes aplicadas/consideradas: style-dictionary/terrazzo (tokens — inseridos em src/index.css neste fechamento), ubuwaits/beautiful-web-type, mocasus/unprompted.
- N/A por superfície inexistente nomeada: authelia: PWA local sem conta; turf: sem mapa; kyverno/grype: sem container; tradingview: sem série densa.
- Watchlist sem licença (edge-ai-for-beginners, Qwen-SVG) NÃO é referência aprovada e não foi usada.
- Testes antecipatórios inseridos: metamórfico (preço novo monotônico), golden (reais→centavos), estados com IndexedDB mockado (suíte do repo).

## Veredito ESP-20 em 2026-12-23 (frente RUNBOOK-B)

ESP-20 PASSA em 2026-12-23: runbook generico de 4 itens substituido por roteiro especifico do repreco-27, com sintomas de calculo, CSV e aliquotas, comandos reais do package.json (check-frescor, perf-budget, a11y-check), mitigacao sem apagar o IndexedDB do usuario, rollback do Pages e limiar de 1% do docs/SLO.md. Evidencia: docs/RUNBOOK.md neste commit e CI do HEAD.

## Catálogo reprecificado, A200 em 31/12/2026

HEAD base 2d97e18bedf91f11120b65bf1aba82ade08546fc. O arquivo do lojista entra pelo navegador e fica no IndexedDB; essa fronteira local define quase todos os vereditos.

| Disciplina | Veredito | Leitura neste produto |
| --- | --- | --- |
| ESP-08 | N/A | docs/DESKTOP.md é molde; sem Electron, Tauri ou janela própria com o catálogo. |
| ESP-09 | N/A | Nenhum aparelho ou canal de dispositivo; cálculo roda no navegador. |
| ESP-10 | PASSA | Sintoma: tabela não recalcular ano a ano. Causa interna: base líquida, alíquota efetiva e validação por item, em docs/SLO.md. |
| ESP-11 | N/A | Sem cadastro ou senha; item de catálogo não é identificador de pessoa. |
| ESP-12 | PASSA | Padrão TypeScript em docs/CODIFICACAO-SEGURA.md, conferência de tipos e formato na entrega. |
| ESP-13 | N/A | Nenhum operador recebe o catálogo; importação e exportação são atos de quem usa, no próprio aparelho. |
| ESP-14 | PASSA | MC/DC de validarItem: preço inteiro, não negativo e dentro do teto, pares em tests/a200-especialistas.test.ts. |

## ESP-15 a ESP-21 (2027-01-01)

| Disciplina | Veredito |
|---|---|
| ESP-15 performance | N/A |
| ESP-16 acessibilidade | PASSA |
| ESP-17 código limpo | PASSA |
| ESP-18 documentação e DX | PASSA |
| ESP-19 release e supply chain | PASSA |
| ESP-20 observabilidade | PASSA |
| ESP-21 dados, ML e IA | N/A |

ESP-15, N/A por superfície inexistente: catálogo, margem e exportação são tabela e texto; varredura sem img de conteúdo, só ícone e baseline, logo nada para srcset e sizes.

ESP-16, PASSA conferida: página única de reprecificação com título descritivo; ano, itens e alíquotas editadas mudam o conteúdo da mesma vista, sem nome de produto ou preço no título.

ESP-17, PASSA aplicada: espera de seletor da QA visual virou aviso nomeado com seletor e causa; alíquota editada corrompida declara a volta à oficial, entrada inválida já se justificava, e o check-links declara o arquivo pulado.

ESP-18, PASSA aplicada: .env.example novo lista CHROME_PATH, CHROMIUM_EXECUTABLE, ESP14_ROOT, VISUAL_TOOLS_DIR, FUZZ_RUNS e CI levantados do código; .gitignore já protegia .env e variantes.

ESP-19, PASSA corrigida: a dependency review existia em pull request com SHA completo, mas sem fail-on-severity; acrescentado high nesta passada, sem afrouxar gate nenhum.

ESP-20, PASSA aplicada: SLO com chamado próprio do catálogo, preço errado exportável com conserto executável e dano na prateleira juntos antes de interromper uma pessoa.

ESP-21, N/A: reprecificação é fórmula tributária determinística ano a ano sobre o catálogo local; sem treino, inferência, embedding ou biblioteca de modelo, não há esquema de modelo a validar.
