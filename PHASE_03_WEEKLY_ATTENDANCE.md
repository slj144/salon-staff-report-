# Fase 03 — Weekly Attendance

**Status:** concluída em 21/07/2026  
**Dependências:** autenticação e gestão de staff concluídas  
**Objetivo:** substituir a grade semanal principal do HOB com uma experiência mais clara, segura e responsiva.

## Entrega desta fase

- attendance codes oficiais criados automaticamente no MongoDB;
- semana canónica de domingo a sábado;
- criação idempotente de uma semana;
- snapshot da equipa ativa no período;
- seleção de um status por pessoa/dia;
- autosave no MongoDB;
- comentário semanal por colaborador;
- totais automáticos por colaborador;
- progresso de preenchimento da semana;
- pesquisa e filtro por payment type;
- navegação entre semanas;
- tabela otimizada para desktop/tablet;
- cartões por pessoa em mobile;
- estados vazio, loading, erro e gravação;
- auditoria das alterações.

## Limite desta fase

Esta fase cria e edita semanas em estado `DRAFT`. Review, fechamento, reabertura, PDF, Excel e email serão entregues nas fases seguintes.

## Attendance codes e cálculos

| Code | Label | Worked | Sick | Holiday | Training | Unpaid | Late | AWOL |
|---|---|---:|---:|---:|---:|---:|---:|---:|
| IN | In work | 1 | 0 | 0 | 0 | 0 | 0 | 0 |
| DO | Day off | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| H | Holiday | 0 | 0 | 1 | 0 | 0 | 0 | 0 |
| HD | Half-day holiday | 0.5 | 0 | 0.5 | 0 | 0 | 0 | 0 |
| SK | Sick leave | 0 | 1 | 0 | 0 | 0 | 0 | 0 |
| HS | Half-day sick leave | 0.5 | 0.5 | 0 | 0 | 0 | 0 | 0 |
| TR | Training | 1 | 0 | 0 | 1 | 0 | 0 | 0 |
| UL | Unpaid leave | 0 | 0 | 0 | 0 | 1 | 0 | 0 |
| AW | Absent without leave | 0 | 0 | 0 | 0 | 0 | 0 | 1 |
| LA | Late | 1 | 0 | 0 | 0 | 0 | 1 | 0 |
| CO | College | 1 | 0 | 0 | 0 | 0 | 0 | 0 |
| ML | Maternity leave | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| AS | Working at another salon | 1 | 0 | 0 | 0 | 0 | 0 | 0 |
| FS | Future starter | 0 | 0 | 0 | 0 | 0 | 0 | 0 |

Os pesos ficam no backend. O frontend mostra uma prévia, mas o valor retornado pela API é sempre a fonte oficial.

## Modelo MongoDB

### `attendancestatuses`

- `code`, `label`, `description`;
- pesos de cada categoria;
- `requiresComment`, `requiresLateMinutes`;
- `sortOrder`, `isActive`, `calculationVersion`.

### `attendanceweeks`

- `weekStart`, `weekEnding`, `state`;
- `calculationVersion`;
- snapshots da equipa;
- sete daily entries por pessoa;
- comentário semanal;
- `createdBy`, `updatedBy` e timestamps.

Cada pessoa na semana guarda nome, função e payment type como snapshot. Alterar o perfil de staff no futuro não modifica uma semana já criada.

## Endpoints

- `GET /api/v1/attendance-statuses`;
- `POST /api/v1/attendance-weeks` — cria ou devolve a semana existente;
- `GET /api/v1/attendance-weeks/:weekEnding`;
- `PUT /api/v1/attendance-weeks/:weekId/entries`;
- `PATCH /api/v1/attendance-weeks/:weekId/staff/:weeklyStaffId/comment`.

## Regras

1. `weekEnding` precisa ser sábado.
2. `weekStart` é sempre seis dias antes, domingo.
3. Uma semana por salão/data; no MVP existe um salão.
4. Criar a mesma semana novamente não duplica documentos.
5. Apenas staff ativo em algum momento do intervalo entra no snapshot inicial.
6. Cada snapshot recebe sete entradas, inicialmente sem status.
7. A data editada precisa pertencer à semana.
8. Status precisa existir e estar ativo.
9. Semana fora de `DRAFT` não aceita edição normal.
10. Comentário é limitado a 1.000 caracteres.
11. `AW` e `LA` podem ser gravados no draft, mas serão sinalizados para informações obrigatórias no review.
12. Toda alteração persiste quem e quando alterou.

## UX desktop

- cabeçalho com semana anterior/próxima e seletor de data;
- progresso visível;
- primeira coluna fixa com staff;
- sete dias com data e seletor de status;
- total worked visível na linha;
- comentário editável sem poluir a grade;
- legenda de códigos disponível na página;
- filtros de nome e payment type.

## UX mobile

- um cartão por colaborador;
- sete linhas de dia/status;
- resumo worked/holiday/sick;
- comentário dentro do cartão;
- feedback de gravação;
- filtro “missing” para concluir rapidamente.

## Critérios de aceite

- abrir Weekly Attendance cria ou recupera a semana atual;
- semana mostra exatamente domingo a sábado;
- staff ativo é copiado para a semana somente uma vez;
- todos os 14 códigos aparecem com label;
- cada seleção permanece após refresh;
- os totais batem com a tabela deste documento;
- half-day produz valores 0.5;
- progresso reflete células preenchidas de um total de 7 por pessoa;
- comentário permanece após refresh;
- semana sem staff orienta o utilizador para a página Staff;
- interface é utilizável em desktop e mobile;
- API rejeita datas, IDs e códigos inválidos;
- builds e testes passam nos dois projetos.

## Resultado da verificação

- 14 attendance codes criados e lidos do MongoDB local;
- semana `19/07/2026 — 25/07/2026` recuperada de forma idempotente;
- staff real existente foi incluído como snapshot;
- build do backend aprovado;
- 12 testes do backend aprovados;
- build do frontend aprovado;
- 7 testes do frontend aprovados;
- updates de células usam operações atómicas do MongoDB para evitar que autosaves paralelos sobrescrevam outras células;
- nenhum status fictício foi deixado preenchido durante a validação.

## Decisões adicionais tomadas durante a implementação

- ao reabrir uma semana `DRAFT`, novos colaboradores elegíveis ainda não incluídos são adicionados como novos snapshots;
- snapshots existentes nunca recebem nome/função atualizados automaticamente;
- selects podem ser limpos enquanto a semana está em draft;
- comentários são gravados no `blur`, reduzindo requisições a cada tecla;
- a grade desktop tem a coluna de staff fixa e scroll horizontal controlado;
- abaixo de 760px, a grade é substituída por cartões, não apenas comprimida.

## Próxima fase

Fase 04 — Review & Close: validações de pendências, detalhes obrigatórios de `Late`/`AWOL`, fechamento, reabertura com motivo e snapshot versionada para relatórios.
