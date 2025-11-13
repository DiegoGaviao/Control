# Instruções de Deploy - Ordine no cPanel

## 📋 Requisitos

- cPanel com acesso SSH ou Gerenciador de Arquivos
- PHP 8.1+ com extensões: PDO, PDO_MySQL, JSON, OpenSSL
- MySQL 5.7+ ou MariaDB 10.3+
- Composer (para instalar dependências PHP)
- Node.js 18+ (para build do frontend)

## 🚀 Passo a Passo Completo

### 1. Preparar o Banco de Dados

#### 1.1. Criar o Banco no cPanel

1. Faça login no cPanel
2. Acesse **MySQL® Databases**
3. Crie um novo banco chamado `ordine_db` (ou nome de sua escolha)
4. Crie um usuário para o banco (ex: `ordine_user`)
5. Defina uma senha forte
6. Associe o usuário ao banco com **ALL PRIVILEGES**
7. Anote as credenciais:
   - Host: geralmente `localhost`
   - Database: `ordine_db`
   - User: `ordine_user`
   - Password: sua senha

#### 1.2. Importar o Schema

1. Acesse **phpMyAdmin** no cPanel
2. Selecione o banco `ordine_db`
3. Vá na aba **Import** (Importar)
4. Faça upload do arquivo `DATABASE_SCHEMA.sql`
5. Clique em **Go** (Executar)
6. Verifique se todas as tabelas foram criadas

### 2. Configurar o Backend PHP

#### 2.1. Upload dos Arquivos Backend

**Estrutura no servidor:**
```
public_html/
└── ordine/
    └── api/          # Backend aqui
        ├── public/
        │   └── index.php
        ├── src/
        │   ├── Config/
        │   ├── Controllers/
        │   ├── Middleware/
        │   └── Utils/
        ├── vendor/   # Será criado pelo Composer
        ├── .env
        └── composer.json
```

**Via Gerenciador de Arquivos do cPanel:**
1. Navegue até `public_html/`
2. Crie a pasta `ordine`
3. Dentro dela, crie a pasta `api`
4. Faça upload de todos os arquivos do backend

**Via FTP/SFTP:**
1. Conecte usando FileZilla ou similar
2. Navegue até `/home/seu_usuario/public_html/`
3. Crie as pastas e faça upload

#### 2.2. Instalar Dependências PHP

**Opção A: Via SSH (Recomendado)**
```bash
cd /home/seu_usuario/public_html/ordine/api
composer install --no-dev --optimize-autoloader
```

**Opção B: Via Terminal do cPanel**
1. Abra **Terminal** no cPanel
2. Execute os comandos acima

**Opção C: Se não tiver Composer no servidor**
1. Baixe as dependências localmente
2. Faça upload da pasta `vendor` completa

#### 2.3. Configurar o .env

1. Copie `.env.example` para `.env`
2. Edite o arquivo `.env` com os dados do seu banco:

```env
DB_HOST=localhost
DB_NAME=ordine_db
DB_USER=ordine_user
DB_PASS=SuaSenhaAqui

JWT_SECRET=crie_uma_chave_aleatoria_minimo_32_caracteres_aqui_muito_importante

# SMTP (configure se quiser enviar emails)
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=seu@email.com
SMTP_PASS=sua_senha_app

APP_ENV=production
APP_DEBUG=false
APP_URL=https://karinabotti.com.br/ordine
```

**⚠️ IMPORTANTE:** Gere uma chave JWT segura. Você pode usar:
```bash
openssl rand -base64 32
```
Ou um gerador online de strings aleatórias (mínimo 32 caracteres).

#### 2.4. Configurar Permissões

Via SSH ou Terminal do cPanel:
```bash
cd /home/seu_usuario/public_html/ordine/api
chmod 644 .env
chmod 755 public
```

### 3. Configurar o Frontend React

#### 3.1. Build Local do Frontend

No seu computador, na pasta do projeto:

```bash
# Instalar dependências
npm install

# Fazer o build de produção
npm run build
```

Isso gerará a pasta `dist/` com os arquivos estáticos.

