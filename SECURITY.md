# Política de Segurança — repreco-27

## Escopo

O repreco-27 é um simulador **offline-first**: não há backend, contas, autenticação nem envio de dados. Todo o catálogo fica no navegador do usuário (IndexedDB). A superfície de ataque é, portanto, pequena — e é tratada com rigor mesmo assim.

## O que é protegido

- **Dados do usuário:** o catálogo nunca sai do navegador. Não há analytics, telemetria, chamadas externas nem cookies de rastreamento.
- **Integridade do código:** dependências fixas com lockfile versionado (`package-lock.json`); Dependabot ativo; CI roda `npm audit` e Gitleaks (varredura de histórico completo) a cada push.
- **Entradas:** CSV, formulário manual e alíquotas editáveis são validados antes de qualquer uso (tipos, intervalos 0–100%, valores em centavos inteiros). Linhas inválidas são rejeitadas com motivo, sem quebrar a aplicação.
- **Dinheiro:** todos os valores monetários são centavos inteiros — nunca float de reais.
- **Conteúdo:** nenhuma interpolação de dados do usuário em HTML (React escapa por padrão); nenhuma `eval`, nenhum `innerHTML` com dados do CSV.

## Como reportar uma vulnerabilidade

**Não abra uma issue pública** com detalhes da falha. Reporte de forma privada
em [GitHub Security Advisories](https://github.com/ManoelVictorD/repreco-27/security/advisories/new)
("Report a vulnerability") ou envie e-mail para victorduarterabelo@gmail.com
com o assunto `[repreco-27] Segurança`, sem incluir dados reais de catálogo
ou credenciais.

Vulnerabilidades confirmadas são corrigidas com prioridade e o fix é publicado com crédito ao repórter (se desejado).

## O que este projeto NÃO é

- **Não é consultoria tributária.** O simulador informa cenários com os dados de `src/data/aliquotas.json`; a decisão fiscal é do contador da empresa. Não há promessa de conformidade.
- **Não emite NF-e nem se integra a sistemas contábeis** (fora do escopo da v1).
- **Não garante que as alíquotas estejam atualizadas.** Os dados são versionados, com fonte e data, e editáveis na interface — confira na fonte oficial antes de decidir.
