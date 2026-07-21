# Method Staff Attendance — Plano completo do projeto

**Status:** implementação em curso — fases funcionais 01–06 concluídas; Fase 07 planeada
**Versão:** 1.2
**Idioma da aplicação:** inglês britânico (`en-GB`)  
**Fuso horário:** `Europe/London`  
**Semana operacional:** domingo a sábado

## 1. Visão do produto

O Method Staff Attendance será uma aplicação web simples, segura e responsiva para substituir apenas a parte de registo de presença do antigo sistema HOB. O gestor poderá preencher a presença diária da equipa, rever semanas anteriores, fechar uma semana e produzir um resumo pronto para o contabilista.

O produto deve transmitir a identidade da Method: clareza, consistência, atenção ao detalhe e confiança. A interface será contida, rápida e profissional, usando a paleta oficial Method White (`#FFFCFA`) e Method Black (`#141414`), com bastante espaço, alinhamento preciso e linguagem direta.

### Resultado esperado

Ao final de cada semana, o gestor deve conseguir:

1. abrir a semana correta;
2. preencher ou confirmar os sete dias de toda a equipa;
3. identificar imediatamente dados em falta ou situações que exigem comentário;
4. conferir totais calculados automaticamente;
5. fechar a semana;
6. gerar PDF e Excel;
7. enviar o relatório ao contabilista;
8. encontrar novamente qualquer relatório no arquivo.

## 2. Material analisado

As pastas `backend` e `frontend` estão separadas, mas vazias. Portanto, não há código legado ou decisões técnicas que precisem ser preservadas.

**Ajuste necessário antes do scaffold:** no disco, os dois nomes possuem um espaço no final (`backend ` e `frontend `). Eles devem ser renomeados para `backend` e `frontend`, sem espaço, para evitar falhas em scripts, CI, Docker e deploy. O plano não renomeia as pastas nesta etapa.

Foram analisados:

- o escopo funcional enviado;
- a planilha `Method_Staff_Attendance_Payroll.xlsx`;
- quatro capturas do sistema HOB anterior;
- o guia de marca Method V1.0;
- os monogramas fornecidos.

### O que será preservado do processo anterior

- grade semanal de domingo a sábado;
- equipa agrupável por tipo de pagamento;
- código de presença por pessoa e por dia;
- comentários;
- totais semanais;
- resumo para payroll;
- possibilidade de adicionar um membro temporário à semana.

### O que será melhorado

- interface verdadeiramente responsiva;
- descrições completas junto aos códigos;
- autosave com indicação de estado;
- validação de dias não preenchidos;
- campos estruturados para atraso, além de comentário livre;
- histórico de alterações;
- desativação de colaboradores sem apagar o passado;
- fechamento e reabertura controlados;
- PDF e Excel consistentes;
- envio por email com registo do resultado;
- arquivo pesquisável;
- segurança e backups documentados;
- identidade visual Method.

### Limite de dados pessoais

O formulário antigo de “new starter” contém morada, data de nascimento, estado civil, conta bancária, National Insurance e contacto de emergência. Esses dados **não são necessários para attendance** e não serão armazenados neste sistema. Isso reduz exposição, responsabilidade e risco de proteção de dados.

## 3. Escopo funcional fechado

### 3.1 Autenticação e acesso

- login de administrador por email e palavra-passe;
- recuperação de palavra-passe por link temporário;
- sessão segura com expiração;
- logout;
- dois níveis preparados no modelo:
  - `ADMIN`: gere utilizadores, equipa, configurações e semanas;
  - `MANAGER`: preenche, corrige e envia semanas;
- no MVP poderá existir apenas um administrador, sem impedir evolução futura;
- todas as alterações relevantes ficam associadas ao utilizador responsável.

### 3.2 Gestão de colaboradores

- listar ativos e inativos;
- criar colaborador;
- editar nome, função, tipo de pagamento e datas de atividade;
- desativar e reativar, nunca apagar permanentemente;
- procurar e filtrar por nome, função, PAYE/self-employed e estado;
- campos mínimos:
  - nome completo;
  - função;
  - tipo de pagamento: `PAYE` ou `SELF_EMPLOYED`;
  - data de início;
  - data de saída opcional;
  - observação administrativa opcional;
  - ativo/inativo;
