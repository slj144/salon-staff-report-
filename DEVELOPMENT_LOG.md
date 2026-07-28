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

## 2026-07-21 — Manual Email Delivery

### Decisão funcional

- nenhum envio automático, agendado ou iniciado ao abrir a prévia;
- envio exige ação explícita do utilizador e confirmação final;
- modo local cria `.eml` privado e não contacta destinatários reais.

### Backend

- settings singleton para salão, contabilista, CCs e templates;
- credenciais SMTP restritas a variáveis de ambiente;
- adapters separados para preview local e SMTP;
- preview protegido com PDF e Excel do relatório correto;
- envio manual com `clientRequestId` idempotente;
- collection `emaildeliveries` com snapshots, status e auditoria;
- histórico de sucesso/falha sem exposição de secrets;
- semana atualizada para `SENT` apenas após aceitação do provider;
- semanas `SENT` podem ser reabertas por admin com motivo auditado.

### Frontend

- Settings ativa, editável por admin e somente leitura para manager;
- defaults de destinatário, CC, assunto e mensagem;
- painel lateral responsivo a partir do arquivo de Reports;
- preview dos dois anexos com nome e tamanho;
- fluxo `Review & confirm` seguido de `Confirm send`;
- aviso inequívoco quando o provider é apenas local;
- feedback de sucesso/falha e histórico de tentativas;
- estados `SENT` refletidos na grade e no Review.

### Verificação

- `.eml` real de teste produzido com PDF e Excel anexados;
- backend: build e 25 testes aprovados;
- frontend: build e 9 testes aprovados;
- npm audit: zero vulnerabilidades no backend e frontend;
- npm audit: zero vulnerabilidades;
- nenhum email externo, relatório real ou fechamento real disparado pelos testes.

### Próximo módulo recomendado

Preparação operacional para produção: recuperação de acesso, permissões finais, backups, deployment cloud, monitorização e material de treino.

## 2026-07-21 — Planeamento da Fase 07: AWS EC2 Deployment

### Decisões confirmadas

- infraestrutura ficará na conta AWS e no cartão do próprio cliente;
- responsável técnico recebe acesso individual, nunca credenciais root partilhadas;
- região pretendida `eu-west-2` (London);
- EC2 continua como plataforma de execução por familiaridade operacional;
- endereço inicial será HTTPS padrão do CloudFront, sem compra de domínio;
- frontend e backend usarão a mesma origem;
- MongoDB permanece na EC2 sem porta pública;
- EBS criptografado mantém dados e reports;
- backups lógicos e ficheiros serão copiados para S3 privado;
- envio ao contabilista continua manual;
- budgets e alertas serão criados antes do go-live;
- nenhum custo será prometido como permanentemente gratuito.

### Documento criado

- `PHASE_07_AWS_EC2_DEPLOYMENT.md`;
- arquitetura CloudFront, Nginx, Node, MongoDB, EBS e S3;
- regras IAM, MFA e propriedade da conta;
- configuração de produção e organização do servidor;
- backup, retenção e restore drill;
- deployment reproduzível, smoke tests e rollback;
- logs, monitorização, custos e security hardening;
- domínio futuro, atalhos, runbook e handover;
- critérios de aceite e pontos pendentes de confirmação.

### Estado

Somente documentação foi alterada. Nenhum recurso AWS foi criado e nenhuma configuração de produção foi aplicada.

### Próximo passo

Confirmar os 12 pontos de entrada da Fase 07 com o cliente e, depois, preparar localmente scripts/configurações de production, Nginx, PM2, backup e rollback antes de acessar a AWS.

## 2026-07-21 — Fase 07: preparação operacional local

### Código de produção

- frontend production usa sempre `/api/v1`, sem risco de incorporar localhost;
- backend recusa `FRONTEND_URL` sem HTTPS em production;
- backend production permanece em loopback atrás do Nginx;
- confiança de proxy limitada a `127.0.0.1`/`::1`;
- readiness novo confirma conexão MongoDB antes de aprovar release.

### Pacote `ops`

- Nginx same-origin, security headers, cache por comportamento e origin secret;
- PM2 com configuração versionada;
- env da aplicação separado do env root-only de backup;
- build de release somente a partir de commit limpo;
- SHA-256 produzido e obrigatório no deploy;
- deploy por releases/symlink com rollback automático;
- rollback manual limitado a código;
- backup MongoDB/reports para S3 com checksum;
- restore drill isolado e guardado contra base de produção;
- backup systemd diário;
- validação de host/env e checklist CloudFront;
- runbook operacional em `ops/README.md`.

### Verificação

- backend: build e 26 testes aprovados;
- frontend: build e 9 testes aprovados;
- bundle production não contém API localhost;
- readiness passou contra o MongoDB local real;
- regras de env production passaram;
- scripts Bash e configuração PM2 validados;
- guardas não destrutivas de release/deploy/restore aprovadas;
- Nginx/systemd serão validados no Ubuntu da EC2, onde esses serviços existirão.

### Estado externo

Nenhuma conta ou recurso AWS foi criado, nenhum backup foi enviado e nenhum SMTP real foi acionado.

### Próximo passo

Recolher as decisões/credenciais do cliente e provisionar a base AWS sem dados reais: IAM, budget, EC2, EBS, S3, Security Group e CloudFront.

## 2026-07-27 — Início do provisionamento AWS

### Estado

- cliente disponibilizou um utilizador AWS;
- nenhum secret foi solicitado ou registado;
- nenhum recurso com cobrança foi criado;
- checklist vivo criado em `AWS_EC2_PROVISIONING_CHECKLIST.md`;
- primeira etapa limitada a IAM/MFA, plano da conta, créditos, região e budget.

### Próximo gate

Somente lançar EC2 depois de confirmar acesso não-root, MFA, permissões, `eu-west-2`, plano Free/Paid, créditos e limite mensal aprovado.

### Revisão do primeiro ecrã EC2

- assistente de lançamento confirmado;
- região incorreta identificada como Stockholm (`eu-north-1`);
- AMI inválida identificada antes de criar recursos;
- utilizador orientado a não executar a instância;
- próximo ajuste será London (`eu-west-2`), Ubuntu oficial, `t3.small` e key pair própria.

## 27/07/2026 — Primeiro servidor de produção provisionado

- instância EC2 criada na região London (`eu-west-2`);
- Ubuntu Server 24.04 LTS e tipo `t3.small`;
- disco raiz `gp3` de 30 GiB com criptografia;
- acesso administrativo validado por SSH e AWS Systems Manager Session Manager;
- Node.js 24.18.0, npm 11.16.0, PM2 7.0.3 e Nginx instalados;
- MongoDB 8.0.28 instalado com autenticação e escuta somente em `localhost`;
- kernel fixado em `6.17.0-1017-aws` por compatibilidade com o MongoDB;
- swap de 2 GiB configurada;
- primeiro release da aplicação implantado em `/var/www/method-attendance`;
- API mantida pelo PM2 e configurada para iniciar automaticamente;
- frontend e API publicados internamente pelo Nginx;
- acesso direto ao origin protegido por cabeçalho secreto;
- dados reais, usuário administrativo definitivo e envio real de e-mail ainda não configurados;
- próximos passos: Elastic IP, CloudFront com HTTPS, URL final, credenciais administrativas, SMTP, backup externo e alertas de custo.
