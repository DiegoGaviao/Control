-- ============================================
-- SCRIPT: CRIAR PRIMEIRO USUÁRIO ADMIN
-- ============================================
-- 
-- COMO USAR:
-- 1. Primeiro faça signup via interface (/auth) com seu email
-- 2. Altere o email abaixo para o seu email
-- 3. Execute este script no SQL Editor do Lovable Cloud
-- 4. Faça logout e login novamente
-- 5. Acesse /admin
--
-- ============================================

DO $$
DECLARE
  v_user_id UUID;
  v_therapist_id UUID;
  v_email TEXT := 'seu@email.com'; -- ⚠️ ALTERE ESTE EMAIL!
  v_admin_name TEXT := 'Administrador';
BEGIN
  RAISE NOTICE '========================================';
  RAISE NOTICE 'CRIANDO PRIMEIRO USUÁRIO ADMIN';
  RAISE NOTICE '========================================';
  RAISE NOTICE '';

  -- ====================
  -- 1. BUSCAR USER_ID
  -- ====================
  RAISE NOTICE '1️⃣ Buscando usuário com email: %', v_email;
  
  SELECT id INTO v_user_id 
  FROM auth.users 
  WHERE email = v_email;

  IF v_user_id IS NULL THEN
    RAISE EXCEPTION '❌ ERRO: Usuário não encontrado! 
    
    Por favor:
    1. Acesse /auth na sua aplicação
    2. Faça login com o email: %
    3. Depois execute este script novamente
    
    ', v_email;
  END IF;

  RAISE NOTICE '   ✅ Usuário encontrado: %', v_user_id;
  RAISE NOTICE '';

  -- ====================
  -- 2. CRIAR TERAPEUTA
  -- ====================
  RAISE NOTICE '2️⃣ Criando registro de terapeuta...';
  
  INSERT INTO public.therapists (
    name, 
    email, 
    active,
    timezone,
    currency,
    email_reminder_template,
    email_payment_template
  ) VALUES (
    v_admin_name,
    v_email,
    true,
    'America/Sao_Paulo',
    'BRL',
    E'Olá {paciente},\n\nEste é um lembrete sobre sua consulta agendada:\nData: {data}\nHorário: {hora}\nLocal: {clinica}\n\nCaso precise remarcar, entre em contato conosco.\n\nAtenciosamente,\n{terapeuta}',
    E'Olá {paciente},\n\nIdentificamos um pagamento pendente:\nValor: R$ {valor}\nVencimento: {vencimento}\n\nPara realizar o pagamento, acesse o link abaixo ou entre em contato conosco.\n\nAtenciosamente,\n{terapeuta}'
  ) RETURNING id INTO v_therapist_id;

  RAISE NOTICE '   ✅ Terapeuta criado: %', v_therapist_id;
  RAISE NOTICE '';

  -- ====================
  -- 3. CRIAR PROFILE
  -- ====================
  RAISE NOTICE '3️⃣ Vinculando usuário ao terapeuta (profile)...';
  
  INSERT INTO public.profiles (user_id, therapist_id)
  VALUES (v_user_id, v_therapist_id)
  ON CONFLICT (user_id) DO UPDATE 
    SET therapist_id = EXCLUDED.therapist_id;

  RAISE NOTICE '   ✅ Profile criado/atualizado';
  RAISE NOTICE '';

  -- ====================
  -- 4. CRIAR ROLE SUPERUSER
  -- ====================
  RAISE NOTICE '4️⃣ Atribuindo role SUPERUSER...';
  
  INSERT INTO public.user_roles (user_id, role)
  VALUES (v_user_id, 'superuser')
  ON CONFLICT (user_id, role) DO NOTHING;

  RAISE NOTICE '   ✅ Role superuser atribuída';
  RAISE NOTICE '';

  -- ====================
  -- 5. CRIAR ROLE THERAPIST
  -- ====================
  RAISE NOTICE '5️⃣ Atribuindo role THERAPIST...';
  
  INSERT INTO public.user_roles (user_id, role)
  VALUES (v_user_id, 'therapist')
  ON CONFLICT (user_id, role) DO NOTHING;

  RAISE NOTICE '   ✅ Role therapist atribuída';
  RAISE NOTICE '';

  -- ====================
  -- 6. CRIAR SUBSCRIPTION (GRATUITA)
  -- ====================
  RAISE NOTICE '6️⃣ Criando subscription gratuita para admin...';
  
  DECLARE
    v_plan_id UUID;
  BEGIN
    -- Buscar plano gratuito
    SELECT id INTO v_plan_id 
    FROM public.plans 
    WHERE is_free = true 
    LIMIT 1;

    IF v_plan_id IS NOT NULL THEN
      INSERT INTO public.subscriptions (
        therapist_id,
        plan_id,
        status,
        payment_method
      ) VALUES (
        v_therapist_id,
        v_plan_id,
        'active',
        'free'
      )
      ON CONFLICT DO NOTHING;
      
      RAISE NOTICE '   ✅ Subscription ativa criada';
    ELSE
      RAISE NOTICE '   ⚠️ Plano gratuito não encontrado, pulando subscription';
    END IF;
  END;

  RAISE NOTICE '';
  RAISE NOTICE '========================================';
  RAISE NOTICE '✅ ADMIN CRIADO COM SUCESSO!';
  RAISE NOTICE '========================================';
  RAISE NOTICE '';
  RAISE NOTICE 'Detalhes:';
  RAISE NOTICE '  • Email: %', v_email;
  RAISE NOTICE '  • User ID: %', v_user_id;
  RAISE NOTICE '  • Therapist ID: %', v_therapist_id;
  RAISE NOTICE '';
  RAISE NOTICE '📋 Próximos passos:';
  RAISE NOTICE '  1. Faça LOGOUT da aplicação';
  RAISE NOTICE '  2. Faça LOGIN novamente com: %', v_email;
  RAISE NOTICE '  3. Acesse /admin';
  RAISE NOTICE '  4. Você agora tem acesso total ao sistema!';
  RAISE NOTICE '';

END $$;

-- ============================================
-- VERIFICAÇÃO FINAL
-- ============================================

SELECT 
  '========================================' as separator,
  'VERIFICAÇÃO DO ADMIN CRIADO' as title;

SELECT 
  u.email as "📧 Email",
  u.id as "🔑 User ID",
  p.therapist_id as "👤 Therapist ID",
  ARRAY_AGG(DISTINCT ur.role) as "🛡️ Roles"
FROM auth.users u
LEFT JOIN public.profiles p ON p.user_id = u.id
LEFT JOIN public.user_roles ur ON ur.user_id = u.id
WHERE u.email = 'seu@email.com' -- ⚠️ ALTERE ESTE EMAIL!
GROUP BY u.email, u.id, p.therapist_id;

SELECT 
  t.name as "👤 Nome",
  t.email as "📧 Email",
  t.active as "✅ Ativo",
  s.status as "💳 Status Subscription",
  p.name as "📦 Plano"
FROM public.therapists t
LEFT JOIN public.subscriptions s ON s.therapist_id = t.id
LEFT JOIN public.plans p ON p.id = s.plan_id
WHERE t.email = 'seu@email.com' -- ⚠️ ALTERE ESTE EMAIL!
ORDER BY s.created_at DESC
LIMIT 1;
