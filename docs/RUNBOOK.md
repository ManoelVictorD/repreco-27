# Runbook de operacao: repreco-27

Superficie operada: PWA estatica React e Vite no GitHub Pages
(https://manoelvictord.github.io/repreco-27/), calculo local em
src/lib/calc.ts, importacao em src/lib/csv.ts e catalogo do usuario em
IndexedDB via Dexie (src/lib/db.ts). Nao ha servidor nem envio do
catalogo para fora do navegador.

## Sintomas

- Preco novo ou margem errada para um ano entre 2027 e 2033.
- CSV recusado, ou linhas com erro sem numero de linha na tela.
- Painel de aliquotas mostrando valor vencido ou sem fonte e data.
- Demonstracao fora do ar, tela branca ou erro no console do navegador.
- Usuario com versao antiga apos deploy, por cache do service worker.

## Diagnostico com comandos do repo

```bash
npm ci
npm test
npm run check-frescor
npm run typecheck
npm run build
npm run perf-budget
curl -I https://manoelvictord.github.io/repreco-27/
```

- Preco errado: reproduza com examples/exemplo-catalogo.csv, confira o
  ano selecionado e os valores de src/data/aliquotas.json (versao,
  fontes e data) antes de suspeitar de src/lib/calc.ts. O fuzz do parser
  fica em fuzz/fuzz-csv.ts e roda no workflow fuzz.yml.
- Frescor vencido: o workflow frescor-dados.yml roda as segundas e
  falha de proposito. Nao silencie a falha: atualize a aliquota com
  fonte oficial nova.
- Tela branca: abra a demonstracao como espectador, leia o console e
  rode npm run a11y-check sobre o dist gerado pelo build.

## Mitigacao

- Aliquota errada ou vencida: corrija somente src/data/aliquotas.json,
  suba a versao do arquivo, registre fonte e data, e rode
  npm run check-frescor mais npm test antes de publicar.
- Erro de calculo: corrija src/lib/calc.ts ou src/lib/rates.ts com
  teste de regressao no mesmo commit. Nunca ajuste preco na mao na
  interface para compensar erro de formula.
- Cache antigo: oriente fechar e reabrir o PWA instalado. Nunca peca
  para apagar dados do site sem avisar que o catalogo em IndexedDB
  some junto. Exportar o CSV antes e o caminho seguro.
- Importacao quebrada: valide separador e decimal do arquivo do
  usuario contra o formato aceito no README. Linha invalida deve ser
  listada com motivo, nunca derrubar a importacao inteira.

## Rollback

Siga docs/ROLLBACK.md: redeploy no Pages do commit da ultima tag boa,
sem tocar o IndexedDB de quem usa. Depois do rollback, importe o CSV
de exemplo na demonstracao e confira um preco conhecido por ano.

## Subida e verificacao de saude

Push na main dispara ci.yml e pages.yml. Saude confirmada somente com
CI verde no HEAD, pages.yml concluido, curl retornando HTTP 200 e a
demonstracao abrindo com console limpo e importacao do exemplo
funcionando. O workflow uptime.yml confere a demonstracao todo dia.

## Limiares do SLO

Para o repreco-27, docs/SLO.md reserva 1% de orcamento mensal de erro
das verificacoes de
uptime. Falha de uptime ou de frescor abre incidente e so fecha com
recuperacao verificada na demonstracao, nunca por silencio do alerta.

## Escalacao e contato

Dono: ManoelVictorD. Problema comum entra por issue com o template do
repo (SUPPORT.md). Falha de seguranca nunca vai para issue publica:
siga o relato privado do SECURITY.md, sem catalogo de cliente, sem
segredo e sem dado pessoal no relato. Pos-incidente sem culpa: causa,
impacto, correcao e trava nova registrados no CHANGELOG na mesma
passada.
