# SLO e recuperação — repreco-27 — Reprecifique o catálogo inteiro para a reforma tributária

- **Objetivo:** demonstração/serviço disponível e íntegro; orçamento
  de erro mensal de 1% das verificações de uptime (quando há uptime).
- **Detecção:** workflow de uptime/console do CI; falha abre alerta e
  só fecha com recuperação verificada, nunca por silêncio.
- **Recuperação:** rollback pela release anterior (docs/ROLLBACK.md);
  dado local do usuário não é tocado pela recuperação.
- **Revisão:** SLO e orçamento revistos a cada rotação de especialistas.

## Caixa-preta e caixa-branca em 31/12/2026

Referência: Google SRE Book, capítulo Monitoring Distributed
Systems. Sintoma caixa-preta deste produto: a tabela de preços recalcular ano a ano sem sair do navegador. Sinal
caixa-branca correspondente: a base líquida em centavos, a alíquota efetiva e os erros de validação por item. Chamado imediato só quando o
sintoma atinge quem usa ou quando a causa iminente está nomeada e
bem definida; detalhe interno sem sintoma vai para painel e
registro de investigação, sem chamado por cada variação interna.
Falha escondida por repetição automática conta como causa a
investigar no sinal interno, mesmo com a tela ainda respondendo.

## Quando chamar uma pessoa (ESP-20, 2027-01-01)

Catálogo reprecificado errado vira prejuízo na prateleira, então o
chamado pede urgência, ação e dano aparente juntos: o cálculo passa a
entregar preço ou margem errados para quem exporta agora, existe
conserto executável (corrigir a alíquota, reverter a entrega ou travar
a exportação) e o erro já pode ter saído em CSV para a loja. Item sem
preço, alíquota editada ilegível voltando à oficial e espera de QA
ficam em registro e painel.
