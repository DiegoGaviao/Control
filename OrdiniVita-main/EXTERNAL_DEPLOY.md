# 🚀 Guia de Deploy Externo - Ordine

## Resumo Executivo

Este guia documenta o processo completo de deploy do Ordine em servidores externos (cPanel/Apache), incluindo configurações específicas para o domínio `dhawk.com.br/projetos/ordini-app`.

## 📋 Checklist Pré-Deploy

- [ ] Acesso ao cPanel/FTP
- [ ] Domínio configurado e funcionando
- [ ] Node.js 18+ instalado (localmente para build)
- [ ] Variáveis de ambiente configuradas
- [ ] Integrações configuradas (Resend, Google OAuth, Mercado Pago)

## 🔧 Configurações Automáticas

### 1. Base Path Dinâmico

O `vite.config.ts` foi configurado para usar base path relativo em produção:

```typescript
// Base path: './' para produção externa, '/' para desenvolvimento
const base = mode === 'production' ? './' : '/';
```

**Vantagens:**
- ✅ Funciona em qualquer subdiretório
- ✅ Não requer alterações manuais
- ✅ Assets carregam corretamente

### 2. HashRouter em Produção

O `App.tsx` usa HashRouter automaticamente em produção:

```typescript
// Use HashRouter em produção, BrowserRouter em desenvolvimento
const Router = import.meta.env.PROD ? HashRouter : BrowserRouter;
```

**Vantagens:**
- ✅ Não precisa de configuração de servidor complexa
- ✅ Rotas funcionam sem rewrite rules
- ✅ URLs ficam como: `/#/dashboard`, `/#/pacientes`

### 3. Arquivo `_redirects` Removido

O arquivo `public/_redirects` (específico do Netlify/Vercel) foi removido para evitar conflitos.

## 🛠️ Processo de Build e Deploy

### Passo 1: Configurar Variáveis de Ambiente

Crie `.env` na raiz do projeto:

```env
# Supabase (Lovable Cloud)
VITE_SUPABASE_URL=https://qkfailamlwkbljzoawhi.supabase.co
VITE_SUPABASE_ANON_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
VITE_SITE_URL=https://dhawk.com.br

# Integrações
RESEND_API_KEY=re_xxxxx
MP_ACCESS_TOKEN=APP_USR-xxxxx
MP_WEBHOOK_SECRET=seu-webhook-secret-unico
```

### Passo 2: Build Local

```bash
# Instalar dependências
npm install

# Gerar build de produção
npm run build
```

Após o build, a pasta `dist/` conterá:
```
dist/
├── index.html        # Ponto de entrada
├── assets/           # JS/CSS minificados
│   ├── index-abc123.js
│   └── index-xyz789.css
└── favicon.ico
```

### Passo 3: Upload via FTP

Estrutura no servidor:
```
public_html/
└── projetos/
    └── ordini-app/
        ├── index.html
        ├── assets/
        ├── favicon.ico
        └── .htaccess
```

**Ferramentas recomendadas:**
- FileZilla (FTP/SFTP)
- WinSCP (Windows)
- Cyberduck (macOS)

### Passo 4: Configurar .htaccess

Crie `/public_html/projetos/ordini-app/.htaccess`:

