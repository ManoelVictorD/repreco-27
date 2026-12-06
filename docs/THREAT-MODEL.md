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
| Cálculo | Centavos inteiros (nunca float para R$); preço novo preserva a margem em R$ exatamente; 51 testes automatizados, incluindo casos de borda da transição |
| Entrada | Parser tolerante com validação de todas as entradas (CSV, formulário, alíquotas); linhas inválidas rejeitadas com motivo e número da linha; sem `eval`, sem `dangerouslySetInnerHTML` |
| Exportação | Neutralização de injeção de fórmula: célula que começa com `=`, `+`, `-`, `@`, tab ou CR ganha apóstrofo inicial (marcador de texto do Excel); testado |
| Alíquotas | Dados versionados (versão + fontes + data) em `src/data/aliquotas.json`; edição pelo usuário é explícita e visível; aviso "confirme com o seu contador" na tela e no README |
| Navegador | CSP via `<meta>`; sem script/fonte/imagem de terceiros em runtime; fontes auto-hospedadas |
| Dependências | Lockfile versionado; Dependabot (npm + Actions); `npm audit` no CI; Trivy (HIGH/CRITICAL) no CI; Semgrep (SAST) no CI |
| Segredos | Nenhum segredo existe no projeto; Gitleaks com varredura de histórico completo no CI (bloqueante) |
| Pipeline | CI com checkout de profundidade total (para o Gitleaks); deploy do Pages só via workflow com permissão mínima |
| Privacidade | Sem analytics, sem rastreador; nada é enviado — o catálogo nunca sai do navegador |
| Dados | Exportar CSV/PDF é o backup (a v1 não tem importar backup de volta — ver roadmap) |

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
