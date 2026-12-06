# Arquitetura — repreco-27

> Web app & PWA que reprecifica um catálogo inteiro para a reforma tributária
> (2027–2033), com margem preservada, ano a ano, offline.

## Método em 4 passos

1. **Entender a dor.** Toda empresa precisa reprecificar produtos e serviços para 2027: a CBS é calculada por fora do preço, os tributos antigos embutidos somem e a margem muda item a item, ano a ano. Hoje isso é feito à mão em planilha — lento e propenso a erro, e errar preço é perder margem ou venda.
2. **Desenhar a solução.** Importar o catálogo (CSV) → aplicar a matemática por item com alíquotas versionadas e editáveis → mostrar o preço novo com margem preservada + o impacto de manter o preço → exportar CSV/PDF. Tudo no navegador, offline-first, sem backend.
3. **Construir com rigor.** Cálculo em funções puras testáveis sem navegador (`src/lib/calc.ts`); dinheiro em centavos inteiros; validação de todas as entradas; testes de cálculo, CSV e alíquotas; CI com typecheck + testes + build + Gitleaks de histórico completo + Dependabot.
4. **Entregar e medir.** GitHub Pages (PWA instalável); README com fontes e incertezas; este documento registra hipóteses e roadmap para a próxima iteração.

## Arquitetura

```
┌─────────────────────────────────────────────────────────────┐
│  UI (React 18 + Tailwind)                                   │
│  App.tsx ── seletor de ano · resumo · exportação            │
│  ├─ RatesPanel    alíquotas editáveis (dados versionados)   │
│  ├─ ImportPanel   CSV (arquivo / colado / exemplo)          │
│  └─ ItemsTable    resultados + adicionar item manual        │
├─────────────────────────────────────────────────────────────┤
│  Lógica pura (sem navegador, testada com Vitest)            │
│  ├─ lib/calc.ts   matemática da reprecificação (centavos)   │
│  ├─ lib/rates.ts  carrega/valida src/data/aliquotas.json    │
│  ├─ lib/csv.ts    parser tolerante + exportador BR          │
│  └─ lib/format.ts formatação pt-BR                          │
├─────────────────────────────────────────────────────────────┤
│  Dados                                                       │
│  ├─ data/aliquotas.json  versionado (versão + fontes + data)│
│  └─ lib/db.ts (Dexie/IndexedDB)  catálogo + alíquotas ed.   │
├─────────────────────────────────────────────────────────────┤
│  Build / deploy                                              │
│  Vite 5 + vite-plugin-pwa (offline) · GitHub Pages          │
│  CI: typecheck + testes + build + Gitleaks + Dependabot     │
└─────────────────────────────────────────────────────────────┘
```

## O modelo de cálculo (v1)

Por item, por ano:

1. **Base líquida** `B = preçoAtual / (1 + federaisAntigos% + icmsIss%)` — o preço sem os tributos antigos embutidos (tratados como "por dentro").
2. **Alíquota efetiva nova** `(CBS + IBS) × fatorRedução + IS`, onde o fator é 0 (zero), 0,4 (redução de 60%), 0,7 (redução de 30%) ou 1 (sem redução). O IS **não** sofre redução.
3. **ICMS/ISS remanescente** `icmsIss% × fatorAno` — fator 1,0 em 2027–2028; 0,9 em 2029; 0,8 em 2030; 0,7 em 2031; 0,6 em 2032; 0 em 2033. PIS/Cofins/IPI saem integralmente em 2027 (extintos em 01/01/2027).
4. **Preço novo** `B × (1 + alíquotaEfetiva% + icmsIssRemanescente%)` — a margem em R$ (`B − custo`) fica exatamente igual à de hoje.
5. **Impacto de manter o preço** — a base líquida cai para `preço / (1 + alíquotaEfetiva% + icmsIssRemanescente%)` e a margem encolhe; o impacto é a diferença em pontos percentuais.

## Hipóteses e simplificações (valide com o contador)

- **CBS 2029–2033 = 11,3%**: o desconto de 0,1 p.p. vale só em 2027–2028 (LC 214, art. 347); 2029 em diante usa a referência cheia. Hipótese de trabalho, editável.
- **IBS pleno = 16,6% (ESTIMATIVA)**: derivado da estimativa de IVA dual total de 27,9% (Ceribelli: IBS 18,7% + CBS 9,2%) menos a CBS de referência do TCU (11,3%). Não é número oficial; outras fontes estimam o total entre 26,5% e 28%. O IBS 2029–2032 é a fração do pleno (10/20/30/40%), seguindo a transição do ICMS/ISS.
- **ICMS/ISS remanescente aproximado como acréscimo sobre a base**: o cálculo exato "por dentro" do ICMS depende do regime e da operação. A v1 aproxima; o contador valida o número final.
- **Imposto Seletivo**: alíquota informada por item (0% quando não aplicável). A MP 1.399/2026 precisa virar lei — trate como incerto.
- **MEI**: a formulação sobre não incidência segue o guia HunterHub (30/11/2026) — confirmar com contador antes de afirmar.
- **Margem sem custo informado**: a margem mostrada é a fração do preço que fica líquida de tributos (custo = 0). Informe o custo para a margem real.

## Segurança

- Offline-first: nenhum dado sai do navegador; sem backend, analytics ou chamadas externas.
- Dinheiro em centavos inteiros; validação de entradas em CSV, formulário e alíquotas; linhas inválidas rejeitadas com motivo.
- CI com Gitleaks de histórico completo e Dependabot; lockfile versionado; nenhum segredo no código.

## Próximos passos / Roadmap

- **v2 — cenários comparados:** lado a lado 2027 vs 2033 por item; simulação "e se a CBS for X?" com alíquota editável por cenário; exportação por ano (todos os anos num só CSV).
- **v2 — Simples Nacional:** opção DAS x regime regular por item (crédito transferido ao cliente PJ), com mix de clientes — sem afirmar qual opção é melhor; a ferramenta simula, o contador decide.
- **v2 — validação de cClassTrib:** checagem do formato (6 dígitos) contra a tabela oficial embarcada, com comando de atualização dos dados.
- **v2 — caixa com split payment:** ponte com o `caixa-split` (simulação de caixa dia a dia com split) — o preço novo alimenta a projeção de caixa.
- **v2 — PWA offline total:** ícones PNG gerados, captura de tela de instalação e teste de uso sem rede.
- **v3 — importação de NF-e/XML:** ler o XML da nota para preencher preço, NCM e cClassTrib automaticamente (sem sair do navegador).