- colaboradores futuros aparecem somente a partir da sua data de início;
- um colaborador pode ser incluído excecionalmente numa semana específica;
- nome, função e tipo de pagamento serão copiados para a semana como snapshot, preservando relatórios antigos mesmo após uma edição futura.

### 3.3 Attendance semanal

- navegar para semana anterior, atual, seguinte ou escolher data;
- a data canónica da semana será o sábado de encerramento (`weekEnding`);
- criar a semana na primeira abertura, incluindo a equipa ativa naquele intervalo;
- exibir domingo a sábado;
- editar status de cada dia;
- comentário diário opcional e comentário semanal por colaborador;
- preenchimento por teclado e toque;
- copiar status para outros dias selecionados;
- aplicar um status a uma linha, com confirmação;
- filtros por PAYE/self-employed, função, nome e pendências;
- destacar dias ainda não preenchidos;
- autosave e também ação explícita “Save changes”;
- aviso antes de sair quando houver gravação com erro;
- totais recalculados imediatamente na tela e novamente no backend;
- semanas anteriores podem ser corrigidas por utilizador autorizado;
- semana fechada exige reabertura com motivo.

### 3.4 Status e regras de cálculo

O backend será a fonte oficial das regras; o frontend apenas apresenta uma prévia idêntica.

| Código | Status | Worked | Sick | Holiday | Training | Unpaid | Late | AWOL |
|---|---|---:|---:|---:|---:|---:|---:|---:|
| `IN` | In work | 1 | 0 | 0 | 0 | 0 | 0 | 0 |
| `DO` | Day off | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| `H` | Holiday | 0 | 0 | 1 | 0 | 0 | 0 | 0 |
| `HD` | Half-day holiday | 0.5 | 0 | 0.5 | 0 | 0 | 0 | 0 |
| `SK` | Sick leave | 0 | 1 | 0 | 0 | 0 | 0 | 0 |
| `HS` | Half-day sick leave | 0.5 | 0.5 | 0 | 0 | 0 | 0 | 0 |
| `TR` | Training | 1 | 0 | 0 | 1 | 0 | 0 | 0 |
| `UL` | Unpaid leave | 0 | 0 | 0 | 0 | 1 | 0 | 0 |
| `AW` | Absent without leave | 0 | 0 | 0 | 0 | 0 | 0 | 1 |
| `LA` | Late | 1 | 0 | 0 | 0 | 0 | 1 | 0 |
| `CO` | College | 1 | 0 | 0 | 0 | 0 | 0 | 0 |
| `ML` | Maternity leave | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| `AS` | Working at another salon | 1 | 0 | 0 | 0 | 0 | 0 | 0 |
| `FS` | Future starter | 0 | 0 | 0 | 0 | 0 | 0 | 0 |

Regras complementares:

- `LA` exige `lateMinutes` maior que zero ou uma observação;
- `AW` exige comentário;
- comentários podem ser exigidos futuramente por configuração, sem alterar o banco;
- valores de 0.5 nunca serão arredondados;
- total “Worked” mede dias equivalentes, não horas nem salário;
- a aplicação não decide tratamento tributário ou remuneração;
- os códigos ficam configuráveis, mas códigos usados historicamente não podem ser apagados;
- alteração de regra de cálculo deverá criar nova versão, sem mudar relatórios fechados anteriores.

### 3.5 Fechamento da semana

Estados da semana:

`DRAFT` → `READY_FOR_REVIEW` → `CLOSED` → `SENT`

- `DRAFT`: edição normal;
- `READY_FOR_REVIEW`: todos os dias válidos, aguardando conferência;
- `CLOSED`: snapshot imutável usado para gerar os documentos;
- `SENT`: relatório enviado com sucesso ao contabilista;
- uma semana fechada pode ser reaberta somente por utilizador autorizado;
- toda reabertura exige motivo e gera evento de auditoria;
- após correção, relatórios anteriores permanecem registados como versões substituídas, não desaparecem.

### 3.6 Relatório de payroll

O relatório deve conter:

- marca Method e título;
- intervalo da semana e data de geração;
- estado/versão;
- tabela por colaborador com tipo de pagamento, função e os sete totais;
- separação ou filtro claro entre PAYE e self-employed;
- totais gerais da semana;
- listas de nomes por categoria:
  - worked;
  - sick;
  - holiday;
  - training;
  - unpaid leave;
  - late;
  - AWOL;
  - maternity/college/another salon quando presentes;
