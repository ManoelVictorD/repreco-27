# Teste adversário — repreco-27 (A21)

> Executado em 2026-12-07, como suíte automatizada em
> `tests/adversario.test.ts` (13 vetores). Nenhum vetor burlado sem correção.
> Reproduzir com `npm test`.

## Vetores tentados e resultado

| # | Vetor | Alvo | Resultado | Correção aplicada |
|---|---|---|---|---|
| 1 | Injeção de fórmula na exportação: produto `=2+5+cmd`, `+2+5`, `-2+5`, `@SUM(1+1)`, `=COMANDO()`, `\t=2+5` | `exportarCsv` | ✅ BLOQUEADO — célula sai com apóstrofo inicial (`'=...`), nunca como fórmula | — |
| 2 | Fórmula em NCM e cClassTrib (`=1+1`, `@x`) | `exportarCsv` | ✅ BLOQUEADO — neutralizados como o produto | — |
| 3 | XSS armazenado: produto `<script>alert(1)</script>` | importação + exportação | ✅ BLOQUEADO — fica como dado (string); a linha exportada mantém as 18 colunas e o texto literal, sem execução | — |
| 4 | Produto com aspas e `;` (`Arroz "premium"; 5kg`) | `exportarCsv` | ✅ BLOQUEADO — campo sai entre aspas com `""` escapado, sem quebrar a estrutura | — |
| 5 | CSV com 5.001 linhas (acima do teto de 5.000) | `parseCsvCatalogo` | ✅ BLOQUEADO — importação inteira rejeitada, 0 itens | — |
| 6 | Preço absurdo (`99999999999999`), negativo, texto, `1e999` (Infinity) e IS de 150% | `parseCsvCatalogo` | ✅ BLOQUEADO — viram erro de linha; só a linha válida é importada | — |
| 7 | CSV vazio e CSV sem colunas obrigatórias | `parseCsvCatalogo` | ✅ BLOQUEADO — 0 itens, com motivo registrado | — |
| 8 | Cabeçalho `__proto__` | `parseCsvCatalogo` | ✅ BLOQUEADO — cabeçalho desconhecido é ignorado; protótipo intacto | — |
| 9 | Redução `__proto__` / `constructor` / `toString` (cadeia de protótipo) | `validarItem` / `reprecificar` / `aliquotaEfetivaNovaPct` | ⚠️ ENCONTRADO E CORRIGIDO — `"__proto__" in REDUCOES` era `true` pela cadeia de protótipo e `.fator` virava `undefined` → NaN silencioso em toda a conta | Guarda por propriedade própria (`hasOwnProperty`) em `validarItem` e `aliquotaEfetivaNovaPct` (`src/lib/calc.ts`) |
| 10 | Entrada válida nunca devolve NaN/Infinity | `reprecificar` | ✅ BLOQUEADO — todos os números do resultado são finitos | — |
| 11 | `reaisParaCentavos(NaN / Infinity / -1)` | `reaisParaCentavos` | ✅ BLOQUEADO — lança erro | — |
| 12 | Alíquota hostil no JSON importado: NaN, Infinity, negativa, >100, string | `validarAliquotas` | ✅ BLOQUEADO — rejeitada com mensagem do campo | — |
| 13 | JSON que não é objeto / sem ano | `validarAliquotas` | ✅ BLOQUEADO — rejeitado | — |

## Falhas encontradas durante o teste (corrigidas antes do push)

1. **Redução pela cadeia de protótipo virava NaN** (vetor 9): a
   validação usava `reducao in REDUCOES`, que retorna `true` para
   `__proto__`, `constructor` e `toString` (herdados de
   `Object.prototype`). Como `REDUCOES["__proto__"]` é o próprio
   protótipo, `.fator` era `undefined` e a alíquota efetiva, o imposto
   novo, o preço novo e as margens viravam `NaN` — sem erro, sem aviso.
   O caminho da UI estava protegido (o `parseReducao` do CSV só devolve
   os 4 valores válidos), mas a função pública aceitava o valor hostil.
   Corrigido: checagem por propriedade própria em `validarItem` e em
   `aliquotaEfetivaNovaPct`.
2. **Typecheck com TypeScript 7** (fora da suíte, achado do CI): o PR do
   Dependabot para TypeScript 7.0.2 falhava com `TS2882` em
   `src/main.tsx` porque faltava o `src/vite-env.d.ts` (referência aos
   tipos `vite/client` para o `import './index.css'`). Corrigido com a
   criação do arquivo; typecheck, testes e build passam com TS 5.9.3 e
   com TS 7.0.2.

## Risco residual conhecido

- **Alíquotas são estimativas** (ver THREAT-MODEL): o simulador não dá
  consultoria tributária; os dados de `src/data/aliquotas.json` são
  versionados e editáveis.
- **Dependabot — majors com breaking change** (fora da suíte): os PRs de
  React 19 (ERESOLVE: `@types/react-dom` 18 × `@types/react` 19) e de
  Tailwind 4 (exige `@tailwindcss/postcss`) falham no CI por
  incompatibilidade dos majors — migração planejada, não bug do main.

## Como reproduzir

```bash
npm test   # inclui tests/adversario.test.ts (13 vetores)
```
