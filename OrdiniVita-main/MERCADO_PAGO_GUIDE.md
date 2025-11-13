# 💳 Guia Completo: Mercado Pago

## 📋 Índice
1. [Criar Conta](#1-criar-conta)
2. [Obter Credenciais](#2-obter-credenciais)
3. [Configurar Webhook](#3-configurar-webhook)
4. [Testar com Sandbox](#4-testar-com-sandbox)
5. [Ativar Produção](#5-ativar-produção)
6. [Troubleshooting](#6-troubleshooting)

---

## 1️⃣ CRIAR CONTA

### Passo a Passo:

1. Acesse: [mercadopago.com.br](https://www.mercadopago.com.br)
2. Clique em **"Criar conta"**
3. Preencha seus dados:
   - Email
   - CPF ou CNPJ
   - Senha
4. Confirme email
5. Complete dados bancários (para receber pagamentos)

**Tempo estimado:** 5 minutos

---

## 2️⃣ OBTER CREDENCIAIS

### 2.1 Acessar Dashboard de Desenvolvedores

1. Faça login no Mercado Pago
2. Acesse: [mercadopago.com.br/developers](https://www.mercadopago.com.br/developers/panel)
3. Vá em **"Suas integrações"** (menu lateral)
4. Clique em **"Credenciais"**

### 2.2 Credenciais de TESTE (Sandbox)

**Para testar sem dinheiro real:**

1. Na página de credenciais, clique na aba **"Teste"**
2. Copie o **Access Token** (começa com `TEST-`)
3. **Guarde essa chave!**

**Exemplo:**
```
TEST-1234567890123456-012345-abcdef1234567890abcdef1234567890-123456789
```

### 2.3 Credenciais de PRODUÇÃO

**Para receber pagamentos reais:**

1. Na página de credenciais, clique na aba **"Produção"**
2. Copie o **Access Token** (começa com `APP_USR-`)
3. **Guarde essa chave com SEGURANÇA!**

**Exemplo:**
```
APP_USR-1234567890123456-012345-abcdef1234567890abcdef1234567890-123456789
```

### 2.4 Adicionar no Lovable Cloud

1. **Lovable → View Backend → Settings → Secrets**
2. Clique em **"Add Secret"**
3. **Nome:** `MP_ACCESS_TOKEN`
4. **Valor:** Cole o Access Token (TESTE ou PRODUÇÃO)
5. Salvar

---

## 3️⃣ CONFIGURAR WEBHOOK

### 3.1 O que é um Webhook?

É uma URL que o Mercado Pago chama quando um pagamento muda de status (aprovado, rejeitado, etc).

### 3.2 URL do Webhook

**Sua URL será:**
```
https://qkfailamlwkbljzoawhi.supabase.co/functions/v1/mp_webhook
```

⚠️ **Atenção:** Substitua `qkfailamlwkbljzoawhi` pelo ID do seu projeto.

**Como descobrir o ID do projeto?**
1. Lovable → View Backend
2. Na URL você verá: `https://supabase.com/dashboard/project/qkfailamlwkbljzoawhi`
3. O ID é: `qkfailamlwkbljzoawhi`

### 3.3 Criar Webhook Secret

**Este é um password que você escolhe:**

1. Escolha uma senha forte, ex: `webhook_ordine_2024_$ecure!`
2. **Lovable → View Backend → Settings → Secrets**
3. Adicionar secret:
   - **Nome:** `MP_WEBHOOK_SECRET`
   - **Valor:** Sua senha escolhida
4. Salvar

**⚠️ IMPORTANTE:** Guarde essa senha! Você precisará dela na próxima etapa.

### 3.4 Registrar Webhook no Mercado Pago

1. Acesse: [mercadopago.com.br/developers/panel/webhooks](https://www.mercadopago.com.br/developers/panel/app/webhooks)
2. Clique em **"Criar webhook"**
3. Preencha o formulário:

**Configuração do Webhook:**

| Campo | Valor |
|-------|-------|
| **Nome** | `Ordine Webhook` |
| **URL** | `https://SEU_PROJETO_ID.supabase.co/functions/v1/mp_webhook` |
| **Eventos** | Marque: ☑️ **Pagamentos** |

**Configuração de Segurança:**

4. Role até **"Headers de autenticação"**
5. Clique em **"Adicionar header"**
6. Preencha:
   - **Key:** `Authorization`
   - **Value:** `Bearer webhook_ordine_2024_$ecure!` (sua senha do passo 3.3)

**⚠️ Formato importante:**
- Deve começar com `Bearer ` (com espaço depois)
- Depois vem sua senha

7. Clique em **"Salvar"**

### 3.5 Testar Webhook

O Mercado Pago vai enviar um POST de teste automaticamente.

**Verificar se funcionou:**
1. **Lovable → View Backend → Functions → mp_webhook → Logs**
2. Deve aparecer algo como:
   ```
   Webhook received: {...}
   Processing webhook for: ...
   ```

**Se não aparecer nada:**
- Verifique a URL do webhook
- Confirme que o header `Authorization` está correto
- Veja a seção [Troubleshooting](#6-troubleshooting)

---

## 4️⃣ TESTAR COM SANDBOX

### 4.1 Usar Credenciais de Teste

**Certifique-se que está usando:**
- `MP_ACCESS_TOKEN` = Token de **TESTE** (começa com `TEST-`)

### 4.2 Criar Convite de Teste

1. Acesse `/admin`
2. Crie novo therapist com plano pago (ex: Starter)
3. Use seu próprio email
4. Envie o convite

### 4.3 Completar Pagamento com Cartão de Teste

1. Abra o email do convite
2. Complete o cadastro
3. Clique em **"Pagar com Mercado Pago"**
4. Na tela do MP, use este cartão:

**Cartão para APROVAR pagamento:**
```
Número: 5031 4332 1540 6351
Nome: APRO
CVV: 123
Validade: 11/25 (ou qualquer data futura)
```

**Outros cartões de teste:**

| Resultado | Nome no cartão | Número |
|-----------|---------------|--------|
| ✅ Aprovado | `APRO` | `5031 4332 1540 6351` |
| ❌ Recusado | `OTHE` | `5031 4332 1540 6351` |
| ⏳ Pendente | `CONT` | `5031 4332 1540 6351` |

### 4.4 Verificar Resultado

1. Complete o pagamento
2. Deve redirecionar para `/dashboard`
3. **Verificar logs do webhook:**
   - Lovable → View Backend → Functions → mp_webhook → Logs
   - Deve aparecer:
     ```
     Subscription XXX payment approved, activating
     Subscription activated successfully
     Therapist activated
     ```

4. **Verificar banco de dados:**
   ```sql
   SELECT 
     t.email,
     s.status,
     s.next_billing_at,
     p.name as plan_name
   FROM subscriptions s
   JOIN therapists t ON t.id = s.therapist_id
   JOIN plans p ON p.id = s.plan_id
   ORDER BY s.created_at DESC
   LIMIT 5;
   ```
   - Status deve ser: `active`

✅ **Se tudo isso funcionou, o Mercado Pago está configurado corretamente!**

---

## 5️⃣ ATIVAR PRODUÇÃO

### 5.1 Substituir Credenciais

**Quando estiver pronto para receber pagamentos reais:**

1. **Lovable → View Backend → Settings → Secrets**
2. Edite o secret `MP_ACCESS_TOKEN`
3. Substitua pelo token de **PRODUÇÃO** (começa com `APP_USR-`)
4. Salvar

### 5.2 Atualizar Webhook (se necessário)

Se você criou um webhook apenas para testes, crie outro para produção:

1. Acesse: [mercadopago.com.br/developers/panel/webhooks](https://www.mercadopago.com.br/developers/panel/app/webhooks)
2. Crie novo webhook com a mesma configuração
3. Use a URL de produção

**OU** simplesmente edite o webhook existente para usar credenciais de produção.

### 5.3 Teste Final

**Faça um pagamento real pequeno (ex: R$ 1,00) para validar:**

1. Crie um plano de teste de R$ 1,00
2. Faça todo o fluxo
3. Use seu cartão real
4. Confirme que:
   - Pagamento foi processado
   - Webhook funcionou
   - Subscription foi ativada
   - Você recebeu o valor na sua conta MP

---

## 6️⃣ TROUBLESHOOTING

### Problema: Webhook não recebe notificações

**Sintomas:**
- Pagamento é feito mas subscription não ativa
- Logs do webhook estão vazios

**Soluções:**

1. **Verificar URL do webhook:**
   ```bash
   # URL correta deve ser:
   https://SEU_PROJETO_ID.supabase.co/functions/v1/mp_webhook
   
   # ❌ NÃO use essas URLs:
   # https://ordine.lovable.app/...
   # https://qkfailamlwkbljzoawhi.functions.supabase.co/...
   ```

2. **Testar manualmente:**
   ```bash
   curl -X POST https://SEU_PROJETO_ID.supabase.co/functions/v1/mp_webhook \
     -H "Authorization: Bearer SUA_WEBHOOK_SECRET" \
     -H "Content-Type: application/json" \
     -d '{"data":{"id":"123456"},"type":"payment"}'
   ```
   
   Deve retornar: `OK`

3. **Verificar logs do webhook:**
   - Lovable → View Backend → Functions → mp_webhook → Logs
   - Procure por erros

4. **Verificar header de autenticação:**
   - Deve ser: `Authorization: Bearer SUA_SENHA`
   - Com espaço depois de `Bearer`

### Problema: Pagamento aprovado mas subscription não ativa

**Sintomas:**
- Pagamento foi feito no MP
- Webhook recebe notificação
- Mas subscription continua `past_due`

**Soluções:**

1. **Verificar logs do webhook:**
   ```
   # Procure por erros como:
   Error updating subscription: ...
   No subscription_id in external_reference
   ```

2. **Verificar external_reference:**
   ```sql
   SELECT 
     id,
     provider_sub_id,
     status,
     created_at
   FROM subscriptions
   ORDER BY created_at DESC
   LIMIT 5;
   ```

3. **Reprocessar manualmente:**
   ```sql
   -- Se necessário, ativar subscription manualmente
   UPDATE subscriptions
   SET 
     status = 'active',
     next_billing_at = NOW() + INTERVAL '1 month'
   WHERE id = 'SUBSCRIPTION_ID_AQUI';
   ```

### Problema: Erro ao criar preference

**Sintomas:**
- Clica em "Pagar com Mercado Pago"
- Erro: `Erro ao criar preferência no Mercado Pago`

**Soluções:**

1. **Verificar MP_ACCESS_TOKEN:**
   - Está configurado?
   - É válido?
   - Não expirou?

2. **Verificar logs:**
   - Lovable → View Backend → Functions → mp_checkout → Logs
   - Procure por: `MP API Error: ...`

3. **Testar credenciais manualmente:**
   ```bash
   curl -X GET https://api.mercadopago.com/v1/payment_methods \
     -H "Authorization: Bearer SEU_ACCESS_TOKEN"
   ```
   
   Deve retornar lista de métodos de pagamento.

### Problema: Cartões de teste não funcionam

**Sintomas:**
- Usa cartão `APRO` mas pagamento é recusado

**Soluções:**

1. **Confirmar que está usando credenciais de TESTE:**
   - `MP_ACCESS_TOKEN` deve começar com `TEST-`

2. **Usar exatamente estes dados:**
   ```
   Número: 5031 4332 1540 6351
   Nome: APRO (tudo maiúsculo)
   CVV: 123
   Validade: 11/25
   ```

3. **Limpar cache do navegador**

4. **Tentar em aba anônima**

---

## 📊 Checklist Final

Antes de colocar em produção:

- [ ] Credenciais de teste funcionando
- [ ] Webhook configurado e recebendo notificações
- [ ] Pagamento teste aprovado
- [ ] Subscription ativada corretamente
- [ ] Logs sem erros
- [ ] Substituir por credenciais de produção
- [ ] Fazer pagamento real de teste (R$ 1,00)
- [ ] Validar recebimento na conta MP

---

## 📞 Suporte Mercado Pago

- **Documentação:** [developers.mercadopago.com.br](https://www.mercadopago.com.br/developers)
- **Fórum:** [mercadopago.com.br/developers/pt/support](https://www.mercadopago.com.br/developers/pt/support)
- **Status:** [status.mercadopago.com](https://status.mercadopago.com)

---

**Última atualização:** Janeiro 2025
