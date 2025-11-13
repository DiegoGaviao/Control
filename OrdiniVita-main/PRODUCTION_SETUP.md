# 🚀 Guia de Configuração para Produção - Ordine

## 📋 Checklist Geral

- [ ] 1. Configurar secrets no Lovable Cloud
- [ ] 2. Configurar Resend.com e verificar domínio
- [ ] 3. Configurar Mercado Pago e webhook
- [ ] 4. Criar primeiro usuário admin
- [ ] 5. Testar fluxo completo (gratuito)
- [ ] 6. Testar fluxo completo (pago com sandbox)
- [ ] 7. Validar emails
- [ ] 8. Deploy final

---

## 1️⃣ CONFIGURAR SECRETS NO LOVABLE CLOUD

### 1.1 Acessar Painel de Secrets

1. Clique no botão **"View Backend"** no topo da interface
2. Vá em **Settings → Secrets**
3. Adicione os seguintes secrets:

### 1.2 Secrets Necessários

| Secret Name | Onde Obter | Exemplo | Obrigatório |
|-------------|-----------|---------|-------------|
| `RESEND_API_KEY` | [resend.com/api-keys](https://resend.com/api-keys) | `re_123abc...` | ✅ Sim |
| `MP_ACCESS_TOKEN` | Dashboard Mercado Pago → Credenciais | `APP_USR-123...` | ✅ Sim (para pagos) |
| `MP_WEBHOOK_SECRET` | Você cria (senha forte) | `webhook_secret_2024` | ✅ Sim |
| `VITE_SITE_URL` | URL da sua aplicação | `https://ordine.lovable.app` | ✅ Sim |

**⚠️ IMPORTANTE:** 
- `MP_WEBHOOK_SECRET` você mesmo cria - escolha uma senha forte e guarde
- `VITE_SITE_URL` deve ser a URL da sua aplicação publicada

### 1.3 Como Adicionar Secrets

```bash
# No painel Lovable Cloud → Settings → Secrets
# Clique em "Add Secret"
# Nome: RESEND_API_KEY
# Valor: [cole sua key do Resend]
# Salvar

# Repita para cada secret acima
```

---

## 2️⃣ CONFIGURAR RESEND.COM

### 2.1 Criar Conta e Obter API Key

1. Acesse [resend.com](https://resend.com) e crie uma conta
2. Vá em **API Keys** → **Create API Key**
3. Nome: `Ordine Production`
4. Copie a chave gerada (começa com `re_`)

### 2.2 Verificar Domínio de Email

**Opção A: Usar domínio Resend (Teste)**
- Emails serão enviados de: `onboarding@resend.dev`
- ✅ Funciona imediatamente
- ❌ Não é profissional

**Opção B: Usar seu domínio (Recomendado)**

1. Vá em [resend.com/domains](https://resend.com/domains)
2. Clique em **Add Domain**
3. Digite seu domínio: `seudominio.com`
4. Adicione os registros DNS (MX, TXT, CNAME) no seu provedor:
   - **Cloudflare:** DNS → Records
   - **GoDaddy:** DNS Management
   - **Registro.br:** Gerenciar DNS

5. Aguarde verificação (pode levar até 24h)

### 2.3 Atualizar Templates de Email

Após verificar domínio, atualize a edge function:

```typescript
// supabase/functions/send-invitation/index.ts
// Linha ~84: Alterar o "from"
from: "Ordine <onboarding@seudominio.com>", // ← Seu domínio verificado
```

---

## 3️⃣ CONFIGURAR MERCADO PAGO

### 3.1 Obter Credenciais

**Ambiente de Teste (Sandbox):**

1. Acesse [developers.mercadopago.com](https://developers.mercadopago.com.br/)
2. Faça login
3. Vá em **Suas integrações** → **Credenciais**
4. Aba **Teste**:
   - Copie **Access Token** (começa com `TEST-`)

**Ambiente de Produção:**

1. Mesma página de credenciais
2. Aba **Produção**:
   - Copie **Access Token** (começa com `APP_USR-`)

### 3.2 Configurar Webhook no Mercado Pago

**URL do Webhook:**
```
https://qkfailamlwkbljzoawhi.supabase.co/functions/v1/mp_webhook
```

**⚠️ IMPORTANTE:** Substitua `qkfailamlwkbljzoawhi` pelo ID do seu projeto Supabase.

**Passo a Passo:**

1. Acesse [mercadopago.com.br/developers](https://www.mercadopago.com.br/developers/panel)
2. Vá em **Webhooks** (menu lateral)
3. Clique em **Criar webhook**
4. Preencha:
   - **Nome:** `Ordine Webhook`
   - **URL:** (cole a URL acima)
   - **Eventos:** Marque **Pagamentos**
   - **Header de autenticação:**
     - Key: `Authorization`
     - Value: `Bearer webhook_secret_2024` (use seu `MP_WEBHOOK_SECRET`)
5. Salvar

### 3.3 Testar Webhook

```bash
# O Mercado Pago vai enviar um POST de teste
# Verifique os logs da edge function:
# Lovable Cloud → Backend → Functions → mp_webhook → Logs
```

---

## 4️⃣ CRIAR PRIMEIRO USUÁRIO ADMIN

### 4.1 Opção A: Via Interface (Recomendado)

**Passo 1: Fazer signup normal**
1. Acesse sua aplicação: `/auth`
2. Faça login com Google ou Magic Link
3. Anote o **email** usado

**Passo 2: Adicionar role via SQL**
1. Acesse **Lovable Cloud → Backend → SQL Editor**
2. Execute o seguinte SQL (substitua o email):

```sql
-- Encontrar o user_id pelo email
SELECT id, email FROM auth.users WHERE email = 'seu@email.com';

-- Copie o ID retornado e use abaixo:
INSERT INTO public.user_roles (user_id, role)
VALUES ('COLE_O_USER_ID_AQUI', 'superuser');

-- Verificar
SELECT u.email, ur.role 
FROM auth.users u
JOIN public.user_roles ur ON ur.user_id = u.id
WHERE u.email = 'seu@email.com';
```

**Passo 3: Recarregar aplicação**
- Faça logout
- Faça login novamente
- Agora você terá acesso ao menu **Admin**

### 4.2 Opção B: Script Completo

```sql
-- ============================================
-- CRIAR PRIMEIRO ADMIN - SCRIPT COMPLETO
-- ============================================

-- 1. Fazer signup primeiro via interface (/auth)
-- 2. Depois executar este script com seu email

DO $$
DECLARE
  v_user_id UUID;
  v_therapist_id UUID;
  v_email TEXT := 'seu@email.com'; -- ← ALTERE AQUI
BEGIN
  -- Buscar user_id
  SELECT id INTO v_user_id 
  FROM auth.users 
  WHERE email = v_email;

  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'Usuário não encontrado. Faça signup primeiro!';
  END IF;

  -- Criar terapeuta para o admin
  INSERT INTO public.therapists (
    name, 
    email, 
    active,
    email_reminder_template,
    email_payment_template
  ) VALUES (
    'Admin',
    v_email,
    true,
    'Template padrão de lembrete',
    'Template padrão de pagamento'
  ) RETURNING id INTO v_therapist_id;

  -- Criar profile
  INSERT INTO public.profiles (user_id, therapist_id)
  VALUES (v_user_id, v_therapist_id)
  ON CONFLICT (user_id) DO NOTHING;

  -- Criar role superuser
  INSERT INTO public.user_roles (user_id, role)
  VALUES (v_user_id, 'superuser')
  ON CONFLICT (user_id, role) DO NOTHING;

  -- Criar role therapist
  INSERT INTO public.user_roles (user_id, role)
  VALUES (v_user_id, 'therapist')
  ON CONFLICT (user_id, role) DO NOTHING;

  RAISE NOTICE 'Admin criado com sucesso!';
  RAISE NOTICE 'User ID: %', v_user_id;
  RAISE NOTICE 'Therapist ID: %', v_therapist_id;
END $$;

-- Verificar resultado
SELECT 
  u.email,
  ur.role,
  p.therapist_id
FROM auth.users u
LEFT JOIN public.user_roles ur ON ur.user_id = u.id
LEFT JOIN public.profiles p ON p.user_id = u.id
WHERE u.email = 'seu@email.com'; -- ← ALTERE AQUI
```

---

## 5️⃣ URLS DE PRODUÇÃO

### 5.1 URLs Importantes

**Frontend (Sua aplicação):**
```
Produção: https://ordine.lovable.app
Ou seu domínio customizado: https://seudominio.com
```

**Backend (Supabase):**
```
API URL: https://qkfailamlwkbljzoawhi.supabase.co
Anon Key: [já configurado automaticamente]
```

**Edge Functions:**
```
send-invitation: https://qkfailamlwkbljzoawhi.supabase.co/functions/v1/send-invitation
mp_checkout: https://qkfailamlwkbljzoawhi.supabase.co/functions/v1/mp_checkout
mp_webhook: https://qkfailamlwkbljzoawhi.supabase.co/functions/v1/mp_webhook
```

### 5.2 Variáveis de Ambiente Usadas

No código, o sistema já usa as variáveis corretas:

```typescript
// Edge Functions usam:
Deno.env.get('SUPABASE_URL')          // ✅ Auto-configurado
Deno.env.get('SUPABASE_ANON_KEY')     // ✅ Auto-configurado
Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') // ✅ Auto-configurado
Deno.env.get('VITE_SITE_URL')         // ⚠️ Você configura
Deno.env.get('RESEND_API_KEY')        // ⚠️ Você configura
Deno.env.get('MP_ACCESS_TOKEN')       // ⚠️ Você configura
Deno.env.get('MP_WEBHOOK_SECRET')     // ⚠️ Você configura

// Frontend usa:
window.location.origin                // ✅ Dinâmico
```

---

## 6️⃣ TESTAR FLUXO END-TO-END

### 6.1 Teste 1: Plano Gratuito ✅

**Objetivo:** Validar que therapist consegue ativar acesso gratuito

**Passo a Passo:**
1. Acesse `/admin` (como superuser)
2. Clique em **Criar e Convidar Terapeuta**
3. Preencha:
   - Nome: `Teste Gratuito`
   - Email: `teste+gratuito@seudominio.com`
   - Plano: **Gratuito**
4. Clique em **Enviar Convite**
5. Verifique o email recebido
6. Clique no link do convite
7. Faça login com Google ou Magic Link
8. Na tela de onboarding, clique **Ativar Acesso Gratuito**
9. ✅ Deve redirecionar para `/dashboard`

**O que validar:**
- ✅ Email foi recebido
- ✅ Link do convite funciona
- ✅ Cadastro foi concluído
- ✅ Acesso liberado instantaneamente
- ✅ Dashboard carrega sem erros

### 6.2 Teste 2: Plano Pago (Sandbox) 💳

**Objetivo:** Validar integração com Mercado Pago

**Pré-requisito:** 
- Use credenciais de **TESTE** do Mercado Pago
- Configure `MP_ACCESS_TOKEN` com token de teste

**Passo a Passo:**
1. Acesse `/admin`
2. Clique em **Criar e Convidar Terapeuta**
3. Preencha:
   - Nome: `Teste Pago`
   - Email: `teste+pago@seudominio.com`
   - Plano: **Starter (R$ 99,90/mês)**
4. Clique em **Enviar Convite**
5. Abra o email e clique no link
6. Faça login
7. Clique em **Pagar com Mercado Pago**
8. ✅ Deve abrir página do Mercado Pago

**Na página do MP (Sandbox):**
9. Use cartão de teste:
   - **Número:** `5031 4332 1540 6351`
   - **CVV:** `123`
   - **Validade:** `11/25`
   - **Nome:** `APRO` (para aprovar)
10. Complete o pagamento
11. ✅ Deve redirecionar para `/dashboard`

**Verificar backend:**
12. Lovable Cloud → Backend → Functions → `mp_webhook` → Logs
13. Deve aparecer:
    ```
    Subscription XXX payment approved, activating
    Subscription activated successfully
    Therapist activated
    ```

**O que validar:**
- ✅ Preference criada no MP
- ✅ Pagamento processado
- ✅ Webhook recebido e processado
- ✅ Subscription ativada
- ✅ Therapist ativado
- ✅ Convite marcado como aceito

### 6.3 Cartões de Teste Mercado Pago

| Resultado | Número | Nome | CVV |
|-----------|--------|------|-----|
| ✅ Aprovado | `5031 4332 1540 6351` | `APRO` | `123` |
| ❌ Recusado | `5031 4332 1540 6351` | `OTHE` | `123` |
| ⏳ Pendente | `5031 4332 1540 6351` | `CONT` | `123` |

**Validade:** Qualquer data futura (ex: `11/25`)

---

## 7️⃣ VERIFICAR EMAILS

### 7.1 Checklist de Email

- [ ] Email de convite está sendo enviado
- [ ] Link do convite funciona
- [ ] Domínio está correto (`@seudominio.com` ou `@resend.dev`)
- [ ] Email não vai para spam
- [ ] Template está formatado corretamente

### 7.2 Testar Email

1. Use seu próprio email para teste
2. Verifique caixa de entrada E spam
3. Clique nos links para validar

**Se email não chegar:**
- Verifique logs: `Backend → Functions → send-invitation → Logs`
- Confirme `RESEND_API_KEY` está correto
- Valide domínio no Resend

---

## 8️⃣ CHECKLIST FINAL PRÉ-PRODUÇÃO

### Antes de publicar:

- [ ] Todos os secrets configurados
- [ ] Resend domain verificado
- [ ] Mercado Pago webhook configurado
- [ ] Primeiro admin criado e testado
- [ ] Fluxo gratuito testado e funcionando
- [ ] Fluxo pago testado em sandbox
- [ ] Emails sendo recebidos corretamente
- [ ] Dashboard carrega sem erros
- [ ] Substituir credenciais de TESTE por PRODUÇÃO no MP
- [ ] Fazer deploy final

### Após publicar:

- [ ] Testar signup de usuário real
- [ ] Testar convite de therapist real
- [ ] Monitorar logs por 24h
- [ ] Validar primeiro pagamento real

---

## 🆘 TROUBLESHOOTING

### Problema: Email não chega

**Solução:**
1. Verifique logs: `Backend → Functions → send-invitation → Logs`
2. Confirme `RESEND_API_KEY` está correto
3. Teste com `curl`:
   ```bash
   curl -X POST https://api.resend.com/emails \
     -H "Authorization: Bearer re_sua_key" \
     -H "Content-Type: application/json" \
     -d '{"from":"onboarding@resend.dev","to":"seu@email.com","subject":"Teste","html":"<p>Teste</p>"}'
   ```

### Problema: Webhook não processa

**Solução:**
1. Verifique logs: `Backend → Functions → mp_webhook → Logs`
2. Confirme URL do webhook está correta
3. Valide `MP_WEBHOOK_SECRET` está igual no MP e no Lovable
4. Teste manualmente:
   ```bash
   curl -X POST https://qkfailamlwkbljzoawhi.supabase.co/functions/v1/mp_webhook \
     -H "Authorization: Bearer webhook_secret_2024" \
     -H "Content-Type: application/json" \
     -d '{"data":{"id":"123456"}}'
   ```

### Problema: Não consigo acessar Admin

**Solução:**
1. Verifique role: `SELECT * FROM user_roles WHERE user_id = 'SEU_USER_ID'`
2. Execute script de criação de admin novamente
3. Faça logout e login novamente
4. Limpe cache do navegador

---

## 📞 SUPORTE

**Documentação Lovable:**
- [docs.lovable.dev](https://docs.lovable.dev)

**Documentação Mercado Pago:**
- [developers.mercadopago.com.br](https://www.mercadopago.com.br/developers)

**Documentação Resend:**
- [resend.com/docs](https://resend.com/docs)

---

## ✅ RESUMO EXECUTIVO

**3 Passos Principais:**

1. **Configurar Secrets (5 min)**
   - Lovable Cloud → Settings → Secrets
   - Adicionar: `RESEND_API_KEY`, `MP_ACCESS_TOKEN`, `MP_WEBHOOK_SECRET`, `VITE_SITE_URL`

2. **Criar Admin (2 min)**
   - Fazer signup via `/auth`
   - Executar SQL no Backend
   - Recarregar aplicação

3. **Testar Fluxos (15 min)**
   - Testar plano gratuito
   - Testar plano pago (sandbox)
   - Validar emails

**Pronto para produção!** 🚀
