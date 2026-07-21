# Method Staff Attendance — Development Log

Este ficheiro regista decisões e entregas por módulo. O plano completo permanece em `PROJECT_PLAN.md`.

## 2026-07-21 — Fundação e login seguro

### Decisões confirmadas

- frontend: React, Vite e TypeScript;
- backend: Node.js, Fastify e TypeScript;
- banco de dados: MongoDB com Mongoose;
- frontend e backend permanecem em pastas/projetos separados;
- interface em inglês britânico;
- identidade Method baseada no guia de marca e monograma oficial;
- sistema simples, mantendo os fluxos essenciais do HOB com UX melhorada.

### Implementado

- nomes das pastas normalizados de `frontend ` e `backend ` para `frontend` e `backend`;
- estrutura inicial dos dois projetos;
- página de login responsiva;
- Method White `#FFFCFA`, Method Black `#141414`, tipografia e monograma oficial;
- validação acessível de email e password;
- mostrar/ocultar password;
- mensagens para credenciais inválidas, rate limit e falha de ligação;
- restauração automática de sessão ao reabrir o browser;
- ecrã autenticado mínimo para comprovar o fluxo completo;
- logout;
- API `POST /api/v1/auth/login`;
- API `GET /api/v1/auth/me`;
- API `POST /api/v1/auth/logout`;
- API `GET /api/v1/health`;
- password com hash Argon2id;
- sessão opaca aleatória, com apenas o hash SHA-256 persistido no MongoDB;
- cookie `httpOnly`, `sameSite=strict` e `secure` configurável/obrigatório em produção;
- rate limit de cinco tentativas por minuto no login;
- CORS limitado ao frontend configurado;
- headers de segurança, limite pequeno de body e erros sem detalhes internos;
- expiração automática das sessões no MongoDB;
- script seguro para criar o primeiro administrador;
- testes iniciais de validação no frontend e backend;
- `.env.example` e README separados.

### Verificação executada

- instalação dos dois projetos sem vulnerabilidades reportadas pelo `npm audit`;
- build de produção do backend aprovado;
- build de produção do frontend aprovado;
- dois testes do backend aprovados;
- dois testes do frontend aprovados;
- ligação ao MongoDB local confirmada;
- administrador local criado;
- health check, login, recuperação da sessão e logout testados com sucesso;
- guia `LOCAL_SETUP.md` criado.

### Como validar localmente

1. Iniciar uma instância MongoDB local ou fornecer uma URI do MongoDB Atlas.
2. Em `backend`, copiar `.env.example` para `.env` e configurar valores reais.
3. Executar `npm install`, `npm run seed:admin` e `npm run dev`.
4. Em `frontend`, executar `npm install` e `npm run dev`.
5. Aceder a `http://127.0.0.1:5173` e autenticar com a conta criada.

### Ainda não incluído neste módulo

- recuperação de password por email;
- gestão de utilizadores;
- dashboard definitivo;
- attendance semanal;
- relatórios.

Esses itens serão adicionados como módulos separados, preservando o login como base estável.

### Próximo módulo recomendado

Criar o shell autenticado e a gestão de staff, pois a lista de colaboradores será a base para gerar cada semana de attendance.

## 2026-07-21 — Área autenticada e gestão de staff

### Documentação

- fase especificada em `PHASE_02_STAFF_MANAGEMENT.md`;
- regras funcionais, modelo MongoDB, endpoints, UX e critérios de aceite registados antes da entrega;
- fase marcada como concluída após builds, testes e verificação com MongoDB local.

### Backend

- collection `staffmembers` com schemas estritos e índices;
- datas operacionais preservadas como `YYYY-MM-DD`;
- endpoints protegidos para listar, consultar, criar, editar, desativar e reativar;
- pesquisa segura por nome/função;
- filtros de estado e payment type;
- validação de intervalos de datas;
- desativação sem exclusão permanente;
- collection `auditevents` e registo das quatro mutações de staff;
- respostas sem campos internos como `createdBy` e `updatedBy`.

### Frontend

- shell autenticado com sidebar desktop e menu mobile;
- dashboard inicial Method;
- rota `/staff`;
- pesquisa com debounce;
- filtros combináveis;
- tabela desktop e cartões mobile;
- estados de loading, erro, vazio e sucesso;
- painel lateral para criação e edição;
- confirmação explícita para desativar/reativar;
- validação equivalente no browser;
- retorno automático ao login se a sessão expirar;
- React Query para cache e sincronização da lista.

### Verificação

- backend: build aprovado e 6 testes aprovados;
- frontend: build aprovado e 5 testes aprovados;
- rota de staff respondeu com sessão real ligada ao MongoDB local;
- nenhum staff fictício foi persistido durante a verificação.

### Próximo módulo recomendado

Criar attendance codes versionados e o modelo da semana domingo–sábado antes de construir a grade visual.

## 2026-07-21 — Weekly Attendance

### Documentação

- fase definida em `PHASE_03_WEEKLY_ATTENDANCE.md`;
- códigos, pesos, modelo MongoDB, endpoints, regras, UX e critérios de aceite documentados;
- limite entre edição da grade e futuro fechamento mantido explícito.

