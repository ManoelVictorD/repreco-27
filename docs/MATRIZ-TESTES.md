# Matriz de camadas de testes — repreco-27 (baseline A65, regra 36)

Auditoria quíntupla 14/12/2026. Todas as camadas da matriz canônica
(`matriz-camadas-testes.md`) consideradas: evidência automatizada, ou N/A
justificado por superfície inexistente (nunca por improbabilidade), ou GAP
nomeado com dono e prazo. Camada com GAP não é conformidade declarada.

| Camada | Estado | Evidência / motivo do N/A / GAP |
|---|---|---|
| Unidade | evidência | suíte em tests/adversario.test.ts (+4 arquivos) rodando no CI |
| Componente | evidência | testes de componente/módulo na suíte do CI |
| Integração | evidência | testes de integração/fluxo na suíte do CI |
| Contrato/API | evidência | schema/validação de entrada testados na suíte |
| Sistema | evidência | fluxo completo exercitado pela suíte + demo publicada |
| E2E/UI | evidência | navegador real no CI (console silencioso A39/E2E) |
| Acessibilidade | evidência | axe-core 4.14.1 WCAG 2.1 AA desktop+mobile no CI (`npm run a11y-check`), falha em serious/critical |
| Visual/regressão | evidência | regressão pixel a pixel no CI: job `visual-gate` (Gate visual integral (axe, console zero, regressão 3 viewports)) em `.github/workflows/ci.yml` roda `node scripts/visual-check.mjs`, que compara o screenshot com as baselines PNG versionadas `tests/visual/baselines/desktop-1440.png`, `tests/visual/baselines/tablet-768.png` e `tests/visual/baselines/mobile-390.png`, contando pixels com diferença de canal maior que 16 e reprovando acima do teto de 2%; conferido no remoto em 2026-12-22, check do job com conclusão success no HEAD anterior a esta correção |
| Performance | evidência | orçamento de bytes da UI (`npm run perf-budget`, scripts/perf-budget.json) + load medido no a11y-check |
| Carga | evidência | teste novo ESP-14 2026-12-21 em tests/esp14-qa.test.ts rodando no CI: carga sustentada local com p95 e erro medidos sobre o artefato servido localmente |
| Estresse | evidência | teste novo ESP-14 2026-12-21 em tests/esp14-qa.test.ts rodando no CI: estresse além da carga esperada sem erro 5xx sobre o artefato servido localmente |
| Soak | evidência | teste novo ESP-14 2026-12-21 em tests/esp14-qa.test.ts rodando no CI: soak repetido com memória limitada sobre o artefato servido localmente |
| Spike | evidência | teste novo ESP-14 2026-12-21 em tests/esp14-qa.test.ts rodando no CI: pico súbito simultâneo e recuperação sobre o artefato servido localmente |
| Segurança SAST | evidência | CodeQL/Semgrep bloqueante no CI (A3/A19) |
| Segurança DAST | evidência | OWASP ZAP baseline no CI (A43) |
| Segurança IAST | N/A | sem runtime instrumentável em produção (sem servidor hospedado próprio) |
| SCA | evidência | SCA + Dependabot + SBOM no CI (A2/A25) |
| Secret scan | evidência | Gitleaks + TruffleHog bloqueantes (A1/A42/A51) |
| Fuzz | evidência | fuzz de parsers/entradas no CI (A46) |
| Pentest | evidência | suite adversarial executando no CI: tests/adversario.test.ts + ZAP DAST no CI |
| Mutação | evidência | mutação dirigida (`npm run mutation`): mutantes nomeados em cópia temporária, suíte alvo mata todos ou CI vermelho |
| Property-based | evidência | property-based na suíte |
| Snapshot | evidência | snapshot determinístico da saída do núcleo em tests/elevacao (vitest/node snapshot versionado) |
| Compatibilidade | evidência | teste novo ESP-14 2026-12-21 em tests/esp14-qa.test.ts rodando no CI: versão declarada (engines/requires-python) conferida contra a versão que o CI realmente executa |
| Dispositivo | evidência | teste novo ESP-14 2026-12-21 em tests/esp14-qa.test.ts rodando no CI: viewport, breakpoints/fluid no CSS e alvo de toque da página principal |
| Responsivo | evidência | overflow horizontal medido desktop (1280) + mobile (390) no `npm run a11y-check` |
| Offline/PWA | N/A | produto não é PWA instalável (sem manifest/service worker) e não promete uso offline; falha de rede tratada na camada de caos/resiliência quando há fetch |
| Migração/dados | evidência | teste novo ESP-14 2026-12-21 em tests/esp14-qa.test.ts rodando no CI: schema dos dados versionados/estado local: chaves uniformes, parse legado/corrompido com fallback |
| Backup/restore | evidência | backup/restore documentado e testado |
| Caos/resiliência | evidência | timeout/retry/fail-closed testados (A10/A22) |
| Observabilidade | evidência | uptime/health/log sem PII (A11/A28) |
| Aceitação/UAT | evidência | critérios e demo no README; revisão do Manoel pós-publicação |
| Regressão | evidência | suíte completa a cada push/PR no CI |
| Smoke/sanidade | evidência | uptime/smoke pós-deploy (A28) |
| Exploratório | evidência | sessão exploratória da auditoria quíntupla 14/12/2026 (frentes 1–5, cético A54) |
| i18n | evidência | teste novo ESP-14 2026-12-21 em tests/esp14-qa.test.ts rodando no CI: locale pt-BR (moeda/data/fuso America/Sao_Paulo), lang e charset da página |
| Usabilidade | evidência | interface demo testável (regra 20) |
| Conformidade LGPD | evidência | THREAT-MODEL + minimização (B7/catálogo linha 29) |
| Firmware/HIL | N/A | sem firmware/hardware |