```apache
# =======================
# ORDINE - CONFIGURAÇÃO
# =======================

<IfModule mod_rewrite.c>
  RewriteEngine On
  RewriteBase /projetos/ordini-app/

  # Serve arquivos existentes diretamente
  RewriteCond %{REQUEST_FILENAME} !-f
  RewriteCond %{REQUEST_FILENAME} !-d
  
  # Redireciona tudo para index.html (HashRouter)
  RewriteRule . /projetos/ordini-app/index.html [L]
</IfModule>

# =======================
# PERFORMANCE
# =======================

# Compressão Gzip
<IfModule mod_deflate.c>
  AddOutputFilterByType DEFLATE text/html text/plain text/xml
  AddOutputFilterByType DEFLATE text/css text/javascript
  AddOutputFilterByType DEFLATE application/javascript application/json
  AddOutputFilterByType DEFLATE image/svg+xml
</IfModule>

# Cache de Assets
<IfModule mod_expires.c>
  ExpiresActive On
  
  # Imagens
  ExpiresByType image/jpg "access plus 1 year"
  ExpiresByType image/jpeg "access plus 1 year"
  ExpiresByType image/png "access plus 1 year"
  ExpiresByType image/gif "access plus 1 year"
  ExpiresByType image/webp "access plus 1 year"
  ExpiresByType image/svg+xml "access plus 1 year"
  ExpiresByType image/x-icon "access plus 1 year"
  
  # CSS e JavaScript
  ExpiresByType text/css "access plus 1 month"
  ExpiresByType application/javascript "access plus 1 month"
  
  # Fontes
  ExpiresByType font/woff2 "access plus 1 year"
  ExpiresByType font/woff "access plus 1 year"
  ExpiresByType font/ttf "access plus 1 year"
  ExpiresByType application/font-woff "access plus 1 year"
  
  # HTML
  ExpiresByType text/html "access plus 0 seconds"
</IfModule>

# =======================
# SEGURANÇA
# =======================

# Bloquear acesso a arquivos sensíveis
<FilesMatch "\.(env|json|lock|md|sql)$">
  Order allow,deny
  Deny from all
</FilesMatch>

# Prevenir listagem de diretórios
Options -Indexes

# Proteção XSS
<IfModule mod_headers.c>
  Header set X-XSS-Protection "1; mode=block"
  Header set X-Content-Type-Options "nosniff"
  Header set X-Frame-Options "SAMEORIGIN"
  Header set Referrer-Policy "strict-origin-when-cross-origin"
</IfModule>

# Força HTTPS (recomendado)
# <IfModule mod_rewrite.c>
#   RewriteCond %{HTTPS} off
#   RewriteRule ^(.*)$ https://%{HTTP_HOST}%{REQUEST_URI} [L,R=301]
# </IfModule>
```

## 🔗 Configuração de Integrações

### Resend (Email)

1. **Adicionar Domínio**
   - Acesse: https://resend.com/domains
   - Adicione: `dhawk.com.br`

2. **Configurar DNS**
   ```
   Tipo: TXT
   Nome: @
   Valor: v=DKIM1; k=rsa; p=MIGf...
   
   Tipo: TXT
   Nome: _dmarc
   Valor: v=DMARC1; p=none
   
   Tipo: MX
   Nome: @
   Prioridade: 10
   Valor: feedback-smtp.us-east-1.amazonses.com
   ```

3. **Verificar Status**
   - Aguardar propagação DNS (até 48h)
   - Status "Verified" no painel Resend

### Google OAuth

1. **Google Cloud Console**
   - Projeto: Ordine
   - APIs & Services → Credentials

2. **OAuth 2.0 Client ID**
   ```
   Application Type: Web Application
   
   Authorized JavaScript origins:
   - https://dhawk.com.br
   - https://qkfailamlwkbljzoawhi.supabase.co
   
   Authorized redirect URIs:
   - https://dhawk.com.br/projetos/ordini-app/#/auth/callback
   - https://qkfailamlwkbljzoawhi.supabase.co/auth/v1/callback
   ```

3. **Supabase Configuration**
   - Lovable Cloud → Authentication → Providers
   - Enable Google
   - Client ID: `xxx.apps.googleusercontent.com`
   - Client Secret: `GOCSPX-xxx`

### Mercado Pago

1. **Criar Aplicação**
   - Dashboard: https://www.mercadopago.com.br/developers
   - Suas Integrações → Nova Aplicação
   - Nome: Ordine

2. **Configurar Webhook**
   ```
   URL: https://qkfailamlwkbljzoawhi.supabase.co/functions/v1/mp_webhook
   
   Eventos:
   - payment
   
   Custom Headers:
   X-Webhook-Secret: gere-um-secret-seguro-aqui
   ```

3. **Obter Credenciais**
   - Credenciais de Produção
   - Access Token: `APP_USR-xxx`
   - Public Key: `APP_USR-xxx` (para frontend, se necessário)

4. **Configurar no Sistema**
   - Acessar: `/#/configuracoes/pagamento`
   - Habilitar Mercado Pago
   - Inserir Access Token
   - Salvar configurações

### Supabase (Lovable Cloud)

1. **Site URL**
   ```
   https://dhawk.com.br
   ```

2. **Redirect URLs**
   ```
   https://dhawk.com.br/projetos/ordini-app/#/dashboard
   https://dhawk.com.br/projetos/ordini-app/#/auth/callback
   https://dhawk.com.br/projetos/ordini-app/#/onboarding/complete
   ```

