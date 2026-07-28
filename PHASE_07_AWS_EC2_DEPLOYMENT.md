# Fase 07 — AWS EC2 Deployment & Production Readiness

> **Continuidade:** para retomar o deploy em outra conversa, use primeiro `NEXT_STEPS_PRODUCTION_HANDOFF.md`.

**Status:** em execução — publicação HTTPS, proteção da origem e administrador concluídos; SMTP, custos e UAT pendentes
**Data da decisão:** 21/07/2026
**Região pretendida:** AWS Europe (London), `eu-west-2`
**Ambiente:** produção
**Dependências:** fases 01–06 concluídas; dados reais e credenciais do fornecedor de email ainda não recebidos
**Objetivo:** publicar o sistema com segurança na conta AWS do cliente, sem exigir domínio próprio no lançamento e mantendo um caminho simples para adicioná-lo futuramente.

> **Decisão posterior — 28/07/2026:** backup S3, timer e restore drill foram
> adiados para uma fase futura do cliente. As secções de backup deste documento
> permanecem como desenho/runbook futuro, mas não bloqueiam o lançamento atual.
> Até serem implementadas, o cliente deve ser informado do risco de perda de
> dados e o sistema não deve ser apresentado como possuindo recuperação externa.

## 1. Decisões confirmadas

- a infraestrutura será criada na conta AWS do próprio cliente;
- o cliente será proprietário da conta, cartão, dados, backups e faturação;
- o deploy utilizará EC2, tecnologia já conhecida pelo responsável técnico;
- não será comprado domínio nesta fase;
- o acesso público não será entregue por `http://IP`;
- o endereço inicial será o domínio HTTPS padrão do CloudFront;
- frontend e API utilizarão a mesma origem pública;
- MongoDB e ficheiros de produção permanecerão em recursos da conta do cliente;
- o envio ao contabilista continuará exclusivamente manual;
- custos não serão prometidos como zero, mesmo que o uso fique dentro de créditos ou Free Tier;
- domínio próprio poderá ser adicionado posteriormente sem reconstruir a aplicação.

Exemplo do endereço inicial:

```text
https://dxxxxxxxxxxxxx.cloudfront.net
```

## 2. Princípios de propriedade e acesso

### Responsabilidade do cliente

O cliente deve:

1. criar a conta AWS com um email controlado por ele;
2. adicionar o próprio cartão e dados de faturação;
3. guardar os dados de recuperação da conta;
4. ativar MFA no utilizador root;
5. manter acesso aos alertas de custos e segurança;
6. aprovar os custos estimados antes da criação dos recursos.

### Acesso do responsável técnico

O cliente **não deve partilhar** password, MFA ou access keys do utilizador root.

Será criado um acesso individual para deployment com:

- nome e email identificáveis;
- MFA obrigatório;
- credenciais separadas das do cliente;
- permissões administrativas temporárias somente durante o bootstrap, quando necessário;
- redução posterior para uma role limitada aos recursos deste projeto;
- possibilidade de revogação imediata pelo cliente;
- nenhuma access key gravada no repositório, `.env`, servidor ou documentação.

Quando possível, será usado IAM Identity Center ou role com credenciais temporárias. Se a conta simples exigir IAM User, este terá MFA e será tratado como exceção operacional, nunca como root.

Referências AWS:

- [Root user best practices](https://docs.aws.amazon.com/IAM/latest/UserGuide/root-user-best-practices.html)
- [Security best practices in IAM](https://docs.aws.amazon.com/IAM/latest/UserGuide/best-practices.html)

## 3. Arquitetura proposta

```text
Computer / tablet / mobile
              |
              | HTTPS
              v
Amazon CloudFront
default cloudfront.net address
              |
              | origin restricted to CloudFront
              v
EC2 — eu-west-2
  |
  +-- Nginx :80
  |     +-- React static build
  |     +-- /api/* -> Fastify :3000
  |
  +-- Node.js 22+ + Fastify + PM2
  +-- MongoDB bound to 127.0.0.1
  +-- encrypted EBS data volume
  |     +-- MongoDB data
  |     +-- PDF / Excel reports
  |     +-- temporary email files
  |
  +-- IAM instance role
        +-- private S3 backup bucket
        +-- logs / monitoring permissions
```

### Origem única

O frontend será compilado com Vite e servido pelo Nginx. O mesmo Nginx encaminhará `/api/*` para o backend em `127.0.0.1:3000`.

Benefícios:

- cookies permanecem first-party;
- configuração CORS mais simples;
- apenas um endereço para o cliente;
- nenhum URL interno da API fica exposto na interface;
- domínio futuro é alterado num único ponto;
- instalação como atalho no desktop e telemóvel é simples.

## 4. CloudFront e ausência de domínio

O CloudFront fornecerá o endereço público HTTPS `*.cloudfront.net` com certificado gerido pela AWS. O cliente poderá guardar esse endereço nos favoritos ou criar um atalho.

Configuração mínima:

- redirecionar viewer HTTP para HTTPS;
- aceitar apenas TLS moderno;
- encaminhar todos os métodos necessários para `/api/*`;
- encaminhar cookies e headers necessários à sessão;
- desativar cache em `/api/*`;
- impedir cache de respostas autenticadas;
- permitir cache somente de assets versionados do Vite;
- configurar fallback de SPA para `index.html` sem transformar erros reais da API em HTML;
- ativar compressão;
- adicionar security headers no Nginx/backend;
- invalidar `index.html` a cada release quando necessário.

### Proteção da origem EC2

Para a primeira versão, a EC2 poderá ter IPv4 público estável, mas o Security Group aceitará tráfego web somente da managed prefix list do CloudFront. Não haverá MongoDB público.

Camadas adicionais:

- header secreto de origem entre CloudFront e Nginx;
- Nginx rejeita requests sem o header esperado;
- porta `3000` nunca exposta no Security Group;
- porta `27017` nunca exposta no Security Group;
- SSH fechado por padrão;
- administração por Systems Manager ou SSH temporariamente restrito a um IP conhecido;
- Elastic IP usado apenas se necessário para estabilidade da origem;
- futura migração para CloudFront VPC Origin poderá remover totalmente a origem da internet.

**Decisão aplicada em 28/07/2026:** o browser comunica com CloudFront usando
HTTPS. A origem inicial usa HTTP na porta 80, restrito pela managed prefix list
oficial do CloudFront e por um header secreto validado no Nginx. O acesso HTTP
direto ao Elastic IP foi testado e está bloqueado.

Uma evolução futura poderá substituir essa origem pública restrita por VPC
Origin privada quando custo e operação de egress forem aprovados:

1. origem pública restrita, mais simples e económica; ou
2. VPC Origin privada, com melhor isolamento e maior configuração de rede/egress.

Para dados reais, a preferência técnica é VPC Origin privada quando o custo e a operação de egress forem aprovados. A decisão será registada no checklist de go-live, não assumida silenciosamente.

Referências AWS:

- [CloudFront default certificate](https://docs.aws.amazon.com/AmazonCloudFront/latest/DeveloperGuide/cnames-and-https-revert-to-cf-certificate.html)
- [CloudFront VPC origins](https://docs.aws.amazon.com/AmazonCloudFront/latest/DeveloperGuide/private-content-vpc-origins.html)

## 5. EC2 e sistema operativo

Configuração inicial recomendada, sujeita à calculadora AWS antes da criação:

- Ubuntu Server LTS x86_64;
- família `t3` para reduzir incompatibilidades de binários nativos;
- iniciar em `t3.small` para Node, MongoDB, Nginx e geração de relatórios;
- reduzir ou aumentar somente depois de observar CPU, memória e créditos;
- volume root gp3 criptografado;
- volume de dados gp3 criptografado e separado do sistema;
- termination protection;
- detailed monitoring somente se o benefício justificar o custo;
- tags obrigatórias em todos os recursos.

Tags:

```text
Project=method-attendance
Environment=production
Owner=<client>
ManagedBy=<responsible-party>
DataClassification=personal-attendance
```

Nenhum tamanho será tratado como gratuito por definição. A escolha final será baseada no preço visível na conta do cliente e na região de Londres.

### Implementação realizada em 27/07/2026

O primeiro servidor de produção foi preparado com:

- região `eu-west-2` — Londres;
- Ubuntu Server 24.04 LTS;
- instância `t3.small`;
- volume raiz `gp3` de 30 GiB, criptografado;
- Node.js 24.18.0, npm 11.16.0, PM2 7.0.3 e AWS CLI v2;
- Nginx como proxy reverso;
- MongoDB 8.0.28 com autenticação e acesso restrito ao `localhost`;
- AWS Systems Manager Session Manager e SSH como opções de administração;
- swap de 2 GiB;
- aplicação instalada em releases versionadas dentro de `/var/www/method-attendance`;
- dados persistentes mantidos em `/var/lib/method-attendance`;
- PM2 configurado para iniciar a API após reinicializações;
- Nginx protegido por um cabeçalho secreto de origem, preparando o uso do CloudFront.

Durante a instalação foi identificada uma incompatibilidade conhecida entre a versão instalada do MongoDB e kernels Linux 6.19 ou superiores. O servidor possuía também o kernel compatível `6.17.0-1017-aws`; por isso, o GRUB foi configurado para iniciar explicitamente com essa versão. O MongoDB e os demais serviços foram validados após a reinicialização.

Para este primeiro deploy, ainda sem dados reais, foi utilizado um único volume raiz criptografado de 30 GiB. Essa decisão mantém a infraestrutura simples e econômica. A necessidade de separar os dados em outro volume deverá ser reavaliada antes de crescimento relevante da base ou de uma mudança de estratégia de recuperação.

Em 28/07/2026 foram concluídos o Elastic IP, CloudFront/HTTPS, URL final,
restrição da origem, atualização do ambiente, reboot controlado e criação do
primeiro administrador. Continuam pendentes SMTP, alertas de custo, importação
da equipa, UAT e entrega. Backup externo ficou para uma fase futura do cliente.

### Publicação e validação realizadas em 28/07/2026

- endereço público `https://d132v9yqr6w7bb.cloudfront.net`;
- certificado TLS padrão do CloudFront;
- behaviors separados para `/api/*`, `/assets/*` e SPA default;
- API sem cache e assets versionados com cache otimizado;
- custom origin header `X-Origin-Verify`, sem registrar o valor;
- inbound HTTP da EC2 restrito à managed prefix list
  `com.amazonaws.global.cloudfront.origin-facing`;
- acesso direto à origem bloqueado;
- primeiro administrador criado por shell protegido e login validado;
- reboot controlado aprovado: Nginx e MongoDB ativos, PM2 online, frontend 200,
  health `ok` e readiness `ready`;
- permissão da pasta da release corrigida para `0755`; o script de deploy
  versionado já contém essa garantia para releases futuras.

## 6. Organização no servidor

Estrutura proposta:

```text
/var/www/method-attendance/
  backend/
    dist/
    node_modules/
    package.json
    package-lock.json
  frontend/
    dist/
  releases/
  current -> releases/<release-id>

/var/lib/method-attendance/
  reports/
  emails/
  backups/

/etc/method-attendance/
  backend.env
```

Regras:

- aplicação executada por utilizador Linux sem sudo;
- Nginx lê somente o frontend compilado;
- backend tem acesso apenas às pastas necessárias;
- `backend.env` pertence a `root:method-attendance` e terá permissão `0640`, permitindo leitura somente ao processo da aplicação;
- `backup.env` pertence a `root:root` e terá permissão `0600`; a aplicação nunca recebe a credencial privilegiada de backup;
- ficheiros enviados ao cliente não ficam numa pasta pública do Nginx;
- downloads continuam autorizados pelo backend;
- releases anteriores são mantidas de forma limitada para rollback;
- dados persistentes nunca ficam dentro da pasta da release.

## 7. Configuração de produção

Variáveis mínimas:

```dotenv
NODE_ENV=production
PORT=3000
HOST=127.0.0.1
MONGODB_URI=<secret-local-authenticated-uri>
FRONTEND_URL=https://dxxxxxxxxxxxxx.cloudfront.net
SESSION_TTL_HOURS=12
COOKIE_SECURE=true
REPORT_STORAGE_PATH=/var/lib/method-attendance/reports
EMAIL_PROVIDER=smtp
EMAIL_FROM=<verified-sender>
EMAIL_STORAGE_PATH=/var/lib/method-attendance/emails
SMTP_HOST=<secret/configuration>
SMTP_PORT=587
SMTP_SECURE=false
SMTP_USER=<secret>
SMTP_PASSWORD=<secret>
```

O ficheiro real nunca será commitado. Logs não podem imprimir URI MongoDB, passwords, cookies, tokens ou credenciais SMTP.

Antes do go-live será avaliado migrar secrets para AWS Systems Manager Parameter Store ou Secrets Manager. O IAM role da EC2 deve receber somente permissão de leitura dos secrets deste projeto.

## 8. MongoDB na EC2

MongoDB permanecerá na mesma EC2 nesta primeira arquitetura para manter custo e operação simples.

Controles obrigatórios:

- bind somente em `127.0.0.1`;
- autenticação habilitada;
- utilizador exclusivo da aplicação com acesso somente à base necessária;
- password longa e aleatória;
- nenhum inbound `27017` no Security Group;
- base e índices verificados antes da importação;
- versão MongoDB suportada e testada com a aplicação;
- dados em volume EBS criptografado separado;
- backup lógico independente dos snapshots;
- restauração realmente testada antes do go-live.

Não serão guardados salário, dados bancários, National Insurance, morada ou outros dados fora do escopo de attendance.

## 9. Relatórios e armazenamento

Na primeira versão, PDF, Excel e `.eml` técnico podem permanecer no volume EBS, porque o backend já possui storage local privado.

Regras:

- volume EBS criptografado;
- ficheiros fora do document root do Nginx;
- downloads somente após autenticação;
- hashes já existentes continuam verificados;
- relatórios sincronizados para bucket S3 privado como parte do backup;
- S3 Block Public Access ativado;
- versionamento do bucket avaliado/ativado;
- lifecycle remove backups expirados conforme retenção;
- acesso S3 feito por IAM instance role, nunca por access key fixa no servidor.

Migração futura para storage S3 direto continuará possível porque a aplicação já separa geração e storage.

## 10. Estratégia de backup e restauração

Backup só é considerado concluído quando uma restauração foi validada.

### MongoDB

- `mongodump --archive --gzip` diário;
- nome inclui ambiente, data UTC e versão;
- upload para S3 privado com criptografia;
- checksum armazenado/verificado;
- job falha de forma visível e gera alerta;
- dump local temporário removido depois do upload confirmado.

### Ficheiros

- sincronização diária de reports e metadados necessários para S3;
- nunca tornar o bucket público;
- manter estrutura que permita restaurar cada report pelo caminho registado no MongoDB.

### EBS

- snapshots automáticos por Data Lifecycle Manager;
- snapshots não substituem o `mongodump` lógico;
- retenção final aprovada com o cliente.

### Retenção inicial proposta

- dumps diários: 14 dias;
- cópias semanais: 8 semanas;
- cópias mensais: 12 meses;
- snapshots EBS diários: 7 dias;
- relatórios de payroll: retenção definida com o cliente/contabilista antes do go-live.

### Restore drill

Antes de produção:

1. criar base temporária;
2. restaurar um dump do S3;
3. validar utilizadores, staff, semana, report e delivery;
4. validar hashes/abertura de PDF e Excel;
5. registar tempo e passos necessários;
6. apagar a base temporária com segurança.

Depois do lançamento, repetir pelo menos trimestralmente ou após alteração relevante no backup.

## 11. Email de produção

O sistema continuará sem automação de envio.

Para produção:

- escolher SMTP do cliente, Microsoft 365, Google Workspace ou Amazon SES;
- verificar o remetente permitido;
- guardar credenciais fora do repositório;
- testar primeiro com email controlado;
- confirmar PDF e Excel anexados;
- confirmar que preview não envia;
- confirmar que somente `Confirm send` envia;
- manter histórico `SENT`/`FAILED` no MongoDB;
- não guardar cópias `.eml` indefinidamente quando SMTP estiver ativo;
- documentar limites e política do provider.

## 12. Processo de deployment

O deploy será reproduzível por script, não por edição manual de código no servidor.

### Pré-deploy

1. confirmar branch/commit/release id;
2. executar build e testes do backend;
3. executar build e testes do frontend;
4. executar `npm audit` e rever resultados;
5. confirmar backup recente;
6. verificar espaço em disco e saúde do MongoDB;
7. avisar o cliente se houver janela de manutenção.

### Release

1. preparar nova pasta em `releases/<timestamp>-<commit>`;
2. instalar dependências com lockfile;
3. compilar backend e frontend de forma reproduzível;
4. colocar frontend em `frontend/dist`;
5. validar variáveis sem imprimir secrets;
6. executar qualquer migração/seed controlado;
7. trocar symlink `current` atomicamente;
8. reiniciar backend com PM2 e `--update-env`;
9. recarregar Nginx após `nginx -t`;
10. invalidar CloudFront somente quando necessário;
11. executar smoke tests.

### Smoke tests

- health endpoint responde;
- página de login abre em HTTPS;
- login e logout funcionam;
- cookie possui `Secure`, `HttpOnly` e política esperada;
- staff carrega;
- semana abre sem alteração involuntária;
- arquivo de reports carrega;
- download autorizado funciona;
- Settings mostra provider correto;
- nenhuma ação de envio real é disparada no smoke test comum.

## 13. Rollback

Rollback de aplicação:

1. interromper novas mudanças se necessário;
2. apontar `current` para a release anterior;
3. reiniciar PM2;
4. executar health e smoke tests;
5. registar causa e release revertida.

Rollback de dados só será executado quando indispensável, pois pode apagar alterações legítimas posteriores. Migrações futuras devem ser backward-compatible sempre que possível.

Não usar `git reset --hard`, apagar volumes ou restaurar MongoDB sem confirmar alvo, backup e impacto.

## 14. Logs, monitorização e alertas

### Aplicação

- PM2 mantém processo e reinicia após boot;
- `pm2-logrotate` ou equivalente limita tamanho/retenção;
- logs estruturados sem dados sensíveis;
- Nginx access/error logs com rotação;
- horário do sistema em UTC; aplicação exibe `Europe/London`.

### Infraestrutura

Alarmes mínimos:

- instance status check failed;
- CPU sustentada;
- memória e disco via CloudWatch Agent;
- volume com pouco espaço;
- backend/health indisponível;
- falha do backup;
- erro repetido no envio de email;
- certificado/CloudFront e erros 5xx observados.

### Custos

Na criação da conta:

- ativar Cost Explorer;
- criar AWS Budget mensal;
- alertas propostos em £5, £10 e £20 ou valores equivalentes aprovados;
- alertas enviados ao cliente e, com autorização, ao responsável técnico;
- ativar Cost Anomaly Detection;
- rever custo após 7 e 30 dias;
- verificar cobrança de IPv4 público, EBS, snapshots, S3, CloudFront e tráfego.

Budget é alerta, não garantia automática de bloqueio. Nenhum recurso será descrito ao cliente como “sempre gratuito”.

Referências AWS:

- [Creating an AWS Budget](https://docs.aws.amazon.com/cost-management/latest/userguide/budgets-create.html)
- [Cost Anomaly Detection](https://docs.aws.amazon.com/cost-management/latest/userguide/manage-ad.html)
- [Public IPv4 charge](https://aws.amazon.com/blogs/aws/new-aws-public-ipv4-address-charge-public-ip-insights/)

## 15. Segurança da aplicação em produção

- HTTPS obrigatório no endereço entregue;
- `COOKIE_SECURE=true`;
- cookie `HttpOnly`, sem token no localStorage;
- rate limit mantido no login;
- CORS restrito à origem real;
- headers Helmet/Nginx revistos;
- error responses sem stack trace;
- backend escuta somente localhost;
- MongoDB escuta somente localhost;
- sessão e utilizadores antigos revogados antes da entrega;
- password inicial entregue por canal separado e trocada pelo gestor;
- princípio de menor privilégio em Linux e IAM;
- updates de segurança aplicados em janela controlada;
- CloudTrail e eventos críticos preservados conforme necessidade;
- nenhuma informação bancária, fiscal ou salarial adicionada ao escopo.

## 16. Atalhos para o cliente

Depois do go-live:

- criar atalho na área de trabalho do computador;
- guardar nos favoritos do browser;
- adicionar à tela inicial no iPhone/Android;
- usar nome e ícone Method;
- documentar como abrir e voltar a autenticar;
- não guardar a password em ficheiro de texto na área de trabalho.

Uma PWA instalável poderá ser avaliada depois, mas não é necessária para o lançamento.

## 17. Domínio futuro

Quando o cliente comprar um domínio:

1. criar/validar certificado no AWS Certificate Manager;
2. associar o domínio ao CloudFront;
3. configurar DNS;
4. atualizar `FRONTEND_URL` e allowlist de origem;
5. rever cookie/security headers;
6. testar login, downloads e email;
7. manter redirect temporário do endereço anterior quando aplicável.

O código e o banco não precisam ser reconstruídos por causa do domínio.

## 18. Runbook operacional

O handover deve incluir:

- inventário dos recursos AWS e regiões;
- responsável por billing, suporte e recuperação;
- URL de produção;
- forma de acesso técnico sem root;
- comandos de status/restart;
- localização de logs;
- processo de deploy e rollback;
- processo de backup e restore;
- fornecedor de email e contacto;
- política de atualização;
- procedimento em incidente;
- contacto durante os 30 dias de bug-fix support.

Secrets, passwords e códigos MFA não entram no runbook versionado.

## 19. Critérios de aceite da fase

### Conta e custos

- conta e cartão pertencem ao cliente;
- root protegido por MFA e não partilhado;
- acesso técnico individual e revogável;
- budget e anomaly detection ativos;
- estimativa mensal aprovada.

### Infraestrutura

- recursos em `eu-west-2` salvo exceção documentada;
- EBS e backups criptografados;
- EC2 reinicia aplicação após reboot;
- nenhuma porta MongoDB/backend pública;
- acesso público somente pelo endereço HTTPS aprovado;
- CloudFront configurado sem cache de API/sessão.

### Aplicação

- builds e testes passam no release;
- login/logout funcionam em desktop e mobile;
- cookies de produção são seguros;
- staff e attendance funcionam;
- PDF/Excel são gerados e baixados;
- envio exige os dois cliques manuais;
- SMTP não expõe credenciais;
- audit trail continua funcional.

### Recuperação

- rollback da aplicação testado;
- cliente recebe runbook e formação.
- ausência temporária de backup externo comunicada e aceite para este
  lançamento;
- backup, alerta de falha e restore drill permanecem critérios da futura fase
  de backup do cliente.

## 20. Fora do escopo desta fase

- compra de domínio;
- alta disponibilidade multi-instance;
- MongoDB replica set gerido;
- Kubernetes/ECS;
- aplicação nativa para App Store/Google Play;
- cálculo salarial, tax, NI, pension ou payslip;
- envio automático por horário;
- armazenamento de dados bancários ou fiscais;
- suporte evolutivo depois dos 30 dias incluídos.

## 21. Pontos que precisam de confirmação antes da implementação

1. nome/email que serão usados para criar a conta AWS;
2. orçamento mensal máximo aceite pelo cliente;
3. contacto que receberá alertas de billing e segurança;
4. acesso técnico via IAM Identity Center, IAM role ou IAM User com MFA;
5. tamanho inicial final da EC2 após consulta à calculadora AWS;
6. origem CloudFront pública restrita ou VPC Origin privada;
7. retenção legal/comercial dos relatórios;
8. lista real de administradores/managers;
9. fornecedor SMTP e remetente verificado;
10. email do contabilista e CC padrão;
11. data/janela do go-live;
12. responsável por suporte após 30 dias.

## 22. Ordem de implementação proposta

1. preparar configuração production e validações de ambiente;
2. criar scripts de build, deploy, rollback e health check;
3. preparar Nginx e PM2;
4. manter o runbook de backup/restore preparado para a futura fase do cliente;
5. cliente cria e protege a conta AWS;
6. criar IAM, budget, tags e recursos base;
7. criar EC2, EBS, CloudFront e monitorização; S3 fica para a fase futura;
8. instalar runtime e MongoDB;
9. executar primeiro deploy sem dados reais;
10. validar HTTPS, sessão, cache e segurança;
11. executar restore drill somente na futura fase de backup;
12. configurar/testar SMTP com destinatário controlado;
13. importar equipa e criar utilizadores reais;
14. UAT com gestor;
15. corrigir bloqueadores;
16. go-live, atalhos e formação;
17. acompanhar logs/custos nos primeiros 7 e 30 dias.

## 23. Entrega esperada

Ao final desta entrega da Fase 07, o cliente terá um sistema acessível por HTTPS
no computador e telemóvel, dentro da própria conta AWS, com deployment
reproduzível, dados persistentes, custos monitorizados, envio manual configurado
e documentação suficiente para operação e suporte. Backup recuperável será
entregue na futura fase específica do cliente.

## 24. Preparação local implementada em 21/07/2026

Esta etapa não criou recursos nem modificou uma conta AWS. Foram preparados e versionados:

- API frontend relativa `/api/v1` obrigatória em builds production;
- validação de `FRONTEND_URL` HTTPS e bind loopback em produção;
- proxy trust limitado ao Nginx local;
- liveness `/api/v1/health` e readiness MongoDB `/api/v1/ready`;
- Nginx same-origin com SPA fallback, cache separado e security headers;
- proteção da origem por header CloudFront/Nginx;
- configuração PM2 com restart, limite de memória e graceful shutdown;
- exemplos separados para env da aplicação e env privilegiado de backup;
- builder de artefacto baseado no commit, build, testes e SHA-256;
- deploy versionado com validação de checksum e rollback automático por readiness;
- rollback explícito apenas de código;
- backup lógico MongoDB e reports para S3;
- restore drill limitado a base isolada `method-attendance-restore-*`;
- systemd service/timer para backup diário;
- verificação de host e configuração de produção;
- checklist detalhado do CloudFront;
- runbook em `ops/README.md`.

### Verificação desta preparação

- backend build aprovado;
- 26 testes de backend aprovados;
- frontend build aprovado;
- 9 testes de frontend aprovados;
- npm audit aprovado com zero vulnerabilidades em backend e frontend;
- bundle production confirmado sem URL localhost;
- readiness real aprovado contra MongoDB local;
- regras de env production aprovadas;
- sintaxe de todos os scripts Bash aprovada;
- guardas de deploy, restore e worktree suja aprovadas;
- configuração PM2 carregada e validada;
- `nginx -t` e systemd permanecem como validações obrigatórias na futura EC2 Ubuntu.

### Próximo gate

Configurar alertas de custo e SMTP com credenciais reais, executar UAT em
desktop/tablet/mobile, importar a equipa aprovada e concluir formação/go-live.
S3, retenção, timer e restore drill permanecem na futura fase de backup.
