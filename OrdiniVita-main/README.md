# Ordine - Sistema de Gestão para Clínicas

<div align="center">

![Ordine](https://img.shields.io/badge/Ordine-Sistema%20de%20Gestão-blue?style=for-the-badge)
![React](https://img.shields.io/badge/React-18+-61DAFB?style=for-the-badge&logo=react&logoColor=black)
![Supabase](https://img.shields.io/badge/Supabase-Backend-3ECF8E?style=for-the-badge&logo=supabase&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-5.0+-3178C6?style=for-the-badge&logo=typescript&logoColor=white)

Sistema completo de agendamento, gestão de pacientes e controle financeiro para clínicas e terapeutas.

</div>

## 📋 Sobre o Projeto

O **Ordine** é um sistema web completo desenvolvido para facilitar a gestão de clínicas de psicologia, consultórios particulares e espaços terapêuticos. Com interface moderna e intuitiva, permite gerenciar agendamentos, pacientes, terapeutas e finanças de forma integrada.

## ✨ Funcionalidades Principais

### 🗓️ Agendamento
- Calendário visual interativo
- Agendamento por terapeuta
- Confirmação e cancelamento de sessões
- Notificações e lembretes automatizados
- Visualização por dia, semana e mês

### 👥 Gestão de Pacientes
- Cadastro completo de pacientes
- Histórico de atendimentos
- Controle de pacotes e sessões
- Prontuário eletrônico
- Análise clínica com IA

### 💳 Sistema de Pagamentos
- **Checkout Integrado** - Mercado Pago (PIX + Cartão)
- Webhooks automáticos para confirmação
- Controle de pagamentos parciais
- Histórico detalhado de transações
- Múltiplas formas de pagamento

### 📊 Dashboard e Relatórios
- Visão geral da clínica
- Métricas e KPIs em tempo real
- Relatórios exportáveis
- Gráficos de performance

### ⚙️ Configurações
- Gestão de planos de assinatura
- Templates de email personalizáveis
- Configuração de gateways de pagamento
- Gerenciamento de terapeutas

## 🏗️ Estrutura do Projeto

```
ordine/
├── src/
│   ├── components/           # Componentes React reutilizáveis
│   │   ├── admin/           # Componentes administrativos
│   │   ├── agenda/          # Componentes de agendamento
│   │   ├── layout/          # Layout e sidebar
│   │   ├── onboarding/      # Tour guiado
│   │   ├── payments/        # Sistema de pagamentos
│   │   ├── patient/         # Gestão de pacientes
│   │   └── ui/              # Componentes shadcn/ui
│   ├── hooks/               # Custom React hooks
│   ├── lib/                 # Utilitários e helpers
│   ├── pages/               # Páginas da aplicação
│   └── integrations/        # Integrações (Supabase)
├── supabase/
│   ├── functions/           # Edge Functions
│   │   ├── mp_checkout/    # Checkout Mercado Pago
│   │   ├── mp_webhook/     # Webhook Mercado Pago
│   │   ├── send-invitation/ # Envio de convites
│   │   └── ...
│   └── migrations/          # Migrações do banco
├── public/                  # Arquivos estáticos
└── dist/                    # Build de produção
```

## 🚀 Deploy em Servidor Externo (cPanel/Apache)

### Pré-requisitos
- cPanel ou servidor com Apache
- Domínio configurado
- Node.js 18+ (para build local)
- Acesso SSH (opcional, mas recomendado)

### 1. Configuração de Variáveis de Ambiente

Crie um arquivo `.env` na raiz do projeto com:

```env
# Supabase (Lovable Cloud)
VITE_SUPABASE_URL=https://seu-projeto.supabase.co
VITE_SUPABASE_ANON_KEY=sua-chave-anon
VITE_SITE_URL=https://dhawk.com.br/projetos/ordini-app

# Integrações
RESEND_API_KEY=re_xxxxx
MP_ACCESS_TOKEN=APP_USR-xxxxx
MP_WEBHOOK_SECRET=seu-webhook-secret
```

### 2. Build do Projeto

```bash
# Instalar dependências
npm install

# Gerar build de produção
npm run build
```

O build será gerado na pasta `dist/` com:
- Base path relativo (`./`) configurado automaticamente
- HashRouter para funcionamento sem servidor
- Assets otimizados e comprimidos

### 3. Upload para Servidor

Via FTP/SFTP, faça upload da pasta `dist/` para:
```
public_html/projetos/ordini-app/
```

### 4. Configuração do Apache

Crie `.htaccess` na raiz do diretório:

```apache
# Ordine - HashRouter Configuration
<IfModule mod_rewrite.c>
  RewriteEngine On
  RewriteBase /projetos/ordini-app/

  # Serve arquivos existentes
  RewriteCond %{REQUEST_FILENAME} !-f
  RewriteCond %{REQUEST_FILENAME} !-d
  
  # Redireciona tudo para index.html
  RewriteRule . /projetos/ordini-app/index.html [L]
</IfModule>

# Compressão Gzip
<IfModule mod_deflate.c>
  AddOutputFilterByType DEFLATE text/html text/plain text/xml text/css text/javascript application/javascript application/json
</IfModule>

# Cache de assets estáticos
<IfModule mod_expires.c>
  ExpiresActive On
  ExpiresByType image/jpg "access plus 1 year"
  ExpiresByType image/jpeg "access plus 1 year"
  ExpiresByType image/png "access plus 1 year"
  ExpiresByType image/svg+xml "access plus 1 year"
  ExpiresByType text/css "access plus 1 month"
  ExpiresByType application/javascript "access plus 1 month"
  ExpiresByType application/woff2 "access plus 1 year"
</IfModule>

# Segurança
<FilesMatch "\.(env|json|lock)$">
  Order allow,deny
  Deny from all
</FilesMatch>
```

### 5. Configurações de Integrações

#### Resend (Email)
1. Acesse [resend.com](https://resend.com)
2. Adicione `dhawk.com.br` como domínio verificado
3. Configure registros DNS:
   - TXT para verificação
   - MX para envio
4. Copie a API key para `.env`

#### Google OAuth
1. Console Google Cloud → Credenciais
2. **JavaScript Origins Autorizados**:
   - `https://dhawk.com.br`
3. **URLs de Redirecionamento**:
   - `https://dhawk.com.br/projetos/ordini-app/#/auth/callback`
   - `https://seu-projeto.supabase.co/auth/v1/callback`

#### Mercado Pago
1. Dashboard Mercado Pago → Suas Integrações
2. Configure **Webhook URL**:
   ```
   https://seu-projeto.supabase.co/functions/v1/mp_webhook
   ```
3. Eventos para notificar:
   - `payment`
4. Header customizado:
   ```
   X-Webhook-Secret: seu-webhook-secret
   ```

### 6. Configuração Supabase

No painel do Lovable Cloud:

1. **Site URL**: `https://dhawk.com.br`
2. **Redirect URLs**:
   - `https://dhawk.com.br/projetos/ordini-app/#/auth/callback`
   - `https://dhawk.com.br/projetos/ordini-app/#/dashboard`

## 🛠️ Desenvolvimento Local

```bash
# Instalar dependências
npm install

# Iniciar servidor de desenvolvimento
npm run dev

# Acesse: http://localhost:8080
```

## 🔐 Variáveis de Ambiente

| Variável | Descrição | Obrigatória |
|----------|-----------|-------------|
| `VITE_SUPABASE_URL` | URL do projeto Supabase | ✅ |
| `VITE_SUPABASE_ANON_KEY` | Chave anônima Supabase | ✅ |
| `VITE_SITE_URL` | URL do site em produção | ✅ |
| `RESEND_API_KEY` | API key Resend (emails) | ⚠️ Opcional |
| `MP_ACCESS_TOKEN` | Token Mercado Pago | ⚠️ Opcional |
| `MP_WEBHOOK_SECRET` | Secret webhook MP | ⚠️ Opcional |

## 📚 Documentação Técnica

### Edge Functions

#### `mp_checkout`
Cria sessões de checkout no Mercado Pago.

**Endpoint**: `POST /functions/v1/mp_checkout`

**Body**:
```json
{
  "type": "session" | "package" | "subscription",
  "amount": 150.00,
  "description": "Pagamento - João Silva",
  "payment_id": "uuid"
}
```

**Response**:
```json
{
  "init_point": "https://mercadopago.com.br/checkout/...",
  "preference_id": "1234567890",
  "status": "ok"
}
```

#### `mp_webhook`
Recebe notificações de pagamento do Mercado Pago.

**Endpoint**: `POST /functions/v1/mp_webhook`

**Headers**:
```
X-Webhook-Secret: seu-webhook-secret
```

Atualiza automaticamente o status dos pagamentos no banco.

### Banco de Dados

Principais tabelas:
- `therapists` - Dados dos terapeutas
- `patients` - Cadastro de pacientes
- `sessions` - Sessões agendadas
- `payments` - Controle de pagamentos
- `packages` - Pacotes de sessões
- `subscriptions` - Assinaturas de planos
- `user_roles` - Permissões (admin/therapist)

## 🔒 Segurança

- ✅ Row Level Security (RLS) em todas as tabelas
- ✅ Autenticação JWT com Supabase
- ✅ Webhooks assinados (Mercado Pago)
- ✅ Validação de inputs
- ✅ HTTPS obrigatório em produção
- ✅ Secrets gerenciados via Supabase

## 🐛 Troubleshooting

### Build não funciona
```bash
# Limpar cache e reinstalar
rm -rf node_modules package-lock.json dist
npm install
npm run build
```

### Rotas não funcionam (404)
- Verifique se o `.htaccess` está na raiz correta
- Confirme que `RewriteBase` está correto

### Pagamentos não atualizam
- Verifique logs da Edge Function `mp_webhook`
- Confirme que o webhook está configurado no MP
- Teste o secret header

### Emails não enviam
- Verifique domínio verificado no Resend
- Confirme registros DNS (TXT, MX)
- Veja logs da função `send-invitation`

## 📞 Suporte

Para questões técnicas:
- Edge Function Logs: Lovable Cloud → Functions
- Database Logs: Lovable Cloud → Database
- [Documentação Supabase](https://supabase.com/docs)
- [Documentação Mercado Pago](https://www.mercadopago.com.br/developers)

---

<div align="center">

**Ordine** - Gestão Simplificada para Clínicas

Desenvolvido com ❤️ usando React + Supabase + Lovable Cloud

[Demo](https://dhawk.com.br/projetos/ordini-app) • [Documentação](BACKEND_API.md) • [Deploy](DEPLOY_INSTRUCTIONS.md)

</div>
