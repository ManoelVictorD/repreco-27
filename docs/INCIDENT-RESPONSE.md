# Resposta a incidente — repreco-27 (baseline A26)

Plano curto para quando uma vulnerabilidade ou incidente for encontrado
neste repositório. O projeto é um site estático (GitHub Pages) com
simulador 100% local no navegador — sem servidor, sem conta de usuário
e sem dado enviado a lugar nenhum. O plano é proporcional a esse escopo.

## 1. Quem age

- **Mantenedor:** Manoel Victor Duarte (victorduarterabelo@gmail.com).
- Reportes chegam por GitHub Security Advisory ou pelo e-mail acima
  (ver `SECURITY.md` — resposta em até 7 dias, correção em até 30 dias).

## 2. Como conter

| Situação | Contenção imediata |
|---|---|
| Segredo commitado por engano | Revogar/girar o segredo no provedor; remover do histórico com `git filter-repo` + force-push via API (nunca só `git revert`); Gitleaks + push protection bloqueiam a reentrada |
| Dependência vulnerável (HIGH/CRITICAL) | Travar a versão no lockfile ou subir para a corrigida; se não houver fix, registrar exceção no THREAT-MODEL e monitorar o advisory |
| Cálculo errado no ar (alíquota ou fórmula) | Corrigir `src/data/aliquotas.json` ou `src/lib/calc.ts`, com teste de regressão; republicar o Pages e avisar na release — o simulador não dá consultoria tributária, mas número errado é P0 |
| CSV malicioso circulando (fórmula / XSS) | A importação e a exportação já neutralizam fórmulas (`escaparCsv`) e tratam texto como dado; se surgir bypass, corrigir o parser/exportador e registrar no teste adversário |
| Site fora do ar (Pages) | Verificar o workflow de deploy e o uptime (`.github/workflows/uptime.yml`); republicar a partir do `main` verde |

## 3. Prazos

- **P0 (vazamento de segredo, cálculo errado no ar, RCE):** conter em até **24 h**.
- **P1 (HIGH/CRITICAL em dependência):** corrigir na próxima janela de trabalho.
- **P2 (demais):** próximo ciclo, com registro no THREAT-MODEL.

## 4. Como comunicar

- Usuários do site: nota na release + atualização do README/THREAT-MODEL.
- Quem reportou: resposta no canal do reporte (Advisory/e-mail), com
  crédito se desejar, após a correção (divulgação coordenada — ver
  `SECURITY.md`).
- Sem dado de usuário envolvido (tudo fica no navegador do usuário),
  não há notificação de titular (LGPD) a fazer.

## 5. Como registrar

- Post-mortem curto no fim de `docs/THREAT-MODEL.md`: o que aconteceu,
  o que foi feito, o que mudou para não repetir. O CI tem que estar
  verde após a correção (A12) antes de qualquer declaração de resolvido.