- comentários relevantes;
- identificação de quem fechou/gerou o relatório;
- nota: “Attendance summary only — not a salary, tax or payslip calculation.”

Formatos:

- PDF A4 landscape, adequado para imprimir e anexar ao email;
- Excel `.xlsx` com folhas “Summary”, “Daily Attendance” e “Codes”;
- nomes previsíveis, por exemplo `method-attendance-2026-07-12-to-2026-07-18-v1.pdf`.

### 3.7 Envio por email

- destinatário principal configurado nas definições;
- CC opcional;
- assunto e corpo padronizados, editáveis antes do envio;
- anexar PDF e Excel;
- pré-visualizar antes do envio;
- registar destinatários, horário, utilizador, versão e resultado técnico;
- se o envio falhar, manter a semana fechada e permitir tentar novamente;
- nunca marcar como `SENT` apenas porque o botão foi pressionado;
- permitir download manual mesmo quando o serviço de email estiver indisponível.

### 3.8 Arquivo

- lista de semanas por data mais recente;
- pesquisar por intervalo de datas e estado;
- ver, descarregar e reenviar uma versão;
- mostrar histórico de versões e qual é a atual;
- mostrar quando e por quem foi fechada, reaberta, gerada e enviada;
- não permitir exclusão de relatórios pela interface normal.

## 4. Experiência e telas

### 4.1 Login

- monograma Method;
- formulário curto e centralizado;
- mensagens de erro discretas e claras;
- recuperação de acesso.

### 4.2 Dashboard

- cartão principal “This week” com progresso de preenchimento;
- atalho “Continue attendance”;
- indicação da última semana enviada;
- alertas objetivos: dias em falta, envio pendente ou falha de email;
- atalhos para Staff, Reports e Settings.

### 4.3 Weekly Attendance — desktop/tablet

- cabeçalho fixo com intervalo, navegação e estado;
- primeira coluna fixa com colaborador, tipo e função;
- sete colunas de dias;
- totais acessíveis num painel lateral ou expansível;
- status exibido como código e descrição, não apenas sigla;
- cores servem como apoio e nunca como única forma de compreensão;
- linha de ações com autosave, review e close week.

### 4.4 Weekly Attendance — telemóvel

Uma tabela de 18 colunas não funciona bem no telemóvel. A visualização mobile será em cartões por colaborador:

- nome, função e payment type no topo;
- seletor compacto para cada dia;
- resumo da pessoa recolhível;
- navegação “previous/next staff”;
- filtro de pendências para preenchimento rápido;
- botão de guardar/estado de sincronização sempre visível.

### 4.5 Staff

- tabela em desktop e cartões em mobile;
- drawer/modal para criar e editar;
- desativação com confirmação e explicação do efeito;
- indicação de futuros starters.

### 4.6 Review & Close

- checklist de completude;
- lista clicável de pendências;
- totais e situações excecionais em destaque;
- confirmação de fechamento;
- acesso imediato à prévia do relatório.

### 4.7 Reports Archive

- lista por semana com estado, versão e envio;
- prévia do PDF;
- download PDF/Excel;
- histórico de envio;
- reenvio.

### 4.8 Settings

- utilizadores autorizados;
- email do contabilista;
- códigos de attendance e regras que podem ser editadas com segurança;
- dados básicos do salão;
- preferências de email;
- informação do último backup visível apenas para admin.

## 5. Direção visual

- fundo principal Method White `#FFFCFA`;
- texto e superfícies escuras Method Black `#141414`;
- cinzas quentes para divisórias e estados neutros;
- cores semânticas contidas para sucesso, aviso e erro;
- Neue Haas Grotesk quando houver licença/webfont disponível;
- fallback recomendado: `Helvetica Neue`, `Helvetica`, `Arial`, sans-serif;
- headings fortes e compactos; body copy arejado;
- layouts alinhados à esquerda, baseados em grid e com bastante espaço;
- monograma circular para favicon/app icon e primary wordmark quando o ficheiro oficial estiver disponível;
- contraste mínimo WCAG AA, foco visível e alvos de toque de pelo menos 44px;
- animações curtas apenas para feedback de gravação, abertura de painéis e transições de estado.

## 6. Arquitetura recomendada

Como as duas aplicações começam do zero e precisam permanecer separadas:

### Frontend

- React + TypeScript + Vite;
- React Router;
- TanStack Query para estado do servidor/cache;
- React Hook Form + Zod para formulários;
- Tailwind CSS com tokens próprios da Method ou CSS Modules; decisão final no scaffold;
- Vitest + Testing Library;
- Playwright para fluxos críticos;
- PWA instalável como melhoria, sem depender de funcionamento offline no MVP.

### Backend

- Node.js LTS + TypeScript;
- Fastify com arquitetura modular;
- MongoDB gerido;
- Mongoose com schemas estritos, índices e scripts versionados para migrações de dados;
- autenticação por cookie de sessão `httpOnly`, `secure`, `sameSite`;
- OpenAPI para contrato documentado;
- geração de Excel no backend;
- template HTML renderizado para PDF;
- serviço de email transacional com adapter desacoplado;
- testes unitários e de integração com Vitest.

### Infraestrutura

- frontend e backend em serviços separados;
- MongoDB gerido, preferencialmente MongoDB Atlas;
- armazenamento privado de relatórios, se os documentos forem persistidos;
- HTTPS obrigatório;
- ambientes `development`, `staging` e `production`;
- logs estruturados, monitorização de erros e health check;
- CI executando lint, typecheck, testes, build e verificação de scripts de migração quando existirem.

### Princípios de arquitetura

- backend é fonte de verdade para cálculos e permissões;
- API nunca confia em totais enviados pelo browser;
- datas de attendance são `DATE`, não timestamps;
- timestamps técnicos são UTC e apresentados em `Europe/London`;
- relatórios fechados usam snapshots e versionamento;
- nenhuma informação sensível em logs;
- email, PDF e Excel ficam atrás de interfaces substituíveis.

## 7. Estrutura inicial dos repositórios

```text
frontend/
  src/
    app/
    assets/
    components/
    features/
      auth/
      dashboard/
      staff/
      attendance/
      reports/
      settings/
    lib/
    routes/
    styles/
    test/

backend/
  src/
    app/
    config/
    modules/
      auth/
      users/
      staff/
      attendance/
      reports/
      email/
      audit/
      settings/
    shared/
    jobs/
  scripts/
    migrations/
    seed-admin.ts
  test/
```

Cada pasta terá o seu próprio `package.json`, `.env.example`, README, pipeline e deploy. Um ficheiro de contrato OpenAPI gerado pelo backend será usado para manter os tipos do frontend sincronizados.

## 8. Modelo de dados

### `users`

- `id` UUID;
- `email` único e normalizado;
- `passwordHash`;
- `name`;
- `role` (`ADMIN`, `MANAGER`);
- `isActive`;
- `lastLoginAt`;
- timestamps.

### `staff_members`

- `id` UUID;
- `fullName`;
- `roleTitle`;
- `paymentType` (`PAYE`, `SELF_EMPLOYED`);
- `startDate`;
- `endDate` opcional;
- `adminNotes` opcional;
- `isActive`;
- timestamps.

### `attendance_statuses`

- `id` UUID;
- `code` único;
- `label`;
- `description`;
- pesos para cada total;
- `requiresComment`;
- `requiresLateMinutes`;
- `sortOrder`;
- `isActive`;
- `calculationVersion`;
- timestamps.

### `attendance_weeks`

- `id` UUID;
- `weekStart` domingo;
- `weekEnding` sábado, único por salão;
- `state`;
- `calculationVersion`;
- `closedAt`, `closedBy`;
- `reopenedAt`, `reopenedBy`, `reopenReason`;
- timestamps e versão de concorrência.

### `weekly_staff`

Vínculo/snapshot entre semana e colaborador:

- `id` UUID;
- `weekId`;
- `staffMemberId` opcional para preservar snapshot mesmo após mudanças;
- `staffNameSnapshot`;
- `roleSnapshot`;
- `paymentTypeSnapshot`;
- `isTemporaryAddition`;
- `weeklyComment`;
- ordem de exibição;
- timestamps.

### `attendance_entries`

- `id` UUID;
- `weeklyStaffId`;
- `attendanceDate`;
- `statusId`;
- `statusCodeSnapshot`;
- `statusLabelSnapshot`;
- pesos de cálculo em snapshot;
- `comment`;
- `lateMinutes` opcional;
- `updatedBy`;
- timestamps;
- restrição única `(weeklyStaffId, attendanceDate)`.

