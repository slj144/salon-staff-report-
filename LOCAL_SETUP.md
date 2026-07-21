# Method Staff Attendance — Execução local

## Pré-requisitos

- Node.js 22 ou superior;
- npm;
- MongoDB Community;
- `mongosh` para diagnóstico.

## 1. Iniciar o MongoDB no macOS com Homebrew

```bash
brew services start mongodb-community@6.0
brew services list
```

O serviço deve aparecer como `started`.

Para testar a ligação:

```bash
mongosh "mongodb://127.0.0.1:27017/admin" --eval "db.runCommand({ ping: 1 })"
```

O MongoDB cria a base `method-attendance` automaticamente na primeira gravação.

## 2. Configurar o backend

O ficheiro local `backend/.env` deve conter:

```dotenv
NODE_ENV=development
PORT=3000
HOST=127.0.0.1
MONGODB_URI=mongodb://127.0.0.1:27017/method-attendance
FRONTEND_URL=http://127.0.0.1:5173
SESSION_TTL_HOURS=12
COOKIE_SECURE=false
REPORT_STORAGE_PATH=./storage/reports
EMAIL_PROVIDER=log
EMAIL_FROM=attendance@method.local
EMAIL_STORAGE_PATH=./storage/emails
SMTP_HOST=
SMTP_PORT=587
SMTP_SECURE=false
SMTP_USER=
SMTP_PASSWORD=
```

Instalar e iniciar:

```bash
cd backend
npm install
npm run dev
```

A API ficará disponível em `http://127.0.0.1:3000`.

Relatórios PDF/Excel gerados localmente ficam em `backend/storage/reports`. Essa pasta é privada, criada automaticamente e ignorada pelo Git.

Emails confirmados no ambiente local ficam em `backend/storage/emails` no formato `.eml`. Com `EMAIL_PROVIDER=log`, nenhum email real é enviado. O ficheiro pode ser aberto no Apple Mail, Outlook ou outro cliente compatível para conferir mensagem e anexos.

Health check:

```bash
curl http://127.0.0.1:3000/api/v1/health
```

Resposta esperada: `{"status":"ok"}`.

## 3. Criar o primeiro administrador

Executar uma única vez, substituindo todos os valores de exemplo:

```bash
cd backend
ADMIN_NAME="Salon Manager" \
ADMIN_EMAIL="your-email@example.com" \
ADMIN_PASSWORD="use-a-long-unique-password" \
npm run seed:admin
```

A password deve ter pelo menos 12 caracteres. O script recusa criar uma segunda conta com o mesmo email e nunca imprime a password ou o hash.

## 4. Configurar o frontend

O ficheiro local `frontend/.env` deve conter:

```dotenv
VITE_API_URL=http://127.0.0.1:3000/api/v1
```

Noutro terminal:

```bash
cd frontend
npm install
npm run dev
```

Abrir `http://127.0.0.1:5173` no browser.

## 5. Rotina diária de desenvolvimento

Terminal 1:

```bash
cd backend
npm run dev
```

Terminal 2:

```bash
cd frontend
npm run dev
```

O MongoDB inicia automaticamente com o macOS enquanto estiver registado no Homebrew Services. Para parar cada aplicação, usar `Ctrl+C` no respetivo terminal.

## 6. Verificações antes de guardar uma alteração

```bash
cd backend
npm run build
npm test
```

```bash
cd frontend
npm run build
npm test
```

## Resolução de problemas

### MongoDB não está disponível

```bash
brew services restart mongodb-community@6.0
```

### Porta 3000 ou 5173 ocupada

Parar a instância anterior com `Ctrl+C`. Evitar iniciar várias cópias do mesmo serviço.

### Erro de CORS ou sessão não permanece

- abrir exatamente `http://127.0.0.1:5173`;
- confirmar que `FRONTEND_URL` também usa `127.0.0.1`;
- confirmar que o frontend usa a API em `127.0.0.1:3000`;
- reiniciar os dois serviços depois de alterar `.env`.

### Credenciais inválidas

- email não diferencia maiúsculas/minúsculas;
- password diferencia maiúsculas/minúsculas;
- confirmar que a conta foi criada pelo `seed:admin`;
- não executar o seed repetidamente com o mesmo email.

### O email não chegou ao contabilista

No ambiente local isso é esperado: `EMAIL_PROVIDER=log` apenas cria uma prévia `.eml`. O envio real será ativado em produção com `EMAIL_PROVIDER=smtp` e credenciais SMTP fornecidas de forma segura. Mesmo em produção, o envio só acontece após os dois cliques de revisão e confirmação.

## Segurança local

- `.env` está ignorado pelo Git;
- não reutilizar a password local em produção;
- em produção, `COOKIE_SECURE=true` e HTTPS serão obrigatórios;
- uma URI MongoDB Atlas nunca deve ser adicionada ao código ou documentação.
- passwords SMTP nunca devem ser guardadas no MongoDB, frontend ou Git.
