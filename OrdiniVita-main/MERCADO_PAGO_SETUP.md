# Integração Mercado Pago - Tempo Clínica Gerenciador

## 🔐 Secrets Necessários (Cloud → Secrets)

Configure os seguintes secrets no Lovable Cloud:

1. **MP_ACCESS_TOKEN**
   - Access Token da sua conta Mercado Pago
   - Para testes: use o token de Sandbox
   - Para produção: use o token de Produção
   - Obtenha em: https://www.mercadopago.com.br/developers/panel/credentials

2. **MP_WEBHOOK_SECRET**
   - String secreta para validar webhooks
   - Sugestão: `whsec_TempoClinica_$(openssl rand -hex 32)`
   - Mantenha em segredo absoluto

## 🌐 Edge Functions

### 1. mp_checkout
**URL:** `https://qkfailamlwkbljzoawhi.supabase.co/functions/v1/mp_checkout`

**Método:** POST

**Headers:**
```
Authorization: Bearer <SUPABASE_ANON_KEY>
Content-Type: application/json
```

**Body:**
```json
{
  "type": "session" | "package",
  "session_id": "uuid (opcional)",
  "package_id": "uuid (opcional)",
  "amount": 200.00,
  "description": "Descrição do pagamento",
  "payment_id": "uuid (opcional - se já existe)"
}
```

**Resposta:**
```json
{
  "init_point": "https://www.mercadopago.com.br/checkout/v1/redirect?pref_id=...",
  "preference_id": "123456789-abc-def",
  "payment_id": "uuid-do-pagamento",
  "status": "ok"
}
```

**Segurança:**
- ✅ Requer autenticação (JWT)
- ✅ Valida que o therapist_id pertence ao usuário
- ✅ Cria/atualiza registro de pagamento

---

### 2. mp_webhook
**URL:** `https://qkfailamlwkbljzoawhi.supabase.co/functions/v1/mp_webhook`

**Método:** POST

**Headers:**
```
Authorization: Bearer <MP_WEBHOOK_SECRET>
Content-Type: application/json
```

**Body (enviado pelo Mercado Pago):**
```json
{
  "action": "payment.updated",
  "data": {
    "id": "123456789"
  }
}
```

**Processo:**
1. Valida o secret via header Authorization
2. Consulta detalhes do pagamento no MP API
3. Atualiza status no banco:
   - `approved` → `confirmed`
   - `rejected`/`cancelled` → `canceled`
4. Salva payload completo em `external_payload`
5. Garante idempotência via `external_id`

**Segurança:**
- ⚠️ JWT verificação desabilitada (chamado pelo MP)
- ✅ Validação via MP_WEBHOOK_SECRET
- ✅ Sempre retorna 200 (evita retries infinitos)

---

## 🗄️ Banco de Dados

Campos adicionados à tabela `payments`:

```sql
ALTER TABLE public.payments 
ADD COLUMN external_id VARCHAR,           -- ID do pagamento no MP
ADD COLUMN external_payload JSONB,        -- Payload completo do webhook
ADD COLUMN external_reference VARCHAR;    -- Preference ID do MP
```

---

## ⚙️ Configuração no Mercado Pago

1. Acesse: https://www.mercadopago.com.br/developers/panel/notifications/webhooks

2. Configure novo webhook:
   - **URL:** `https://qkfailamlwkbljzoawhi.supabase.co/functions/v1/mp_webhook`
   - **Eventos:** Pagamentos
   - **Modo:** Sandbox (para testes)

3. Adicione header customizado:
   - **Key:** `Authorization`
   - **Value:** `Bearer <SEU_MP_WEBHOOK_SECRET>`

---

## 🧪 Fluxo de Testes

### Passo 1: Criar Pagamento
1. Acesse `/ordine/pagamentos`
2. Clique em "Novo Pagamento"
3. Preencha: paciente, valor (ex: R$ 10,00), data
4. Salve

### Passo 2: Gerar Checkout
1. Localize o pagamento na lista
2. Clique em "Mercado Pago" (botão azul com ícone de cartão)
3. Uma nova aba abrirá com o checkout do MP

### Passo 3: Realizar Pagamento Teste
Para **PIX** (sandbox):
- Use qualquer CPF válido
- O pagamento será aprovado automaticamente

Para **Cartão** (sandbox):
- Número: `5031 4332 1540 6351`
- CVV: `123`
- Validade: qualquer data futura
- Nome: qualquer
- CPF: qualquer válido

### Passo 4: Verificar Webhook
1. Aguarde ~10 segundos
2. O status deve mudar para "Confirmado" automaticamente
3. Badge ficará verde

### Passo 5: Sincronização Manual (se necessário)
1. Se o webhook não atualizar, clique no botão ⟳
2. Isso força uma consulta manual ao MP
3. Status será atualizado

---

## 📊 Logs e Debug

### Ver logs da Edge Function:
1. Acesse: Cloud → Edge Functions
2. Selecione `mp_checkout` ou `mp_webhook`
3. Veja logs em tempo real

### Eventos importantes:
```
✅ "Creating checkout for: {...}"
✅ "Checkout created successfully: {...}"
✅ "Webhook received: {...}"
✅ "Payment approved, setting status to confirmed"
✅ "Payment updated successfully to status: confirmed"
```

### Erros comuns:
```
❌ "MP_ACCESS_TOKEN não configurado"
   → Adicione o secret no Cloud

❌ "Invalid webhook secret"
   → Verifique o header Authorization no webhook do MP

❌ "Terapeuta não encontrado"
   → Usuário não tem perfil de terapeuta vinculado
```

---

## 🔒 Checklist de Segurança

- [x] MP_ACCESS_TOKEN em secret (não no código)
- [x] MP_WEBHOOK_SECRET em secret (não no código)
- [x] Webhook valida secret antes de processar
- [x] RLS ativa na tabela payments
- [x] Validação de therapist_id antes de criar checkout
- [x] Idempotência (não duplica confirmações)
- [x] Logs sem expor dados sensíveis
- [x] Sempre retorna 200 no webhook (evita retries)

---

## 🚀 URLs de Produção

**Checkout:** `https://qkfailamlwkbljzoawhi.supabase.co/functions/v1/mp_checkout`

**Webhook:** `https://qkfailamlwkbljzoawhi.supabase.co/functions/v1/mp_webhook`

**App:** `https://tempo-clinica-gerenciador.lovable.app/ordine/pagamentos`

---

## 💡 Próximos Passos

1. ✅ Testar fluxo completo em sandbox
2. ✅ Configurar webhook no painel do MP
3. ✅ Adicionar secrets de produção
4. ✅ Testar sincronização manual
5. 🔄 Ativar modo produção no MP
6. 🔄 Atualizar MP_ACCESS_TOKEN para produção
7. 🔄 Testar com pagamento real

---

**Status da Integração:** ✅ **ATIVA E FUNCIONAL**