#### 3.2. Configurar Base Path (se necessário)

Se o frontend estará em um subdiretório (ex: `/ordine`), edite o arquivo `vite.config.ts` antes do build:

```typescript
export default defineConfig(({ mode }) => ({
  base: '/ordine/',  // Adicione esta linha
  server: {
    // ... resto da configuração
  },
  // ...
}));
```

Depois, rode o build novamente.

#### 3.3. Upload do Frontend

**Estrutura no servidor:**
```
public_html/
└── ordine/         # Frontend aqui
    ├── index.html
    ├── assets/
    └── api/        # Backend está aqui
```

1. Acesse o Gerenciador de Arquivos do cPanel
2. Navegue até `public_html/ordine/`
3. Faça upload de **todo o conteúdo da pasta `dist/`** (não a pasta, mas o conteúdo)
4. Deve ficar:
   - `public_html/ordine/index.html`
   - `public_html/ordine/assets/`
   - etc.

### 4. Configurar .htaccess

#### 4.1. .htaccess do Frontend

Crie em `public_html/ordine/.htaccess`:

```apache
<IfModule mod_rewrite.c>
  RewriteEngine On
  RewriteBase /ordine/
  
  # API requests
  RewriteRule ^api/(.*)$ api/public/index.php [L]
  
  # Frontend SPA
  RewriteCond %{REQUEST_FILENAME} !-f
  RewriteCond %{REQUEST_FILENAME} !-d
  RewriteRule . /ordine/index.html [L]
</IfModule>

# Compressão
<IfModule mod_deflate.c>
  AddOutputFilterByType DEFLATE text/html text/plain text/xml text/css text/javascript application/javascript
</IfModule>

# Cache
<IfModule mod_expires.c>
  ExpiresActive On
  ExpiresByType image/jpg "access plus 1 year"
  ExpiresByType image/jpeg "access plus 1 year"
  ExpiresByType image/gif "access plus 1 year"
  ExpiresByType image/png "access plus 1 year"
  ExpiresByType image/svg+xml "access plus 1 year"
  ExpiresByType text/css "access plus 1 month"
  ExpiresByType application/javascript "access plus 1 month"
</IfModule>
```

#### 4.2. .htaccess da API

Crie em `public_html/ordine/api/public/.htaccess`:

```apache
<IfModule mod_rewrite.c>
  RewriteEngine On
  
  # Redirecionar para index.php
  RewriteCond %{REQUEST_FILENAME} !-f
  RewriteCond %{REQUEST_FILENAME} !-d
  RewriteRule ^ index.php [QSA,L]
</IfModule>

# Segurança
<Files .env>
  Order allow,deny
  Deny from all
</Files>
```

### 5. Configurar PHP (se necessário)

Se precisar ajustar configurações PHP:

1. No cPanel, vá em **Select PHP Version** ou **MultiPHP Manager**
2. Selecione PHP 8.1 ou superior
3. Ative as extensões:
   - pdo
   - pdo_mysql
   - json
   - openssl
   - mbstring

Ou crie um arquivo `php.ini` ou `.user.ini` em `public_html/ordine/api/`:

```ini
max_execution_time = 300
memory_limit = 256M
upload_max_filesize = 10M
post_max_size = 10M
```

### 6. Testar a Instalação

#### 6.1. Testar o Backend

Abra no navegador:
```
https://karinabotti.com.br/ordine/api/health
```

Deve retornar:
```json
{
  "success": true,
  "data": {
    "status": "ok",
    "timestamp": "2025-01-15 10:30:00"
  }
}
```

#### 6.2. Testar o Login

Via curl ou Postman:
```bash
curl -X POST https://karinabotti.com.br/ordine/api/login \
  -H "Content-Type: application/json" \
  -d '{"email":"admin@ordine.com","senha":"admin123"}'
```

Deve retornar um token JWT.

#### 6.3. Testar o Frontend

Acesse:
```
https://karinabotti.com.br/ordine
```

Você deve ver a tela de login. Use:
- **Email:** admin@ordine.com
- **Senha:** admin123

### 7. Configurar HTTPS/SSL

