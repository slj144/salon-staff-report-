# Continuidade do Deploy — Próximos Passos de Produção

**Atualizado em:** 28/07/2026
**Projeto:** Method Staff Attendance
**Região AWS:** Europe (London), `eu-west-2`
**Estado:** aplicação publicada por HTTPS e administrador inicial validado; SMTP, custos e UAT ainda pendentes

## Objetivo deste documento

Este é o ponto de entrada para continuar o trabalho em outra conversa ou com outro agente. Ele registra:

- o que já está pronto;
- o que não deve ser recriado;
- os riscos técnicos conhecidos;
- a ordem recomendada das próximas tarefas;
- como validar cada etapa;
- quais dados ainda precisam ser fornecidos.

Antes de executar qualquer alteração, leia também:

- `PHASE_07_AWS_EC2_DEPLOYMENT.md`;
- `AWS_EC2_PROVISIONING_CHECKLIST.md`;
- `ops/README.md`;
- `ops/cloudfront/CONFIGURATION.md`.

## 1. Ponto exato para retomar

Não recriar a instância EC2 e não reinstalar todo o servidor. A infraestrutura básica já existe e os acessos foram testados.

| Item | Estado registrado |
|---|---|
| Instância | `method-attendance-prod` |
| Região | `eu-west-2` |
| Sistema | Ubuntu 24.04.4 LTS |
| Tipo | `t3.small`, 2 vCPU e 2 GiB RAM |
| Disco | 30 GiB `gp3`, criptografado |
| IP público | Elastic IP associado; manter o valor fora do repositório |
| Acesso principal | AWS Systems Manager Session Manager |
| Acesso alternativo | SSH com alias local `salon-prod` |
| IAM profile | `method-attendance-ec2-role` |
| Node.js | 24.18.0 |
| npm | 11.16.0 |
| PM2 | 7.0.3 |
| AWS CLI | 2.35.21 |
| Nginx | instalado e ativo |
| MongoDB | 8.0.28, local e com autenticação |
| Swap | 2 GiB |
| Raiz da aplicação | `/var/www/method-attendance` |
| Dados persistentes | `/var/lib/method-attendance` |
| Processo PM2 | `method-attendance-api` |
| Ambiente do backend | `/etc/method-attendance/backend.env` |

O backend está publicado com:

- `FRONTEND_URL=https://d132v9yqr6w7bb.cloudfront.net`;
- `EMAIL_PROVIDER=log`.

O `FRONTEND_URL` é definitivo para o lançamento sem domínio. O provedor de
email ainda precisa ser substituído antes do envio real.

### Revalidação de 28/07/2026

- kernel compatível confirmado;
- Nginx e MongoDB ativos;
- processo PM2 online e habilitado após reboot;
- API com health `ok` e readiness `ready`;
- portas 3000 e 27017 restritas ao loopback;
- acesso direto ao Nginx sem o header de origem retorna 403;
- AWS CLI v2 instalado e a instance role confirmada;
- role da instância sem permissões administrativas para criar/listar EC2,
  CloudFront ou S3, como esperado para o acesso atual.
- release `40ddb81` implantado com checksum, dependências de produção, readiness
  e PM2 save; release anterior mantido para rollback.
- Elastic IP associado e SSH revalidado pelo endereço estável;
- CloudFront publicado no plano Free pelo endereço
  `https://d132v9yqr6w7bb.cloudfront.net`, usando o certificado padrão AWS;
- origem configurada por HTTP na porta 80 com o header secreto
  `X-Origin-Verify`, sem registrar o valor neste documento;
- comportamentos `/api/*`, `/assets/*` e default configurados, com API sem
  cache e assets versionados com cache otimizado;
- Security Group da porta 80 restrito à managed prefix list
  `com.amazonaws.global.cloudfront.origin-facing`;
- acesso HTTP direto ao Elastic IP bloqueado;
- primeiro administrador criado por shell protegido e login validado, sem
  registrar identidade ou senha;
- reboot controlado em 28/07/2026: Nginx, MongoDB e PM2 iniciaram
  automaticamente; frontend retornou 200 e health/readiness retornaram
  `ok`/`ready`.
- release `de6a5b0` implantada em 28/07/2026 com o monograma oficial da Method
  como favicon, ícone Apple e ícones de aplicativo 192/512; página, manifesto,
  ícones e API foram revalidados pelo CloudFront com resposta 200.