### `report_versions`

- `id` UUID;
- `weekId`;
- `versionNumber`;
- `status` (`GENERATING`, `READY`, `SUPERSEDED`, `FAILED`);
- snapshot JSON validado;
- caminhos/chaves do PDF e Excel;
- hashes dos ficheiros;
- `generatedBy`, `generatedAt`;
- timestamps.

### `email_deliveries`

- `id` UUID;
- `reportVersionId`;
- destinatários;
- assunto;
- provider message ID;
- `status` (`PENDING`, `SENT`, `FAILED`);
- erro técnico sanitizado;
- `sentBy`, `sentAt`;
- timestamps.

### `audit_events`

- `id` UUID;
- `actorUserId`;
- `action`;
- `entityType`, `entityId`;
- diff JSON sem segredos;
- IP/metadata mínima conforme política;
- `createdAt` imutável.

### `app_settings`

- nome e timezone do salão;
- destinatários de payroll;
- preferências de email;
- configurações não secretas.

Segredos e credenciais ficam exclusivamente no secret manager/variáveis protegidas, nunca em `app_settings`.

## 9. Contrato inicial da API

Prefixo: `/api/v1`

### Auth

- `POST /auth/login`
- `POST /auth/logout`
- `GET /auth/me`
- `POST /auth/forgot-password`
- `POST /auth/reset-password`

### Staff

- `GET /staff`
- `POST /staff`
- `GET /staff/:id`
- `PATCH /staff/:id`
- `POST /staff/:id/deactivate`
- `POST /staff/:id/reactivate`

### Weeks and attendance

- `GET /attendance-weeks?from=&to=&state=`
- `POST /attendance-weeks`
- `GET /attendance-weeks/:weekEnding`
- `POST /attendance-weeks/:id/staff`
- `DELETE /attendance-weeks/:id/staff/:weeklyStaffId` somente antes do fechamento e sem apagar histórico global;
- `PUT /attendance-weeks/:id/entries/:entryId`
- `PUT /attendance-weeks/:id/entries/bulk`
- `PATCH /attendance-weeks/:id/staff/:weeklyStaffId/comment`
- `POST /attendance-weeks/:id/validate`
- `POST /attendance-weeks/:id/ready-for-review`
- `POST /attendance-weeks/:id/close`
- `POST /attendance-weeks/:id/reopen`

### Reports and email

- `POST /attendance-weeks/:id/reports`
- `GET /reports`
- `GET /reports/:id`
- `GET /reports/:id/pdf`
- `GET /reports/:id/excel`
- `POST /reports/:id/send-email`
- `GET /reports/:id/deliveries`

### Settings and audit

- `GET /attendance-statuses`
- `PATCH /attendance-statuses/:id`
- `GET /settings`
- `PATCH /settings`
- `GET /audit-events` somente admin.

Respostas usarão códigos HTTP corretos, IDs de correlação e um formato consistente de erro com `code`, `message` e `fieldErrors`. A especificação OpenAPI será parte do Definition of Done.

## 10. Segurança, privacidade e operação

### Segurança da aplicação

- hashes de palavra-passe com Argon2id;
- proteção contra brute force no login;
- cookies seguros e proteção CSRF quando aplicável;
- CORS limitado ao frontend oficial;
- validação e normalização de toda entrada;
- autorização no backend em todas as rotas;
- queries parametrizadas via ORM;
- headers de segurança e Content Security Policy;
- limitação de tamanho de comentários e anexos gerados;
- dependências auditadas e atualizadas;
- segredos fora do Git;
- reset tokens de uso único e curta duração;
- sessões revogáveis quando utilizador for desativado.

### UK GDPR e minimização

- armazenar apenas informação necessária para attendance;
- definir base legal, período de retenção e responsável antes do go-live;
- disponibilizar exportação/correção quando necessária;
- não enviar links públicos para relatórios;
- downloads autenticados ou URLs assinadas de curta duração;
- contrato/DPA com fornecedores de hosting, email e monitorização;
- região UK ou Europa preferencialmente;
- política de privacidade interna e procedimento de incidente.

### Backups

