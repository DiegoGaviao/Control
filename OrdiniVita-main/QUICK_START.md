# ⚡ Quick Start - Configuração Rápida (10 minutos)

## 🎯 Objetivo
Colocar o sistema em produção em **3 etapas principais**.

---

## ETAPA 1: CONFIGURAR SECRETS (3 min) 🔐

### Onde?
**Lovable → Topo direito → "View Backend" → Settings → Secrets**

### Adicionar:

| Nome | Onde obter | Obrigatório |
|------|-----------|-------------|
| `RESEND_API_KEY` | [resend.com/api-keys](https://resend.com/api-keys) | ✅ |
| `MP_ACCESS_TOKEN` | [Mercado Pago → Credenciais](https://www.mercadopago.com.br/developers/panel/app) | ⚠️ Só se usar planos pagos |
| `MP_WEBHOOK_SECRET` | Escolha uma senha forte | ⚠️ Só se usar planos pagos |
| `VITE_SITE_URL` | `https://sua-url.lovable.app` | ✅ |

**Dica:** Comece apenas com `RESEND_API_KEY` e `VITE_SITE_URL` para testar planos gratuitos primeiro.

---

## ETAPA 2: CRIAR PRIMEIRO ADMIN (2 min) 👤

### Passo 1: Fazer signup
1. Acesse sua aplicação: `/auth`
2. Faça login com **Google** ou **Email**
3. Anote seu email

### Passo 2: Executar SQL
1. **Lovable → View Backend → SQL Editor**
2. Abra o arquivo: `scripts/create-first-admin.sql`
3. **ALTERE** o email na linha 17:
   ```sql
   v_email TEXT := 'seu@email.com'; -- ⚠️ COLOQUE SEU EMAIL AQUI
   ```
4. Clique em **Run** (executar)
5. ✅ Deve aparecer: "ADMIN CRIADO COM SUCESSO!"

### Passo 3: Recarregar
1. Faça **logout** da aplicação
2. Faça **login** novamente
3. Agora você verá o menu **Admin** 🎉

---

## ETAPA 3: TESTAR SISTEMA (5 min) ✅

### Teste 1: Criar convite gratuito

1. Acesse `/admin`
2. Clique em **"Criar e Convidar Terapeuta"**
3. Preencha:
   - **Nome:** Teste
   - **Email:** seu+teste@email.com
   - **Plano:** Gratuito
4. Clique em **"Enviar Convite"**
5. ✅ Deve aparecer: "Convite enviado!"

### Teste 2: Verificar email

1. Abra sua caixa de email
2. Procure email de: `onboarding@resend.dev`
3. Clique no link do convite
4. Complete o cadastro
5. Clique em **"Ativar Acesso Gratuito"**
6. ✅ Deve redirecionar para dashboard

---

## 🎉 PRONTO!

Seu sistema está funcionando com **planos gratuitos**.

### Próximos Passos (Opcional)

Para ativar **planos pagos** com Mercado Pago:

1. Configure `MP_ACCESS_TOKEN` e `MP_WEBHOOK_SECRET`
2. Configure webhook no Mercado Pago
3. Teste com cartão sandbox

**Guia completo:** Veja `PRODUCTION_SETUP.md`

---

## 🆘 Problemas Comuns

### Email não chega?
```bash
# Verifique logs
Lovable → View Backend → Functions → send-invitation → Logs
```

### Não aparece menu Admin?
```sql
-- Verifique role no SQL Editor
SELECT * FROM user_roles WHERE role = 'superuser';

-- Se vazio, execute: scripts/create-first-admin.sql
```

### Dashboard não carrega?
```bash
# Verifique console do navegador (F12)
# Veja se há erros de conexão ou autenticação
```

---

## 📞 Suporte

- **Documentação completa:** `PRODUCTION_SETUP.md`
- **Script de verificação:** `scripts/verify-setup.sql`
- **Lovable Docs:** [docs.lovable.dev](https://docs.lovable.dev)

---

**Criado em:** $(date)
**Versão:** 1.0