### Backend

- 14 attendance codes oficiais com seed idempotente;
- pesos de cálculo mantidos no backend;
- helpers de calendário com validação de datas reais;
- semanas canónicas domingo–sábado;
- criação idempotente com índice único por `weekEnding`;
- snapshots de staff, função e payment type;
- sete daily entries por pessoa;
- sincronização somente de novos funcionários enquanto a semana estiver `DRAFT`;
- totais worked, sick, holiday, training, unpaid, late e AWOL;
- progresso de preenchimento;
- atualização atómica de cada célula para suportar autosaves concorrentes;
- comentários semanais;
- audit events de criação, sincronização, alteração de entrada e comentário.

### Frontend

- item Weekly Attendance ativado na navegação;
- página `/attendance`;
- semana atual calculada e normalizada para sábado;
- navegação anterior/próxima e seletor de data;
- barra de progresso e feedback de autosave;
- filtros All, Missing, PAYE e Self-employed;
- pesquisa de staff;
- tabela desktop com coluna de staff fixa;
- cartões mobile abaixo de 760px;
- seletor com code e label;
- totais por colaborador;
- comentário semanal;
- legenda expansível dos 14 códigos;
- orientação para Staff quando a semana estiver vazia.

### Verificação

- backend: build e 12 testes aprovados;
- frontend: build e 7 testes aprovados;
- codes e semana atual validados com autenticação e MongoDB local reais;
- nenhum attendance status fictício persistido durante o teste.

### Próximo módulo recomendado

Review & Close da semana, antes de iniciar PDF, Excel e envio por email.

## 2026-07-21 — Review & Close

### Documentação

- regras e critérios definidos em `PHASE_04_REVIEW_AND_CLOSE.md`;
- estados, validações, versionamento e política de reabertura documentados;
- relatórios explicitamente adiados até existir snapshot imutável.

### Backend

- validação de completude dos sete dias;
- verificação de estrutura e códigos desconhecidos;
- comentário obrigatório para AWOL;
- minutos ou comentário para Late;
- endpoints validate, ready, return-to-draft, close, reopen e versions;
- transições de estado protegidas por queries atómicas;
- `closureVersion` incremental;
- collection imutável `attendanceweekversions`;
- snapshot inclui semana, totais, códigos/pesos, validação e responsável;
- rollback de fechamento se a versão não puder ser persistida;
- motivo obrigatório e auditado na reabertura.

### Frontend

- botão Review week na grade;
- rota `/attendance/:weekEnding/review`;
- métricas de completude, staff, worked days e exceptions;
- lista de status ausentes com retorno à grade;
- formulário de minutes/comment para Late e AWOL;
- resumo semanal por colaborador;
- Mark ready for review;
- Return to editing;
- confirmação antes de Close week;
- banner de semana fechada;
- reabertura com motivo;
- histórico de versões;
- query string preserva a semana escolhida ao voltar à grade;
- grade bloqueada visual e funcionalmente fora de draft.

### Verificação

- validação real da semana local aprovada sem mutação;
- nenhum fechamento foi acionado pelos testes;
- backend: build e 18 testes aprovados;
- frontend: build e 7 testes aprovados.

### Próximo módulo recomendado

Gerar Payroll Report em PDF e Excel exclusivamente de uma `attendanceweekversion` fechada.

## 2026-07-21 — Payroll Reports

### Documentação

- fase definida em `PHASE_05_PAYROLL_REPORTS.md`;
- conteúdo de PDF/Excel, persistência, segurança e critérios de aceite documentados;
- origem imutável do relatório explicitada.

### Backend

- collection `payrollreports` com report único por week version;
- geração PDF A4 landscape com identidade Method;
- tabelas PAYE e self-employed;
- breakdown de totais, nomes por categoria e comentários;
- Excel com Summary, Daily Attendance e Codes;
- SHA-256 e tamanho dos ficheiros;
- storage local privado configurável por `REPORT_STORAGE_PATH`;
- geração idempotente e retry após falha;
- downloads PDF inline/attachment e Excel attachment;
- endpoints protegidos sem exposição de caminhos;
- auditoria `PAYROLL_REPORT_GENERATED`;
- override seguro de uuid para eliminar advisory transitório.

### Frontend

- item Reports na navegação;
- rota `/reports`;
- CTA da semana fechada para geração;
- arquivo ordenado por semana/version;
- View PDF, Download PDF e Download Excel;
- tamanhos, responsável e horário visíveis;
- estados generating, ready, failed, loading, erro e vazio;
- layout em tabela desktop e cartões mobile.

### Verificação

- PDF válido gerado em teste;
- XLSX válido reaberto e três folhas confirmadas;
- backend: build e 20 testes aprovados;
- frontend: build e 7 testes aprovados;
- npm audit: zero vulnerabilidades;
- nenhuma geração real disparada sem fechamento/ação do utilizador.

### Próximo módulo recomendado

Entrega por email com destinatário configurável e histórico de tentativas.