- backup automático diário do MongoDB;
- retenção proposta: 30 backups diários + 12 mensais, a validar;
- point-in-time recovery se suportado pelo fornecedor;
- ficheiros de relatórios incluídos na estratégia;
- teste de restauração antes do lançamento e trimestralmente;
- backups cifrados e acesso restrito;
- objetivo inicial: RPO até 24h e RTO até 4h, a validar com o cliente.

### Observabilidade

- health endpoint sem dados sensíveis;
- logs JSON com correlation ID;
- alertas para erros 5xx, falha repetida de email, falha de job e indisponibilidade;
- rastreamento de erros com dados pessoais removidos;
- painel mínimo de uptime e latência.

## 11. Regras de validação importantes

- uma semana sempre começa domingo e termina sábado;
- não pode haver dois registos para a mesma pessoa/data na mesma semana;
- a data da entry precisa pertencer ao intervalo da semana;
- uma pessoa ativa no período não pode desaparecer do histórico ao ser desativada;
- o fechamento é bloqueado quando existirem células vazias ou validações obrigatórias;
- alteração concorrente deve retornar conflito, não sobrescrever silenciosamente;
- cálculo do frontend e backend deve produzir o mesmo resultado, mas o backend prevalece;
- somente relatórios de semana fechada podem ser enviados;
- reabertura não apaga relatório enviado, cria versão posterior;
- email bem-sucedido depende da confirmação do provider;
- datas são exibidas no padrão britânico `DD/MM/YYYY`;
- nomes e comentários devem suportar acentos, apóstrofos e hífens.

## 12. Estratégia de testes

### Unitários

- todos os pesos de status;
- half-day = 0.5;
- intervalo domingo–sábado, incluindo virada de mês/ano e horário de verão;
- validações de fechamento;
- permissões;
- versionamento de relatórios;
- normalização de email e datas.

### Integração do backend

- login/sessão/reset;
- CRUD e desativação de staff;
- criação idempotente da semana;
- gravação individual e em lote;
- conflito de edição;
- fechamento/reabertura;
- geração PDF/Excel;
- sucesso e falha de email;
- auditoria.

### Componentes do frontend

- seleção de status;
- estados de autosave;
- filtros;
- cálculo visual;
- erros e acessibilidade dos formulários;
- visualização desktop e mobile.

### End-to-end

1. login → criar staff → preencher semana → fechar → gerar → enviar;
2. corrigir semana anterior → informar motivo → gerar v2 → reenviar;
3. desativar staff → confirmar presença no histórico;
4. falha de rede durante autosave → recuperar sem perda silenciosa;
5. uso integral por teclado e viewport mobile;
6. download e inspeção básica dos ficheiros gerados.

### Qualidade antes do deploy

- lint, format e typecheck sem erros;
- testes críticos verdes;
- build reproduzível;
- migração de dados testada em cópia/staging quando aplicável;
- verificação de acessibilidade automatizada e manual;
- smoke test após deploy;
- revisão de segurança e segredos.

## 13. Fases de implementação

### Fase 0 — decisões e preparação

- validar perguntas em aberto;
- confirmar hosting, domínio e fornecedor de email;
- confirmar licença/fonte e ficheiro do wordmark;
- definir utilizadores e email do contabilista;
- validar lista inicial de staff e códigos;
- aprovar wireframes.

**Saída:** decisões registadas, wireframes e backlog aprovados.

### Fase 1 — fundação técnica

- scaffold separado de frontend e backend;
- qualidade, testes, `.env.example` e documentação;
- MongoDB, schemas, índices e seed;
- design tokens Method;
- autenticação, autorização e layout principal;
- CI e ambientes iniciais.

**Saída:** login seguro e aplicações implantáveis.

### Fase 2 — staff e códigos

- gestão de staff;
- desativação/histórico;
- attendance statuses e seed oficial;
- importação inicial da equipa;
- auditoria das ações.

**Saída:** equipa real pronta para lançar semanas.

### Fase 3 — weekly attendance

- criação/navegação de semanas;
- grade desktop/tablet;
- cartões mobile;
- autosave, comentários e late minutes;
- filtros, ações rápidas e totais;
- validação/review/close/reopen.

**Saída:** fluxo principal completo e testado.

### Fase 4 — reports e email

- snapshot/versionamento;
- PDF e Excel;
- preview e downloads;
- configuração e envio de email;
- histórico de deliveries;
- arquivo de relatórios.

**Saída:** ciclo semanal completo até ao contabilista.

### Fase 5 — hardening e lançamento

