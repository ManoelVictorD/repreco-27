# repreco-27 — Reprecifique o catálogo inteiro para a reforma tributária

[![CI](https://github.com/ManoelVictorD/repreco-27/actions/workflows/ci.yml/badge.svg)](https://github.com/ManoelVictorD/repreco-27/actions/workflows/ci.yml)
[![Pages](https://github.com/ManoelVictorD/repreco-27/actions/workflows/pages.yml/badge.svg)](https://github.com/ManoelVictorD/repreco-27/actions/workflows/pages.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-teal.svg)](LICENSE)

> **Simulador informativo — não é consultoria tributária. Confirme com o seu contador antes de mudar qualquer preço.**

Toda empresa brasileira precisa reprecificar produtos e serviços para 2027: a CBS é calculada **por fora** do preço, os tributos antigos embutidos somem e a margem muda item a item, ano a ano (2027 → 2033). Hoje isso é feito à mão em planilha.

O **repreco-27** importa o catálogo em CSV, aplica a matemática por item e devolve o **preço novo com a margem preservada**, ano a ano — e mostra o que acontece com a margem se o preço for mantido. Tudo offline, no navegador: nada do catálogo sai da sua máquina.

🌐 **Use agora:** https://manoelvictord.github.io/repreco-27/

## O que a v1 faz

- **Importa CSV** — produto, preço, custo (opcional), NCM/NBS, cClassTrib, redução, IS, tributos federais antigos e ICMS/ISS embutidos. Aceita `;` ou `,`, vírgula ou ponto decimal. Linhas com erro são listadas com o número da linha — a importação não quebra.
- **Seletor de ano 2027–2033** — CBS, IBS e a transição do ICMS/ISS mudam ano a ano.
- **Preço novo com margem preservada** — a margem em R$ (base líquida − custo) fica exatamente igual à de hoje.
- **Impacto de margem por item** — o que acontece com a margem se o preço for mantido (o custo de não reprecificar).
- **Alíquotas como dados versionados e editáveis** — `src/data/aliquotas.json` (versão + fontes + data), editáveis na interface. Nunca fixas no código.
- **Exporta CSV e PDF** — o CSV sai no padrão brasileiro (`;` + vírgula decimal); o PDF sai pela impressão do navegador.
- **Offline-first (PWA)** — instala no celular/computador e funciona sem internet. Dados salvos em IndexedDB (Dexie).

## O que fica fora da v1

Emissão de NF-e e integração contábil. Veja o roadmap em [`docs/architecture.md`](docs/architecture.md).

## Como rodar em 5 minutos

```bash
git clone https://github.com/ManoelVictorD/repreco-27.git
cd repreco-27
npm ci
npm test        # testes (Vitest)
npm run dev     # http://localhost:5173
npm run build   # build de produção em dist/
```

Requer Node 20+.

## Como usar

1. **Importe o catálogo** — baixe o [CSV de exemplo](examples/exemplo-catalogo.csv) ou cole o seu. Colunas:
   `produto; preco; custo; ncm_nbs; cclasstrib; reducao; is; federais_antigos; icms_iss`
   - `reducao`: `zero`, `60`, `30` ou vazio (sem redução).
   - `is`: alíquota do Imposto Seletivo em % (`0` quando não aplicável).
   - `federais_antigos`: PIS/Cofins/IPI embutidos no preço atual, em % (ex.: `9,25`).
   - `icms_iss`: ICMS/ISS embutidos no preço atual, em %.
2. **Escolha o ano** (2027–2033) e veja o preço novo, a variação e o impacto de margem por item.
3. **Confira as alíquotas** no painel “Alíquotas — dados versionados” e edite se tiver um número oficial mais recente.
4. **Exporte** CSV ou PDF.

## Como o cálculo funciona

1. **Base líquida** — preço atual sem os tributos antigos embutidos: `B = preço / (1 + federais% + icmsIss%)`.
2. **Imposto novo** — `(CBS + IBS) × fatorRedução + IS`, calculado por fora, sobre a base. O IS não sofre as reduções.
3. **ICMS/ISS remanescente** — a parcela de ICMS/ISS embutida encolhe ano a ano (100% em 2027–2028, 90% em 2029, 80% em 2030, 70% em 2031, 60% em 2032, 0% em 2033).
4. **Preço novo** — `B + imposto novo + ICMS/ISS remanescente`. A margem em R$ fica igual à de hoje.
5. **Impacto se manter o preço** — a base líquida encolhe para `preço / (1 + alíquota efetiva% + ICMS/ISS remanescente%)` e a margem cai.

Detalhes, hipóteses e simplificações em [`docs/architecture.md`](docs/architecture.md).

## Alíquotas — fontes e incertezas

As alíquotas vivem em [`src/data/aliquotas.json`](src/data/aliquotas.json) (v1.0.0, atualizadas em 2026-12-06). O que não foi verificado está marcado como incerto — **nunca apresentado como fato**:

| Dado | Valor usado | Fonte / status |
|------|-------------|----------------|
| CBS 2027–2028 | 11,2% | Referência TCU 11,3% menos 0,1 p.p. (LC 214/2025, art. 347). O Senado fixa por resolução até 15/12/2026; se não fixar, vale o cálculo do TCU |
| IBS 2027–2028 | 0,1% | 0,05% estadual + 0,05% municipal (LC 214/2025, art. 344) |
| CBS 2029–2033 | 11,3% | Referência cheia (hipótese de trabalho — o desconto de 0,1 p.p. vale só em 2027–2028) |
| IBS 2029–2033 | 1,66% → 16,6% | **ESTIMATIVA, não número oficial** — derivada da estimativa de IVA dual total de 27,9% (Ceribelli) menos a CBS de referência (11,3%). Outras fontes estimam o total entre 26,5% e 28% |
| Reduções | zero / 60% / 30% | LC 214/2025 (Cesta Básica Nacional, saúde/educação, profissões regulamentadas) |
| Imposto Seletivo | por item (0% se N/A) | MP 1.399/2026, a partir de 02/02/2027 — **precisa ser convertida em lei (incerto)** |
| Transição ICMS/ISS | 90/80/70/60/0% | EC 132/2023 e LC 214/2025 (2029–2033) |

## Stack

React 18 + Vite 5 + TypeScript + Tailwind CSS + Dexie (IndexedDB) + vite-plugin-pwa · Vitest · GitHub Pages · GitHub Actions (CI + deploy).

## Segurança e privacidade

- **Offline-first:** nenhum dado do catálogo sai do navegador. Não há backend, analytics nem chamadas externas.
- **Dinheiro em centavos inteiros** — sem erro de float em valores.
- **Validação de entradas** em todas as bordas (CSV, formulário, alíquotas editáveis); linhas inválidas são rejeitadas com motivo, sem quebrar a importação.
- **CI:** lint de tipos, testes, build, Gitleaks (histórico completo) e Dependabot. Veja [`SECURITY.md`](SECURITY.md).
- **Canary token (A49):** tripwire de detecção — https://canarytokens.com/static/tags/jdnsre342xss7v0s46yysg9z5/post.jsp — se alguém acessar essa URL, um alerta vai para o e-mail de monitoramento do mantenedor.


## Próximos passos / Roadmap

A v1 é a versão recomendada; as expansões abaixo já estão definidas e documentadas (sem promessa de prazo):

- **v2 — cenários comparados** — lado a lado 2027 vs 2033 por item; simulação "e se a CBS for X?" com alíquota editável por cenário; exportação por ano (todos os anos num só CSV).
- **v2 — Simples Nacional** — opção DAS x regime regular por item (crédito transferido ao cliente PJ), com mix de clientes — sem afirmar qual opção é melhor; a ferramenta simula, o contador decide.
- **v2 — validação de cClassTrib** — checagem do formato (6 dígitos) contra a tabela oficial embarcada, com comando de atualização dos dados.
- **v2 — caixa com split payment** — ponte com o `caixa-split` (simulação de caixa dia a dia com split) — o preço novo alimenta a projeção de caixa.
- **v2 — PWA offline total** — ícones PNG gerados, captura de tela de instalação e teste de uso sem rede.
- **v3 — importação de NF-e/XML** — ler o XML da nota para preencher preço, NCM e cClassTrib automaticamente (sem sair do navegador).

Detalhes em [`docs/architecture.md`](docs/architecture.md).

## Licença

MIT — veja [`LICENSE`](LICENSE).


Matriz de camadas de testes (baseline A65): [docs/MATRIZ-TESTES.md](docs/MATRIZ-TESTES.md).
