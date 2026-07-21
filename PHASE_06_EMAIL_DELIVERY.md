# Fase 06 — Manual Email Delivery

**Status:** concluída em 21/07/2026  
**Dependência:** Payroll Report em estado `READY`  
**Objetivo:** permitir que um utilizador autorizado confira e envie manualmente PDF e Excel ao contabilista.

## Decisão confirmada

O sistema **não envia automaticamente** por data ou horário. Todo envio exige:

1. semana fechada;
2. relatório pronto;
3. utilizador autenticado;
4. preview dos dados;
5. clique explícito em `Send to accountant`;
6. confirmação final.

Lembretes podem ser adicionados futuramente, mas não enviam nada sozinhos.

## Entrega desta fase

- configuração do email do contabilista;
- CCs padrão opcionais;
- templates de assunto e mensagem;
- página Settings protegida;
- preview antes do envio;
- edição de To, CC, subject e message;
- PDF e Excel anexados pelo backend;
- proteção contra duplo envio da mesma ação;
- provider local `.eml` para desenvolvimento;
- adapter SMTP para produção;
- histórico de tentativas;
- estados `PENDING`, `SENT` e `FAILED`;
- retry manual;
- auditoria;
- semana muda para `SENT` somente após aceitação pelo provider.

## Configurações não secretas

Collection singleton `appsettings`:

- `salonName`;
- `accountantEmail`;
- `defaultCcEmails`;
- `emailSubjectTemplate`;
- `emailBodyTemplate`;
- responsável e timestamps.

Passwords SMTP nunca entram no MongoDB. Ficam apenas em variáveis protegidas.

## Variáveis do provider

- `EMAIL_PROVIDER=log|smtp`;
- `EMAIL_FROM`;
- `EMAIL_STORAGE_PATH` para `.eml` local;
- `SMTP_HOST`;
- `SMTP_PORT`;
- `SMTP_SECURE`;
- `SMTP_USER`;
- `SMTP_PASSWORD`.

Em desenvolvimento, `EMAIL_PROVIDER=log` é obrigatório por padrão e não envia emails reais.

## Collection `emaildeliveries`

- `reportId`;
- `clientRequestId` único;
- `to` e `cc`;
- subject e body em snapshot;
- nomes, hashes e tamanhos dos anexos;
- provider utilizado;
- provider message ID;
- status;
- erro sanitizado;
- `sentBy`, `sentByName`, `sentAt`;
- timestamps.

## Endpoints

- `GET /api/v1/settings`;
- `PATCH /api/v1/settings` somente admin;
- `GET /api/v1/reports/:reportId/email-preview`;
- `POST /api/v1/reports/:reportId/send-email`;
- `GET /api/v1/reports/:reportId/deliveries`.

## Idempotência

O frontend cria `clientRequestId` para cada confirmação. Se houver duplo clique, timeout ou retry da mesma requisição, o backend devolve a delivery existente em vez de enviar novamente.

Um reenvio intencional cria um novo `clientRequestId` e uma nova linha no histórico.

## Segurança

- endpoint exige sessão;
- settings write exige `ADMIN`;
- destinatários validados no backend;
- máximo de cinco CCs;
- assunto e mensagem limitados;
- anexos lidos exclusivamente do report autenticado;
- remetente vem da configuração protegida, nunca do browser;
- headers não aceitam quebras de linha;
- erros do provider são sanitizados;
- passwords nunca aparecem na API, logs ou MongoDB;
- `.eml` local fica em storage privado ignorado pelo Git.

## UX

- Settings ativa no menu;
- bloco “Payroll email”;
- indicação `Local preview` ou `SMTP`;
- drawer/modal de envio a partir do report;
- nomes e tamanhos dos anexos;
- campos editáveis com defaults;
- confirmação final;
- feedback de envio;
- histórico com destinatário, responsável, horário e status;
- retry manual quando falhar.

## Critérios de aceite

- relatório não pronto não pode ser enviado;
- settings inválidas são rejeitadas;
- manager lê settings, mas apenas admin altera;
- preview não envia email;
- nenhum envio ocorre antes da confirmação;
- To, CC, subject e body podem ser revistos;
- PDF e Excel corretos são anexados;
- `.eml` local pode ser aberto e contém dois anexos;
- dois requests com o mesmo `clientRequestId` enviam uma vez;
- sucesso cria status `SENT` e atualiza a semana;
- falha cria status `FAILED` sem alterar a semana;
- retry intencional é possível;
- histórico não expõe credenciais;
- builds, testes e auditoria passam.

## Verificação realizada

- backend compilado sem erros;
- 25 testes de backend aprovados;
- frontend compilado para produção sem erros;
- 9 testes de frontend aprovados;
- `.eml` de teste criado com os dois anexos e conteúdo validado;
- `npm audit` do backend com zero vulnerabilidades;
- nenhum email externo foi enviado durante o desenvolvimento;
- nenhuma semana ou relatório real do utilizador foi alterado pelos testes.

## Como testar localmente

1. entrar em `Settings` e guardar o email do contabilista;
2. fechar uma semana em `Review`;
3. gerar o relatório em `Reports`;
4. clicar em `Email` no relatório pronto;
5. conferir destinatário, assunto, mensagem, PDF e Excel;
6. clicar em `Review & confirm`;
7. clicar em `Confirm send`.

Com `EMAIL_PROVIDER=log`, a confirmação não contacta ninguém. O ficheiro de teste fica em `backend/storage/emails` e a tentativa aparece no histórico do relatório.

## Próxima fase recomendada

Fase 07 documentada em `PHASE_07_AWS_EC2_DEPLOYMENT.md`: conta AWS do cliente, EC2, CloudFront HTTPS sem domínio inicial, IAM, MongoDB/EBS, backups S3, deployment, rollback, observabilidade e entrega/treino.