- testes end-to-end e acessibilidade;
- revisão de segurança;
- backups e restore test;
- monitorização e alertas;
- migração/importação final;
- staging/UAT com o gestor;
- correções de aceite;
- produção, formação remota e runbook.

**Saída:** produção estável e entrega formal.

O plano operacional desta entrega foi detalhado em `PHASE_07_AWS_EC2_DEPLOYMENT.md`, com AWS EC2 na conta do cliente, CloudFront sem domínio próprio no lançamento, EBS, MongoDB local protegido, backups S3, IAM, monitorização, custos, rollback e runbook.

### Fase 6 — suporte

- 30 dias de correção de bugs após aceite/go-live;
- triagem por severidade;
- correções de defeitos dentro do escopo;
- melhorias ou novos requisitos tratados separadamente.

### Mapeamento das fases executadas

Durante a implementação, as entregas foram documentadas de forma mais granular:

| Documento | Entrega | Estado |
|---|---|---|
| `PHASE_02_STAFF_MANAGEMENT.md` | Staff management | Concluída |
| `PHASE_03_WEEKLY_ATTENDANCE.md` | Weekly attendance | Concluída |
| `PHASE_04_REVIEW_AND_CLOSE.md` | Review, close, versions e reopen | Concluída |
| `PHASE_05_PAYROLL_REPORTS.md` | PDF, Excel e arquivo | Concluída |
| `PHASE_06_EMAIL_DELIVERY.md` | Envio manual e histórico | Concluída |
| `PHASE_07_AWS_EC2_DEPLOYMENT.md` | Produção AWS EC2 | Planeada |

## 14. Estimativa inicial

Estimativa para uma pessoa a desenvolver, depois de decisões e conteúdo disponíveis:

| Fase | Estimativa |
|---|---:|
| Descoberta final + wireframes | 2–3 dias úteis |
| Fundação + autenticação | 3–5 dias úteis |
| Staff + códigos | 2–3 dias úteis |
| Attendance completo | 5–7 dias úteis |
| Reports + email + arquivo | 4–6 dias úteis |
| QA, UAT, deploy e formação | 3–5 dias úteis |
| **Total indicativo** | **19–29 dias úteis** |

A estimativa será refinada depois de confirmar hosting, serviço de email, nível de permissões, formato final do relatório e conteúdo real para importação. O prazo não inclui espera por aprovações do cliente.

## 15. Critérios de aceite do MVP

O MVP estará aceite quando:

- administrador autorizado consegue entrar e utilizador inválido não consegue;
- staff pode ser criado, editado, desativado e consultado historicamente;
- cada semana mostra exatamente domingo a sábado;
- todos os status aprovados podem ser registados;
- 0.5 day holiday e 0.5 sick produzem totais corretos;
- worked, sick, holiday, training, unpaid, late e AWOL batem com casos de teste aprovados;
- dados permanecem após refresh, logout e novo login;
- semana incompleta não fecha;
- semana fechada não é alterada sem reabertura e motivo;
- relatório mostra cada colaborador, totais, categorias e comentários acordados;
- PDF e Excel abrem corretamente e representam a mesma versão;
- envio chega ao endereço de teste com anexos e fica registado;
- versões anteriores continuam acessíveis depois de uma correção;
- histórico de staff nunca é perdido por desativação;
- aplicação funciona nos browsers atuais de desktop, tablet e mobile;
- fluxos críticos são utilizáveis por teclado e atendem WCAG AA nas áreas principais;
- backup e restauração foram demonstrados;
- documentação de operação e formação foram entregues.

## 16. Fora do escopo

- cálculo de salários ou hourly rate;
- PAYE/tax, National Insurance, pension ou SSP calculation;
- payslips;
- pagamentos ou integração bancária;
- dados completos de RH/new starter;
- holiday entitlement/balance;
- clock-in por biometria, geolocalização ou QR code;
- employee self-service;
- rota/shift scheduling;
- integração automática com software contabilístico;
- múltiplos salões no MVP, salvo confirmação contrária;
- modo offline garantido;
- app nativo para App Store/Google Play.

Esses itens podem ser evoluções futuras, mas não devem entrar silenciosamente no MVP.

## 17. Melhorias que criam efeito “impressionante” sem inflar o projeto