## 2. Alertas importantes

### 2.1 Kernel fixado por compatibilidade com MongoDB

O MongoDB 8 instalado não inicia nos kernels Linux 6.19 ou superiores. A instância chegou a iniciar com kernel 7.0 e o MongoDB falhou.

O servidor foi configurado para iniciar com:

```text
6.17.0-1017-aws
```

Antes de atualizar kernel, remover pacotes antigos ou alterar GRUB:

1. verificar a compatibilidade atual do MongoDB;
2. confirmar que há snapshot/backup restaurável;
3. planejar janela de manutenção;
4. testar o reboot antes de considerar a alteração concluída.

Não executar limpeza automática de kernels sem revisar essa dependência.

### 2.2 Segredos

Nunca adicionar ao Git:

- `.env` real;
- URI MongoDB com usuário e senha;
- senha do administrador;
- credenciais SMTP;
- chave privada `.pem`;
- códigos MFA;
- chaves de acesso AWS.

A chave SSH deve continuar fora do repositório, com permissão local `400`.

### 2.3 Dados reais

Decisão de 28/07/2026: backup externo, restore drill e timer diário foram
adiados pelo responsável do projeto para uma fase futura do cliente. Eles não
bloqueiam mais este lançamento.

Antes de inserir dados reais, o acesso HTTPS definitivo ainda deve estar
validado. O cliente deve ser informado de que, até a fase de backup ser
implementada, uma falha do volume/instância ou erro operacional pode causar
perda parcial ou total dos dados. Não apresentar este lançamento como tendo
backup externo ou recuperação testada.

### 2.4 Envio de email

O envio ao contador é manual: o usuário revisa o relatório e clica para enviar. Não criar cron, timer ou envio automático de relatórios.

### 2.5 Portas

- MongoDB não deve ser publicado na internet.
- A porta do Node.js não deve ser publicada diretamente.
- O tráfego externo deve entrar pelo Nginx/CloudFront.
- Para administração remota, preferir SSM. SSH é fallback.

### 2.6 Exceção temporária do audit do frontend

Em 28/07/2026, `npm audit --omit=dev` ainda reporta o advisory
`GHSA-qwww-vcr4-c8h2` através de `react-router-dom@7.18.1`. O advisory afeta o
modo RSC/Server Actions. Este frontend é um SPA estático compilado pelo Vite e
não usa RSC, SSR nem actions do React Router, portanto o caminho vulnerável não
é executado nesta arquitetura.

Não existe atualmente uma versão estável publicada fora da faixa indicada pelo
advisory. Manter a versão `7.18.1`, não reduzir para versões antigas com alertas
aplicáveis ao navegador e rever a exceção assim que houver uma correção estável.
O backend deve permanecer com `npm audit --omit=dev` sem vulnerabilidades.

## 3. Informações ainda necessárias

Obter do cliente ou definir antes do go-live:

- email do contador;
- conta/remetente usado para envio;
- provedor SMTP e credenciais;
- lista final de funcionários;
- confirmação dos códigos de presença;
- política de retenção de relatórios e backups, somente na futura fase de backup.

Não registrar senhas neste documento.

## 4. Próximos passos, na ordem recomendada

### Etapa 1 — Confirmar o estado atual do servidor

Conectar preferencialmente por SSM ou pelo alias SSH:

```bash
ssh salon-prod
```

Executar verificações somente de leitura:

```bash
uname -r
free -h
df -h
sudo systemctl is-active nginx
sudo systemctl is-active mongod
pm2 list
sudo ss -lntp
```

Resultado esperado:

- kernel `6.17.0-1017-aws`;
- Nginx `active`;
- MongoDB `active`;
- processo `method-attendance-api` online;
- MongoDB escutando somente em loopback;
- backend escutando somente em loopback.

Se o MongoDB estiver `failed`, verificar primeiro:

```bash
sudo systemctl status mongod --no-pager -l
journalctl -u mongod -n 100 --no-pager
```

Não reinstalar MongoDB antes de identificar a causa.

### Etapa 2 — Configurar controle de custos

Na conta AWS do cliente:

1. ativar alertas de faturamento;
2. criar AWS Budget mensal;
3. configurar notificações para o cliente e responsável técnico;
4. considerar alertas progressivos, por exemplo 50%, 80% e 100%;
5. revisar custos de EC2, EBS, snapshots, S3, CloudFront e transferência.

O Free Tier ou créditos não devem ser tratados como garantia de custo zero.

### Etapa 3 — Reservar um Elastic IP

**Concluída em 28/07/2026.** O Elastic IP foi alocado, identificado com tags,
associado à instância e validado por SSH. O valor não deve ser copiado para o
repositório.

Antes da associação, o IP público dinâmico poderia mudar após stop/start. O
Elastic IP agora associado permanece estável enquanto continuar alocado à
conta e ligado à instância. O procedimento executado foi:

1. abrir EC2 → Elastic IPs;
2. alocar um Elastic IP em `eu-west-2`;
3. associar à instância `method-attendance-prod`;
4. registrar o novo IP sem publicar dados sensíveis;
5. testar SSM, SSH e HTTP novamente.

Atenção: Elastic IP desalocado ou não associado pode gerar cobrança.

### Etapa 4 — Backup externo no S3 — adiada

**Não executar neste lançamento.** Esta etapa foi transferida para uma fase
futura do cliente e não bloqueia CloudFront, configuração final ou UAT.

Criar um bucket privado na região adequada, com:

- bloqueio total de acesso público;
- criptografia;
- versionamento;
- lifecycle de retenção;
- permissões mínimas para a instância.

Usar como referência:

```text
ops/env/backup.production.env.example
ops/scripts/backup-production.sh
ops/systemd/method-attendance-backup.service
ops/systemd/method-attendance-backup.timer
```

O arquivo real de configuração deve ficar protegido no servidor e deve definir, no mínimo:

```text
MONGODB_BACKUP_URI
BACKUP_SOURCE_DATABASE=method-attendance
BACKUP_S3_URI=s3://NOME-DO-BUCKET/method-attendance/production
REPORT_STORAGE_PATH=/var/lib/method-attendance/reports
```

Não colocar esse arquivo real no Git.

Após instalar o timer:

```bash
sudo systemctl daemon-reload
sudo systemctl enable --now method-attendance-backup.timer
systemctl list-timers --all | grep method-attendance
```

O horário planejado é 02:30 UTC.

### Etapa 5 — Backup e teste de restauração — adiados

**Não executar neste lançamento.** Manter estas instruções como runbook para a
fase futura.

Primeiro executar um backup manual e confirmar que o objeto foi enviado ao S3.

Depois executar o restore drill em um banco separado:

```bash
cd /var/www/method-attendance/current/ops/scripts
./restore-drill.sh --confirm-restore-drill \
  s3://NOME-DO-BUCKET/caminho/arquivo.archive.gz \
  method-attendance-restore-IDENTIFICADOR
```

Validar:

- download do arquivo;
- restauração sem sobrescrever produção;
- coleções e contagens básicas;
- remoção controlada apenas do banco temporário após a validação.

Registrar a data e o resultado no checklist. Um backup só é considerado confiável depois de um restore bem-sucedido.

### Etapa 6 — Configurar CloudFront e HTTPS

**Concluída em 28/07/2026.** A distribuição usa o endereço
`https://d132v9yqr6w7bb.cloudfront.net`, certificado padrão AWS, default root
object `index.html`, redirecionamento HTTP para HTTPS e origem EC2 por HTTP/80.
O plano exibido no console é Free; isso não elimina possíveis custos de EC2,
EBS, IPv4 e transferência fora das franquias.

Configuração aplicada:

- `/api/*`: todos os métodos necessários, `CachingDisabled` e `AllViewer`;
- `/assets/*`: GET/HEAD/OPTIONS, `CachingOptimized` e nenhuma origin request
  policy;
- default: sem cache, SPA atendida pelo fallback do Nginx;
- proteções incluídas habilitadas e rate limiting inicial em 300 requisições
  por IP a cada cinco minutos;
- header `X-Origin-Verify` configurado sem expor o valor;
- porta 80 da EC2 restrita à managed prefix list oficial do CloudFront;
- acesso direto à origem bloqueado e acesso público validado por HTTPS.

Seguir `ops/cloudfront/CONFIGURATION.md`.

Configuração planejada:

- origem: Elastic IP/Nginx via HTTP na porta 80;
- visualizador: redirecionar HTTP para HTTPS;
- caminho `/api/*`: sem cache;
- SPA React: fallback para `index.html`;
- header secreto de origem: `X-Origin-Verify`;
- certificado padrão do CloudFront enquanto o cliente não possui domínio.

Depois de validar a distribuição:

1. definir a URL final `https://...cloudfront.net`;
2. configurar o mesmo segredo no CloudFront e no Nginx;
3. restringir a origem conforme o procedimento documentado;
4. confirmar que acessar diretamente o IP não contorna a proteção;
5. manter apenas os comportamentos de cache necessários.

Quando houver domínio próprio, usar Route 53/DNS e ACM, sem mudar a arquitetura da aplicação.

### Etapa 7 — Finalizar o ambiente de produção

**Concluída em 28/07/2026.** O `FRONTEND_URL` recebeu a URL CloudFront, o PM2
foi reiniciado com o ambiente atualizado e salvo. Health, readiness, página
inicial e rota de login foram validados depois de um reboot completo.

Durante a validação, a pasta da release ativa estava com modo `0700`, impedindo
o usuário `www-data` do Nginx de atravessar o caminho. O modo foi corrigido para
`0755`. O script versionado `ops/scripts/deploy-release.sh` já aplica
explicitamente `chmod 0755 "$release_dir"`; releases futuras devem usar esse
script para evitar regressão.

Editar com segurança:

```text
/etc/method-attendance/backend.env
```

Confirmar:

```text
NODE_ENV=production
HOST=127.0.0.1
COOKIE_SECURE=true
FRONTEND_URL=https://URL-FINAL
```

Também confirmar:

- URI MongoDB autenticada e local;
- segredos de sessão fortes;
- caminhos de relatórios;
- limites e configurações de email;
- nenhuma credencial em arquivos públicos.

Validar antes de reiniciar:

```bash
cd /var/www/method-attendance/current
./ops/scripts/verify-production-env.sh
```

Depois:

```bash
pm2 restart method-attendance-api --update-env
pm2 save
pm2 status
pm2 logs method-attendance-api --lines 100
```

Testar localmente no servidor:

```bash
curl -fsS http://127.0.0.1/api/v1/health
curl -fsS http://127.0.0.1/api/v1/ready
```

O readiness deve retornar status `ready`.

### Etapa 8 — Criar o primeiro administrador

**Concluída em 28/07/2026.** A conta foi criada com o seed compilado usando um
shell temporário que ocultou e confirmou a senha. O login por CloudFront foi
validado. Nome, email e senha não são registrados neste documento.

No release de produção, usar o seed JavaScript já compilado:

```bash
npm run seed:admin:production
```

Variáveis necessárias:

```text
ADMIN_NAME
ADMIN_EMAIL
ADMIN_PASSWORD
```

A senha deve ter pelo menos 12 caracteres.

O comando usa `dist/scripts/seed-admin.js`, incluído pelo build TypeScript, e por isso não depende de `tsx` nem das dependências de desenvolvimento no servidor.

Após criar o administrador:

- testar login;
- exigir troca da senha temporária;
- não compartilhar a senha em chat, documentação ou commit;
- confirmar que não existe usuário padrão conhecido.

### Etapa 9 — Configurar o envio manual por SMTP

Enquanto não houver credenciais reais:

```text
EMAIL_PROVIDER=log
```

Quando o provedor estiver definido:

1. preencher host, porta, segurança, usuário, senha e remetente;
2. trocar para `EMAIL_PROVIDER=smtp`;
3. validar o ambiente;
4. reiniciar PM2 com `--update-env`;
5. gerar um relatório de teste sem dados sensíveis;
6. clicar manualmente em enviar;
7. confirmar recebimento e arquivamento do resultado.

Validar também:

- destinatário exibido antes do envio;
- prevenção de envio duplicado;
- registro de sucesso/falha sem armazenar senha;
- mensagem clara de erro ao usuário;
- nenhum disparo automático.

### Etapa 10 — Teste completo de aceitação

Executar em computador, tablet e celular:

- login e logout;
- bloqueio de áreas protegidas sem sessão;
- adicionar, editar e desativar funcionário;
- separar PAYE e self-employed;
- criar semana de domingo a sábado;
- registrar todos os status;
- validar meio dia como `0.5`;
- adicionar comentários;
- corrigir semana anterior;
- revisar totais;
- gerar PDF;
- gerar Excel;
- arquivar relatório;
- enviar manualmente ao contador;
- verificar logs;
- confirmar que dados históricos não são apagados ao desativar funcionário.

Testes técnicos:

```bash
curl -I https://URL-FINAL
curl -fsS https://URL-FINAL/api/v1/health
curl -fsS https://URL-FINAL/api/v1/ready
```

Confirmar cookies seguros, HTTPS, headers de segurança e comportamento correto da SPA.

### Etapa 11 — Go-live e entrega

Somente após todas as etapas anteriores:

1. importar a lista real de funcionários;
2. configurar destinatário do contador;
3. realizar treinamento remoto;
4. instalar o atalho no computador e no celular do cliente;
5. entregar instruções simples de uso;
6. explicar propriedade da conta AWS e possíveis custos;
7. registrar o início dos 30 dias de suporte;
8. definir responsável por backups, atualizações e incidentes.

## 5. Logs e diagnóstico

### Backend

```bash
pm2 status
pm2 logs method-attendance-api
pm2 logs method-attendance-api --lines 200
```

### Nginx

```bash
sudo nginx -t
sudo systemctl status nginx --no-pager
sudo tail -n 100 /var/log/nginx/access.log
sudo tail -n 100 /var/log/nginx/error.log
```

### MongoDB

```bash
sudo systemctl status mongod --no-pager -l
journalctl -u mongod -n 100 --no-pager
```

### Backups

```bash
systemctl status method-attendance-backup.timer --no-pager
journalctl -u method-attendance-backup.service -n 100 --no-pager
```

Nunca copiar linhas que contenham senhas, tokens, cookies ou URI completa do banco.

## 6. Fluxo de uma nova versão

Antes de publicar:

```bash
npm run build
```

Usar os scripts existentes:

```text
ops/scripts/build-release.sh
ops/scripts/deploy-release.sh
ops/scripts/verify-host.sh
ops/scripts/rollback-release.sh
```

Fluxo recomendado:

1. revisar `git status`;
2. executar testes e builds localmente;
3. gerar release;
4. enviar artefato sem `.env`, `node_modules` ou chave privada;
5. executar deploy;
6. validar health e readiness;
7. validar interface e login;
8. manter release anterior para rollback;
9. documentar versão, horário e resultado.

Se a validação falhar, usar rollback em vez de corrigir diretamente arquivos aleatórios dentro do release.

## 7. Checklist de conclusão deste lançamento

- [x] Estado atual do host revalidado em 28/07/2026
- [ ] Alertas de custos configurados
- [x] Elastic IP associado
- [x] CloudFront e HTTPS funcionando
- [x] Origem protegida
- [x] URL final aplicada ao backend
- [x] PM2 salvo e reinício testado
- [x] Primeiro administrador criado com segurança
- [ ] SMTP configurado
- [ ] Envio manual testado
- [ ] UAT desktop/tablet/mobile concluído
- [ ] Lista real importada
- [ ] Treinamento realizado
- [ ] Início dos 30 dias de suporte registrado
- [ ] Documentação final entregue

### Fase futura de backup do cliente

- [ ] Bucket S3 privado criado
- [ ] Backup manual concluído
- [ ] Restore drill concluído
- [ ] Timer diário de backup ativo

## 8. Texto para iniciar uma nova conversa

Copie esta mensagem para o próximo agente:

> Continue o deploy do projeto Method Staff Attendance a partir do arquivo `NEXT_STEPS_PRODUCTION_HANDOFF.md`. Leia também `PHASE_07_AWS_EC2_DEPLOYMENT.md`, `AWS_EC2_PROVISIONING_CHECKLIST.md` e `ops/README.md`. Não recrie a EC2, o Elastic IP ou a distribuição CloudFront e não reinstale o servidor. HTTPS, proteção da origem, ambiente final, reboot e primeiro administrador já foram validados em 28/07/2026. Trabalhe uma tarefa por vez, não exponha segredos e mantenha backup na fase futura do cliente. Retome pelos alertas de custos e pela configuração SMTP, seguidos de UAT.