3. **Email Templates**
   - Confirm Signup: Customizar com logo Ordine
   - Reset Password: Ajustar URLs para domínio correto

## ✅ Verificação Pós-Deploy

### Checklist de Testes

- [ ] **Acesso à Aplicação**
  - URL funciona: `https://dhawk.com.br/projetos/ordini-app/`
  - Sem erros 404 na navegação
  - Assets carregam corretamente

- [ ] **Autenticação**
  - Login com email/senha
  - Login com Google OAuth
  - Logout funciona
  - Redirecionamentos corretos

- [ ] **Funcionalidades**
  - Criar paciente
  - Agendar sessão
  - Registrar pagamento
  - Checkout Mercado Pago

- [ ] **Emails**
  - Convites de terapeuta
  - Confirmação de email
  - Reset de senha

- [ ] **Pagamentos**
  - Gerar checkout PIX
  - Gerar checkout Cartão
  - Webhook atualiza status
  - Histórico de pagamentos

### Ferramentas de Debug

1. **Console do Navegador**
   ```
   F12 → Console
   Verificar erros de rede, JavaScript
   ```

2. **Lovable Cloud Logs**
   ```
   Functions → mp_checkout → Logs
   Functions → mp_webhook → Logs
   ```

3. **Network Inspector**
   ```
   F12 → Network
   Verificar chamadas API, status codes
   ```

## 🐛 Troubleshooting Comum

### Assets não carregam (404)

**Problema**: Arquivos CSS/JS retornam 404

**Solução**:
```bash
# Verificar base path no vite.config.ts
base = mode === 'production' ? './' : '/'

# Rebuild
npm run build
```

### Rotas retornam 404

**Problema**: URLs como `/dashboard` não funcionam

**Solução**: HashRouter já está configurado. URLs devem ser `/#/dashboard`

### Login não funciona

**Problema**: Erro "Invalid redirect URL"

**Solução**:
1. Verificar `VITE_SITE_URL` no `.env`
2. Adicionar redirect URL no Lovable Cloud
3. Verificar Google OAuth redirect URIs

### Checkout não abre

**Problema**: Botão "Checkout" não faz nada

**Solução**:
1. Verificar logs: `mp_checkout` function
2. Confirmar `MP_ACCESS_TOKEN` configurado
3. Testar em modo sandbox primeiro

### Webhook não atualiza

**Problema**: Pagamento aprovado no MP mas não atualiza sistema

**Solução**:
1. Verificar logs: `mp_webhook` function
2. Confirmar `MP_WEBHOOK_SECRET` configurado
3. Testar webhook manualmente:
```bash
curl -X POST https://qkfailamlwkbljzoawhi.supabase.co/functions/v1/mp_webhook \
  -H "Content-Type: application/json" \
  -H "X-Webhook-Secret: seu-secret" \
  -d '{"data":{"id":"123456"}}'
```

## 📊 Monitoramento

### Logs de Edge Functions

Acessar via Lovable Cloud:
```
Functions → <nome-da-função> → Logs
```

Monitorar:
- `mp_checkout`: Criação de preferências
- `mp_webhook`: Notificações de pagamento
- `send-invitation`: Envio de convites

### Métricas Importantes

- Taxa de conversão de checkout
- Tempo médio de resposta das Edge Functions
- Erros de webhook (retries)
- Taxa de sucesso de envio de emails

## 🔄 Atualizações Futuras

Para atualizar a aplicação em produção:

```bash
# 1. Pull das últimas mudanças
git pull origin main

# 2. Instalar novas dependências
npm install

# 3. Build de produção
npm run build

# 4. Upload apenas dos arquivos modificados
# Via FTP: Somente pasta dist/

# 5. Limpar cache do navegador
# Ctrl+F5 (Windows) / Cmd+Shift+R (macOS)
```

## 📞 Suporte Técnico

### Contatos
- Email: suporte@dhawk.com.br
- GitHub Issues: https://github.com/seu-repo/ordine/issues

### Recursos Úteis
- [Documentação Supabase](https://supabase.com/docs)
- [Mercado Pago Developers](https://www.mercadopago.com.br/developers)
- [Resend Docs](https://resend.com/docs)
- [Google Cloud Console](https://console.cloud.google.com)

---

<div align="center">

**Deploy Guide - Ordine**

Última atualização: 2025-01-29

</div>
