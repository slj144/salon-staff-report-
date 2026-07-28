# AWS EC2 Production Provisioning Checklist

> **Próximas tarefas:** a sequência detalhada de produção está em `NEXT_STEPS_PRODUCTION_HANDOFF.md`.

**Status:** instância saudável e acesso administrativo via SSM confirmado
**Início:** 27/07/2026
**Região planeada:** Europe (London), `eu-west-2`
**Projeto:** Method Staff Attendance

Este documento acompanha a criação real da infraestrutura. Não deve conter account ID completo, passwords, access keys, secret keys, códigos MFA, SMTP secrets ou URI MongoDB.

## Regras

- conta, cartão, email root e recuperação pertencem ao cliente;
- root protegido por MFA e não usado no trabalho diário;
- acesso técnico individual, identificável e revogável;
- nenhuma chave AWS entra no Git ou em mensagens;
- budget criado antes de recursos com cobrança;
- cada recurso recebe tags do projeto;
- dados reais só entram depois de HTTPS e UAT; backup e restore foram adiados
  para uma fase futura, com o risco de perda de dados comunicado ao cliente;
- nenhum envio real de email ocorre sem teste controlado e confirmação manual.

## Estado das etapas

- [x] 0. Validar utilizador AWS, MFA e permissões
- [ ] 1. Confirmar plano da conta, créditos e orçamento mensal
- [ ] 2. Criar AWS Budget e Cost Anomaly Detection
- [x] 3. Criar IAM role da EC2 para Systems Manager
- [x] 4. Confirmar VPC/subnet e criar Security Group
- [x] 5. Lançar EC2 Ubuntu em `eu-west-2`
- [x] 6. Ativar termination protection e IMDSv2
- [x] 7. Criar volume raiz EBS criptografado
- [ ] 8. Criar bucket S3 privado e policy mínima — fase futura do cliente
- [x] 9. Acessar por Systems Manager e preparar o host
- [x] 10. Instalar Nginx, Node.js, PM2, MongoDB e ferramentas
- [x] 11. Executar primeiro deploy sem dados reais
- [ ] 12. Criar CloudFront e restringir a origem
- [ ] 13. Testar HTTPS, sessão, cache e rollback
- [ ] 14. Configurar SMTP com destinatário controlado
- [ ] 15. UAT, importação real, atalhos, formação e go-live

## Estado real do primeiro deploy — 27/07/2026

O provisionamento do sistema operacional e o primeiro deploy da aplicação foram concluídos. Nginx, API, MongoDB, PM2, SSM e reinicialização automática foram validados.

A publicação ainda não está concluída porque faltam Elastic IP,
CloudFront/HTTPS, URL final, usuário administrativo definitivo, SMTP e alertas
de custo. Backup externo e teste de restauração foram adiados para uma fase
futura do cliente e não são gates deste lançamento.

## Etapa atual — validação inicial

Confirmar sem registar segredos:

- login foi feito com IAM/Identity Center, não root;
- MFA está ativo no acesso técnico;
- região do console está em `Europe (London) eu-west-2`;
- plano da conta é Free ou Paid;
- créditos disponíveis e validade foram consultados;
- policies/permission set do utilizador permitem IAM, EC2, S3, CloudFront, Systems Manager, CloudWatch e Budgets;
- cliente aprovou um limite mensal de referência;
- emails que receberão alertas foram confirmados.

## Observação de 27/07/2026 — assistente EC2 aberto

- utilizador chegou ao ecrã `EC2 → Instâncias → Executar uma instância`;
- consola estava em `Europe (Stockholm) eu-north-1`;
- AMI apresentada estava inválida para a seleção/região atual;
- tipo provisório mostrado era `t3.micro`;
- nenhuma instância deve ser executada nesta configuração;
- próximo passo: trocar para `Europe (London) eu-west-2`, selecionar novamente uma AMI oficial Ubuntu e rever os campos superiores;
- screenshots futuros devem ocultar account ID e qualquer dado de acesso.

### Progresso confirmado

- [x] região do assistente alterada para `Europe (London) eu-west-2`;
- [x] nome preenchido como `method-attendance-prod`;
- [x] família Ubuntu selecionada;
- [x] AMI automática identificada como Ubuntu 26.04 LTS inválida;
- [x] lista de AMIs de início rápido aberta;
- [x] pesquisa digitada, mas a consola mudou para `AWS Marketplace`;
- [x] voltar à aba `AMIs de início rápido` antes de selecionar qualquer resultado;
- [x] Ubuntu Server 24.04 LTS oficial da Canonical, arquitetura x86_64, selecionado;
- [x] `t3.small` com 2 GiB selecionada;
- [x] par de chaves `method-attendance-prod-key` criado e guardado localmente;
- [x] SSH restringido ao IP técnico atual e HTTP liberado;
- [x] volume raiz gp3 de 30 GiB criptografado com `aws/ebs`;
- [x] perfil `method-attendance-ec2-role` criado com acesso SSM;
- [x] termination protection ativada e IMDSv2 obrigatório;
- [x] instância `method-attendance-prod` lançada em `eu-west-2`;
- [x] checks `3/3` aprovados e instância em execução;
- [x] SSM Agent online e sessão do Session Manager estabelecida;
- [x] acesso confirmado como `ssm-user`;
- [x] Ubuntu `24.04.4 LTS (Noble Numbat)` confirmado;
- [x] acesso SSH de contingência validado como `ubuntu`;
- [x] atalho local `ssh salon-prod` configurado com chave privada protegida;
- [x] AWS CLI v2 instalado e acesso da instance role validado em 28/07/2026;
- [ ] criar imediatamente AWS Budget e Cost Anomaly Detection.

## Observação de 27/07/2026 — lançamento concluído

- lançamento confirmado com sucesso pela consola;
- IDs completos, IP público e segredos não foram registados neste documento;
- a instância concluiu a inicialização e apresentou `3/3` verificações aprovadas;
- o acesso administrativo pelo navegador foi validado através do SSM Session Manager, sem expor SSH;
- o orçamento continua pendente e deve ser criado antes do deploy da aplicação;
- para este sistema simples foi adotado um único volume raiz criptografado, sem volume de dados separado nesta fase.

## Convenções dos recursos

```text
Project=method-attendance
Environment=production
Owner=method-salon
ManagedBy=saulo
DataClassification=personal-attendance
```

Nomes planeados:

```text
method-attendance-prod
method-attendance-prod-sg
method-attendance-ec2-role
method-attendance-monthly-budget
method-attendance-<unique-suffix>-backup
```

## Decisões pendentes

- orçamento mensal máximo;
- `t3.small` inicial ou outra capacidade indicada pela conta;
- Free plan ou Paid plan;
- origem CloudFront pública restrita ou VPC Origin;
- retenção final de backups/reports;
- fornecedor SMTP e remetente verificado.

## Evidência de conclusão

Em cada etapa serão registados apenas:

- data;
- região;
- nome lógico do recurso;
- estado final;
- teste executado;
- pendências.

ARNs, IDs completos, IPs, passwords e secrets ficam fora deste ficheiro público do projeto.
