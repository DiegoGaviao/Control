-- Garantir que drmgaviao@gmail.com seja superuser
DO $$
DECLARE
  v_user_id uuid;
  v_therapist_id uuid;
  v_free_plan_id uuid;
  v_existing_sub uuid;
BEGIN
  -- Buscar user_id
  SELECT id INTO v_user_id 
  FROM auth.users 
  WHERE email = 'drmgaviao@gmail.com';
  
  IF v_user_id IS NULL THEN
    RAISE NOTICE '❌ Usuário drmgaviao@gmail.com não encontrado';
    RETURN;
  END IF;
  
  RAISE NOTICE '✅ Usuário encontrado: %', v_user_id;
  
  -- Criar ou atualizar therapist
  INSERT INTO public.therapists (
    name,
    email,
    active,
    timezone,
    currency,
    email_reminder_template,
    email_payment_template
  ) VALUES (
    'Admin Principal',
    'drmgaviao@gmail.com',
    true,
    'America/Sao_Paulo',
    'BRL',
    'Olá {paciente},

Este é um lembrete sobre sua consulta agendada:
Data: {data}
Horário: {hora}

Atenciosamente,
{terapeuta}',
    'Olá {paciente},

Identificamos um pagamento pendente:
Valor: R$ {valor}

Atenciosamente,
{terapeuta}'
  )
  ON CONFLICT (email) 
  DO UPDATE SET 
    name = EXCLUDED.name,
    active = true
  RETURNING id INTO v_therapist_id;
  
  RAISE NOTICE '✅ Therapist ID: %', v_therapist_id;
  
  -- Criar ou atualizar profile
  INSERT INTO public.profiles (user_id, therapist_id)
  VALUES (v_user_id, v_therapist_id)
  ON CONFLICT (user_id) 
  DO UPDATE SET therapist_id = EXCLUDED.therapist_id;
  
  RAISE NOTICE '✅ Profile criado/atualizado';
  
  -- Garantir role superuser
  INSERT INTO public.user_roles (user_id, role)
  VALUES (v_user_id, 'superuser')
  ON CONFLICT (user_id, role) DO NOTHING;
  
  -- Garantir role therapist
  INSERT INTO public.user_roles (user_id, role)
  VALUES (v_user_id, 'therapist')
  ON CONFLICT (user_id, role) DO NOTHING;
  
  RAISE NOTICE '✅ Roles atribuídas';
  
  -- Verificar se já tem subscription
  SELECT id INTO v_existing_sub
  FROM public.subscriptions
  WHERE therapist_id = v_therapist_id;
  
  -- Criar subscription gratuita se não existir
  IF v_existing_sub IS NULL THEN
    SELECT id INTO v_free_plan_id
    FROM public.plans
    WHERE is_free = true
    LIMIT 1;
    
    IF v_free_plan_id IS NOT NULL THEN
      INSERT INTO public.subscriptions (
        therapist_id,
        plan_id,
        status,
        payment_method
      ) VALUES (
        v_therapist_id,
        v_free_plan_id,
        'active',
        'free'
      );
      RAISE NOTICE '✅ Subscription criada';
    END IF;
  ELSE
    RAISE NOTICE '✅ Subscription já existe';
  END IF;
  
  RAISE NOTICE '🎉 Setup completo para drmgaviao@gmail.com!';
  RAISE NOTICE '📧 Email: drmgaviao@gmail.com';
  RAISE NOTICE '🔐 Use a senha que já configurou no Google Auth';
  RAISE NOTICE '🚀 Acesse: /admin';
END $$;