- progresso da semana em tempo real;
- filtro “Only missing” para terminar o preenchimento rapidamente;
- autosave confiável com “Saved just now”;
- review inteligente antes de fechar;
- ações por teclado e copiar status;
- mobile em cartões, desenhado especificamente para toque;
- relatório com acabamento visual da Method;
- preview exato antes de enviar;
- histórico de versões e envio transparente;
- dashboard calmo, mostrando apenas o que exige ação.

Essas melhorias reforçam confiança e reduzem erros sem transformar attendance num sistema de RH complexo.

## 18. Dados iniciais e migração

- a planilha atual será tratada como referência, não como banco permanente;
- a lista de staff será revisada pelo cliente antes da importação;
- nomes, funções, tipos de pagamento e datas serão normalizados;
- staff que já saiu entra como inativo se histórico precisar ser importado;
- códigos serão carregados por seed com as regras aprovadas;
- se semanas antigas precisarem ser importadas, isso será uma etapa separada com validação de totais;
- dados bancários ou de RH não serão importados;
- haverá relatório de importação com linhas aceites, corrigidas e rejeitadas.

## 19. Documentação de entrega

- README do frontend;
- README do backend;
- `.env.example` sem segredos;
- OpenAPI da API;
- diagrama simplificado do banco;
- guia de deploy e rollback;
- runbook de backup/restore e incidentes;
- guia curto do gestor com capturas;
- roteiro da sessão remota de formação;
- registo de decisões arquiteturais relevantes;
- lista de fornecedores/serviços e custos recorrentes.

## 20. Perguntas a confirmar antes do desenvolvimento

### Bloqueiam decisões de produto

1. O sistema será apenas para um salão ou deve nascer com suporte a várias unidades?
2. Quantos utilizadores terão login e precisam realmente de papéis diferentes?
3. `College`, `Training`, `Late` e `Another salon` contam sempre como 1 worked day, conforme a planilha atual?
4. Um meio-dia de holiday/sick sempre representa 0.5 worked day, mesmo sem outro status no mesmo dia?
5. O relatório deve separar PAYE e self-employed em páginas/folhas distintas ou apenas agrupar na mesma tabela?
6. Quais comentários são obrigatórios e quais devem aparecer no relatório do contabilista?
7. É necessário importar semanas históricas ou somente a lista atual da equipa?

### Infraestrutura e operação

8. Já existe domínio/hosting/cloud preferido?
9. O email será enviado por conta Method, Microsoft 365, Google Workspace ou fornecedor transacional?
10. Qual é o email do contabilista e existe CC padrão?
11. Qual período de retenção o contabilista/negócio exige para attendance e relatórios?
12. Quem aprova a reabertura de uma semana fechada?
13. A licença Neue Haas Grotesk cobre uso web? Há ficheiros do primary wordmark além dos monogramas?

## 21. Decisões recomendadas para iniciar

- um salão no MVP, com arquitetura preparada para adicionar `salonId` se houver plano real de expansão;
- dois papéis (`ADMIN` e `MANAGER`), mesmo que inicialmente uma pessoa use ambos;
- MongoDB Atlas gerido na região UK/EU;
- relatório agrupado por PAYE e self-employed, no mesmo documento e em secções claras;
- PDF + Excel sempre gerados da mesma snapshot;
- email via adapter transacional autenticado no domínio Method;
- snapshots e audit log desde a primeira versão;
- sem dados bancários, NI number, morada ou data de nascimento;
- sem importação histórica até o cliente confirmar necessidade e qualidade dos dados.

## 22. Definition of Done por funcionalidade

Uma funcionalidade só é considerada concluída quando:

- comportamento e permissões estão implementados no backend;
- experiência desktop e mobile estão implementadas no frontend;
- loading, vazio, erro, sucesso e conflito foram tratados;
- validações existem no cliente e no servidor;
- eventos relevantes geram auditoria;
- testes proporcionais ao risco foram adicionados;
- acessibilidade básica foi verificada;
- OpenAPI/tipos e documentação foram atualizados;
- não há segredos, dados pessoais ou logs indevidos;
- build e pipeline passam;
- foi demonstrada no ambiente de staging.

---

Este documento é a base de produto e engenharia. As respostas da secção 20 devem gerar uma versão 1.1 antes do scaffold, evitando decisões escondidas no código e mantendo o MVP simples, sólido e visualmente alinhado à Method.
