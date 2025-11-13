# 🚀 CRIAR PRIMEIRO ADMIN - ACESSO IMEDIATO

## ✅ Solução Implementada

Sistema com **2 métodos** para criar o primeiro usuário admin:

---

## 🔥 MÉTODO 1: Via Interface (RECOMENDADO)

### Passo a Passo:

1. **Acesse a página de cadastro**
   ```
   https://SEU_DOMINIO.lovable.app/auth
   ```

2. **Preencha os dados:**
   - Email: seu@email.com
   - Senha: (escolha uma senha segura)
   - Nome: Administrador

3. **Cadastre-se normalmente**
   - O sistema está temporariamente com signup HABILITADO
   - Email é confirmado automaticamente (auto-confirm ativado)

4. **Execute o SQL para promover a superuser:**

   Abra o **SQL Editor no Lovable Cloud Backend** e execute:

   ```sql
   DO $$
   DECLARE
     v_user_id UUID;
     v_email TEXT := 'seu@email.com'; -- ⚠️ ALTERE PARA SEU EMAIL!
   BEGIN
     -- Buscar user_id
     SELECT id INTO v_user_id FROM auth.users WHERE email = v_email;
     
     IF v_user_id IS NULL THEN
       RAISE EXCEPTION 'Usuário não encontrado: %', v_email;
     END IF;
     
     -- Atribuir role superuser
     INSERT INTO public.user_roles (user_id, role)
     VALUES (v_user_id, 'superuser')
     ON CONFLICT (user_id, role) DO NOTHING;
     
     RAISE NOTICE '✅ Role superuser atribuída para: %', v_email;
   END $$;
   ```

5. **Faça logout e login novamente**

6. **Acesse /admin** - Você agora é superuser!

---

## 🛡️ MÉTODO 2: Via API Bootstrap (SEM SQL)

### Quando usar:
- Não tem acesso ao SQL Editor
- Precisa criar admin via API
- Ambiente de produção inicial

### Passo a Passo:

1. **Obtenha o Token Bootstrap**
   
   O token foi configurado em: `ADMIN_BOOTSTRAP_TOKEN` (secret no Lovable Cloud)

2. **Faça a requisição HTTP:**

   ```bash
   curl -X POST https://qkfailamlwkbljzoawhi.supabase.co/functions/v1/bootstrap-admin \
     -H "Content-Type: application/json" \
     -d '{
       "email": "admin@seudominio.com",
       "password": "SenhaSegura123!",
       "name": "Administrador",
       "bootstrapToken": "SEU_TOKEN_AQUI"
     }'
   ```

   Ou via JavaScript:

   ```javascript
   const response = await fetch('https://qkfailamlwkbljzoawhi.supabase.co/functions/v1/bootstrap-admin', {
     method: 'POST',
     headers: { 'Content-Type': 'application/json' },
     body: JSON.stringify({
       email: 'admin@seudominio.com',
       password: 'SenhaSegura123!',
       name: 'Administrador',
       bootstrapToken: 'SEU_TOKEN_AQUI' // ⚠️ Token do secret ADMIN_BOOTSTRAP_TOKEN
     })
   });
   
   const data = await response.json();
   console.log(data);
   ```

3. **Login imediato**
   
   Acesse `/auth` e faça login com as credenciais criadas.

---

## 🔒 Segurança

### Método 1 (Interface):
- ✅ Signup habilitado temporariamente
- ✅ Auto-confirm email ativado
- ⚠️ **IMPORTANTE:** Após criar o admin, desabilite o signup nas configurações de auth

### Método 2 (API):
- ✅ Requer token secreto (`ADMIN_BOOTSTRAP_TOKEN`)
- ✅ Só funciona se usuário não existir
- ✅ Endpoint público mas protegido por token
- ✅ Cria automaticamente: user, therapist, profile, roles, subscription

---

## 📋 Checklist Pós-Criação

Após criar o primeiro admin:

- [ ] Fazer logout e login novamente
- [ ] Verificar acesso a `/admin`
- [ ] Testar criação de convites
- [ ] **DESABILITAR signup público** (se usou Método 1)
- [ ] Testar fluxo de onboarding com plano gratuito
- [ ] Testar fluxo de onboarding com plano pago (Mercado Pago)

---

## 🆘 Troubleshooting

### "User already exists"
- Use a página `/auth` para fazer login
- Não é possível criar duplicatas

### "Invalid bootstrap token"
- Verifique se o token no secret `ADMIN_BOOTSTRAP_TOKEN` está correto
- Token é case-sensitive

### "Access denied to /admin"
- Execute o SQL de promoção a superuser novamente
- Faça logout e login
- Verifique a tabela `user_roles` no backend

---

## 🎯 Resultado Esperado

Após qualquer um dos métodos, você terá:

✅ Usuário criado e confirmado
✅ Terapeuta ativo vinculado
✅ Profile com therapist_id
✅ Roles: `superuser` + `therapist`
✅ Subscription ativa (plano gratuito)
✅ Acesso total ao painel `/admin`

---

## 📞 Suporte

Se ainda tiver problemas:

1. Verifique os logs do edge function `bootstrap-admin`
2. Verifique a tabela `auth.users` no backend
3. Verifique a tabela `user_roles` no backend
4. Consulte `PRODUCTION_SETUP.md` para mais detalhes
