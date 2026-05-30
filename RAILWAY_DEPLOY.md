# 🚂 Deploy da Floria no Railway

## Pré-requisitos
- Conta no [Railway](https://railway.app)
- Repositório Git (GitHub, GitLab, etc.)

---

## Passo a passo

### 1. Provisione o banco MySQL no Railway

No painel do Railway:
1. Clique em **+ New** → **Database** → **MySQL**
2. O Railway cria automaticamente a variável `DATABASE_URL` no serviço
3. Anote o host, porta, usuário, senha e database para rodar o SQL inicial

### 2. Execute o script SQL inicial

Use um cliente MySQL (DBeaver, TablePlus, MySQL Workbench) conectando com as
credenciais do Railway e execute o arquivo `config/database.sql`.

### 3. Configure as variáveis de ambiente

No Railway → seu serviço → **Variables**, adicione:

| Variável | Valor |
|----------|-------|
| `DATABASE_URL` | *(gerado automaticamente pelo Railway MySQL)* |
| `SESSION_SECRET` | Gere com: `node -e "console.log(require('crypto').randomBytes(64).toString('hex'))"` |
| `NODE_ENV` | `production` |
| `PORT` | *(Railway injeta automaticamente — não precisa definir)* |
| `SESSION_MAX_AGE_DIAS` | `7` |
| `UPLOAD_MAX_MB` | `2` |
| `LOGIN_MAX_TENTATIVAS` | `5` |
| `LOGIN_JANELA_MINUTOS` | `15` |

> **Alternativa ao DATABASE_URL:** se preferir variáveis individuais:
> `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD`, `DB_NAME`

### 4. Deploy

```bash
# Conecte seu repositório ao Railway ou use:
railway up
```

### 5. Verificação

- Acesse a URL gerada pelo Railway
- O log deve mostrar:
  ```
  ✅  Banco conectado — DATABASE_URL → host:port/database
  🌿  Floria rodando na porta XXXX
  ```

---

## Variáveis geradas automaticamente pelo Railway

O Railway injeta essas variáveis automaticamente — **não precisa definir**:

- `PORT` — porta do servidor
- `RAILWAY_ENVIRONMENT` — nome do ambiente
- `DATABASE_URL` — ao provisionar MySQL

---

## Desenvolvimento local

```bash
cp .env.example .env
# Edite .env com suas configurações locais
npm install
npm run dev
```
