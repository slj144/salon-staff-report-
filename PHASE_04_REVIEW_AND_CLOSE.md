# Fase 04 — Review & Close

**Status:** concluída em 21/07/2026  
**Dependência:** Weekly Attendance concluída  
**Objetivo:** impedir semanas incompletas, formalizar a aprovação do gestor e preservar uma versão imutável para relatórios.

## Fluxo

```text
DRAFT → READY_FOR_REVIEW → CLOSED
  ↑            |
  └────────────┘ Return to editing

CLOSED → DRAFT somente com motivo de reabertura
```

## Entrega desta fase

- página dedicada de revisão;
- checklist de completude;
- lista clicável/identificável de pendências;
- validação de todas as 7 entradas por pessoa;
- detalhes obrigatórios para `AW` e `LA`;
- edição de comentário e late minutes durante a revisão;
- resumo de totais e exceções;
- transição para `READY_FOR_REVIEW`;
- retorno controlado para edição;
- fechamento da semana;
- versão imutável da semana fechada;
- bloqueio de edição normal após fechamento;
- reabertura com motivo obrigatório;
- auditoria de todas as transições.

## Validações

### Bloqueiam Ready/Close

- qualquer dia sem attendance status;
- `AW` sem comentário diário ou semanal;
- `LA` sem número de minutos, comentário diário ou comentário semanal;
- semana sem staff;
- código histórico desconhecido;
- estrutura diferente de sete dias por pessoa.

### Não bloqueiam, mas aparecem no resumo

- sick leave;
- holiday;
- training;
- unpaid leave;
- maternity leave;
- college;
- working at another salon.

## Estados

### `DRAFT`

- grade editável;
- review pode ser executado quantas vezes for necessário;
- somente uma semana sem pendências pode avançar.

### `READY_FOR_REVIEW`

- validações passaram;
- edição diária fica bloqueada para evitar mudanças acidentais;
- gestor pode fechar ou retornar a `DRAFT`.

### `CLOSED`

- grade bloqueada;
- `closureVersion` incrementada;
- snapshot completo guardado em `attendanceweekversions`;
- snapshot contém staff, dias, comentários, totais, regras e metadata de fechamento;
- será a fonte da futura geração de PDF/Excel.

### Reabertura

- disponível apenas para utilizador autorizado;
- motivo mínimo de cinco caracteres;
- versão fechada anterior permanece imutável;
- semana retorna a `DRAFT`;
- próximo fechamento cria nova versão.

## Collection `attendanceweekversions`

- `weekId`;
- `weekEnding`;
- `versionNumber`;
- snapshot completo;
- `createdBy`, `createdByName`, `createdAt`;
- índice único `(weekId, versionNumber)`.

## Endpoints

- `POST /api/v1/attendance-weeks/:weekId/validate`;
- `POST /api/v1/attendance-weeks/:weekId/ready-for-review`;
- `POST /api/v1/attendance-weeks/:weekId/return-to-draft`;
- `POST /api/v1/attendance-weeks/:weekId/close`;
- `POST /api/v1/attendance-weeks/:weekId/reopen`;
- `GET /api/v1/attendance-weeks/:weekId/versions`.

## UX da revisão

- cabeçalho com semana e estado;
- score de completude;
- cards de “Missing”, “Needs details” e “Exceptions”;
- pendências agrupadas por pessoa;
- campos de late minutes/comentário no próprio review;
- resumo por colaborador;
- CTA muda conforme o estado;
- confirmação explícita antes do fechamento;
- formulário de motivo antes da reabertura;
- acesso rápido de volta à grade.

## Critérios de aceite

- semana incompleta não avança para ready;
- cada pendência identifica pessoa e dia;
- detalhes de `AW`/`LA` podem ser corrigidos e revalidados;
- semana válida avança para `READY_FOR_REVIEW`;
- ready pode retornar para draft;
- ready fecha apenas após confirmação;
- close cria exatamente uma nova versão;
- semana fechada rejeita edição de attendance;
- versão contém os mesmos totais exibidos no fechamento;
- reabertura sem motivo é rejeitada;
- reabertura preserva versão anterior;
- novo fechamento incrementa a versão;
- transições aparecem na auditoria;
- desktop e mobile mantêm ações claras;
- builds e testes passam.

## Resultado da verificação

- validação executada na semana local sem alterar dados;
- semana local retornou `valid: true`, zero pendências e estado `DRAFT`;
- nenhum fechamento ou reabertura foi executado automaticamente;
- backend passou no build e em 18 testes;
- frontend passou no build e em 7 testes;
- falha ao persistir uma versão provoca rollback seguro do estado `CLOSED` para `READY_FOR_REVIEW`;
- edição diária continua atómica e bloqueada fora de `DRAFT`.

## Decisões adicionais

- `LA` aceita minutos ou comentário como detalhe suficiente;
- comentário semanal também satisfaz contexto obrigatório de `AW`/`LA`;
- review pode corrigir detalhes de exceção, mas status ausente volta para a grade principal;
- fechamento exige duas ações conscientes: marcar ready e confirmar close;
- a aplicação não fecha automaticamente uma semana completa;
- reabertura mantém `closureVersion` e o documento imutável anterior;
- relatórios da próxima fase serão gerados da version, não da semana editável.

## Próxima fase

Fase 05 — Payroll Reports: geração de PDF e Excel a partir da versão fechada, arquivo de relatórios e preparação para envio por email.