⚠️ **Muito Importante para Segurança!**

1. No cPanel, vá em **SSL/TLS Status**
2. Clique em **AutoSSL** ou use **Let's Encrypt**
3. Aguarde a instalação do certificado
4. Verifique se `https://` está funcionando

Se necessário, force HTTPS adicionando no `.htaccess` principal:

```apache
RewriteEngine On
RewriteCond %{HTTPS} off
RewriteRule ^(.*)$ https://%{HTTP_HOST}%{REQUEST_URI} [L,R=301]
```

### 8. Configurar Cron Jobs (Opcional)

Para tarefas agendadas como lembretes automáticos:

1. No cPanel, acesse **Cron Jobs**
2. Adicione um novo cron:

**Exemplo: Enviar lembretes diários às 8h**
```
0 8 * * * php /home/seu_usuario/public_html/ordine/api/scripts/enviar_lembretes.php
```

**Exemplo: Limpeza de logs semanalmente**
```
0 3 * * 0 php /home/seu_usuario/public_html/ordine/api/scripts/limpar_logs.php
```

### 9. Backup e Segurança

#### 9.1. Configurar Backups Automáticos

1. No cPanel, configure **Backup Wizard**
2. Agende backups diários ou semanais

#### 9.2. Segurança Adicional

**Proteger o arquivo .env:**
```apache
# Adicionar no .htaccess
<Files .env>
  Order allow,deny
  Deny from all
</Files>
```

**Desabilitar listagem de diretórios:**
```apache
Options -Indexes
```

### 10. Atualizar a API Base no Frontend

Se necessário, edite o arquivo de configuração da API no frontend.

Crie `src/lib/api.ts`:
```typescript
export const API_BASE_URL = 'https://karinabotti.com.br/ordine/api';
```

E use em todos os lugares que fazem requisições à API.

## 📝 Checklist Final

- [ ] Banco de dados criado e schema importado
- [ ] Arquivos backend enviados
- [ ] Dependências PHP instaladas (vendor/)
- [ ] Arquivo .env configurado com credenciais corretas
- [ ] Frontend buildado e enviado
- [ ] Arquivos .htaccess configurados
- [ ] Endpoint /api/health funcionando
- [ ] Login funcionando
- [ ] SSL/HTTPS configurado
- [ ] Permissões de arquivos corretas
- [ ] Backup configurado

## 🐛 Solução de Problemas Comuns

### Erro 500 na API

1. Verifique os logs de erro do PHP no cPanel (Error Log)
2. Verifique se o .env está configurado corretamente
3. Verifique permissões dos arquivos
4. Ative o modo debug temporariamente: `APP_DEBUG=true` no .env

### Erro de Conexão ao Banco

1. Confirme que as credenciais no .env estão corretas
2. Teste a conexão via phpMyAdmin
3. Verifique se o usuário tem permissões no banco

### Frontend não carrega

1. Verifique se o arquivo .htaccess está presente
2. Confirme que mod_rewrite está ativado no Apache
3. Limpe o cache do navegador

### CORS Errors

Se aparecerem erros de CORS no console do navegador:

1. Verifique os headers no `index.php` do backend
2. Adicione domínios específicos se necessário:
```php
header('Access-Control-Allow-Origin: https://karinabotti.com.br');
```

## 📞 Suporte

Para mais informações ou problemas:
1. Verifique os logs de erro do PHP
2. Consulte a documentação do cPanel
3. Contate o suporte da hospedagem se necessário

## 🔐 Segurança Pós-Deploy

1. **Mude as senhas padrão** dos usuários demo
2. **Proteja o .env** (já configurado no .htaccess)
3. **Ative HTTPS** (SSL)
4. **Monitore os logs** regularmente
5. **Faça backups** frequentes
6. **Mantenha o PHP atualizado**

---

**Pronto! Seu sistema Ordine está no ar! 🎉**

Acesse: `https://karinabotti.com.br/ordine` e faça login com:
- Email: admin@ordine.com
- Senha: admin123

**Não esqueça de trocar essa senha após o primeiro login!**