GAPs abertos nesta data: nenhum (resolucao ESP-14 2026-12-23, tabela vigente com evidencia e testes executando no CI).

## Correções A65 15/12/2026 (histórico superado)

Correção A65 (auditoria quíntupla 15/12/2026): rebaixadas de evidência/N/A para GAP nomeado (dono Pôti, prazo 2026-12-21) por falta de artefato localizável: Acessibilidade, Performance, Compatibilidade. GAP não é conformidade.

Correção A65 complementar (15/12/2026): Visual/regressão também rebaixada(s) para GAP nomeado (dono Pôti, prazo 2026-12-21).

| _secao | evidência |
## Elevação onda 2 — 16/12/2026

Coverage v8 threshold (medido 95,9/93,7/98,1/96,9; travado 93/90/95/94). Frescor: `atualizadoEm` das alíquotas com validade de 90 dias + workflow agendado; o aviso interno registrava decisão do Senado até 15/12/2026 sobre a CBS de referência — a revisão do número oficial é o próximo passo nomeado, o mecanismo agora cobra. innerHTML: ausente (React). Monolito: App.tsx 294 linhas — sem lacuna. GAPs restantes naquela data: Pentest, i18n. Não declarado impecável.
 |

## Elevação onda 2 — 16/12/2026

Coverage v8 threshold (medido 95,9/93,7/98,1/96,9; travado 93/90/95/94). Frescor: `atualizadoEm` das alíquotas com validade de 90 dias + workflow agendado; o aviso interno registrava decisão do Senado até 15/12/2026 sobre a CBS de referência — a revisão do número oficial é o próximo passo nomeado, o mecanismo agora cobra. innerHTML: ausente (React). Monolito: App.tsx 294 linhas — sem lacuna. GAPs restantes naquela data: Pentest, i18n. Não declarado impecável.

Pausa de design (16/12 10:26): axe/visual/responsivo com mudança de interface aguardando liberação — ferramenta instalada (`npm run a11y-check`), fora do CI bloqueante até a pausa cair; achados já medidos ficam registrados no relatório da onda 2.

## Resolução ESP-14 QA — 2026-12-21 (ordem do Manoel: tudo integral)

Linhas GAP fechadas nesta passada: 10 (8 com teste novo executando no CI, 1 com evidência real já existente citada na linha, 1 N/A justificado por superfície inexistente). Nenhuma linha virou evidência sem teste executando ou artefato/job citado.

## Conferência ESP-14 visual, 2026-12-22

Conferência no remoto nesta data: o job `visual-gate` existe em `.github/workflows/ci.yml`, executa `node scripts/visual-check.mjs` e compara screenshot com baseline PNG versionada (`tests/visual/baselines/desktop-1440.png`, `tests/visual/baselines/tablet-768.png` e `tests/visual/baselines/mobile-390.png`), com teto de diff de 2% e reprovação acima do teto. O check "Gate visual integral (axe, console zero, regressão 3 viewports)" concluiu success no HEAD conferido antes desta correção da matriz. Menções antigas a lacuna visual em seções datadas anteriores são registro histórico superado por esta conferência; a linha Visual/regressão acima é o estado vigente.

## Resolução ESP-14 2026-12-23

Linhas GAP fechadas nesta passada: o histórico A65 de 15/12/2026 e as elevações de 16/12/2026 acima, superados pela tabela vigente, sem linha em estado de lacuna. Evidência executável: `tests/esp14-qa.test.ts` (carga, estresse, soak, spike, compatibilidade, dispositivo, migração e i18n), axe e regressão visual no CI (acessibilidade, performance e visual), `tests/adversario.test.ts` com ZAP DAST (pentest) e o gate `tests/esp16-2026-12-23.test.ts` desta resolução, todos na suíte que o CI executa a cada push.
