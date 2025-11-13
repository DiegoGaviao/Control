-- ============================================
-- SCRIPT: VERIFICAR CONFIGURAÇÃO DO SISTEMA
-- ============================================
--
-- Este script valida se tudo está configurado corretamente
-- Execute no SQL Editor do Lovable Cloud
--
-- ============================================

SELECT '========================================' as info;
SELECT '🔍 VERIFICANDO CONFIGURAÇÃO DO SISTEMA' as info;
SELECT '========================================' as info;
SELECT '' as info;

-- ============================================
-- 1. VERIFICAR TABELAS
-- ============================================

SELECT '1️⃣ VERIFICANDO TABELAS' as info;
SELECT '' as info;

SELECT 
  table_name as "📊 Tabela",
  CASE 
    WHEN table_name IN ('plans', 'therapists', 'patients', 'sessions', 'packages', 'payments', 'subscriptions', 'profiles', 'user_roles', 'invitations') 
    THEN '✅'
    ELSE '❌'
  END as "Status"
FROM information_schema.tables
WHERE table_schema = 'public'
  AND table_name IN ('plans', 'therapists', 'patients', 'sessions', 'packages', 'payments', 'subscriptions', 'profiles', 'user_roles', 'invitations')
ORDER BY table_name;

SELECT '' as info;

-- ============================================
-- 2. VERIFICAR PLANOS
-- ============================================

SELECT '2️⃣ VERIFICANDO PLANOS DISPONÍVEIS' as info;
SELECT '' as info;

SELECT 
  name as "📦 Nome",
  CONCAT('R$ ', price::text) as "💰 Preço",
  billing_cycle as "🔄 Ciclo",
  CASE WHEN is_free THEN '✅ Sim' ELSE '❌ Não' END as "🎁 Gratuito",
  CASE WHEN active THEN '✅ Ativo' ELSE '❌ Inativo' END as "Status"
FROM public.plans
ORDER BY is_free DESC, price;

SELECT '' as info;

-- ============================================
-- 3. VERIFICAR SUPERUSERS
-- ============================================

SELECT '3️⃣ VERIFICANDO SUPERUSERS' as info;
SELECT '' as info;

SELECT 
  COUNT(*) as "Quantidade de Superusers",
  CASE 
    WHEN COUNT(*) = 0 THEN '❌ ATENÇÃO: Nenhum superuser criado!'
    WHEN COUNT(*) = 1 THEN '✅ OK'
    ELSE CONCAT('⚠️ ', COUNT(*), ' superusers encontrados')
  END as "Status"
FROM public.user_roles
WHERE role = 'superuser';

SELECT '' as info;

SELECT 
  u.email as "📧 Email do Superuser",
  u.created_at as "📅 Criado em",
  p.therapist_id as "👤 Therapist ID vinculado"
FROM public.user_roles ur
JOIN auth.users u ON u.id = ur.user_id
LEFT JOIN public.profiles p ON p.user_id = u.id
WHERE ur.role = 'superuser'
ORDER BY u.created_at;

SELECT '' as info;

-- ============================================
-- 4. VERIFICAR RLS (ROW LEVEL SECURITY)
-- ============================================

SELECT '4️⃣ VERIFICANDO RLS (SEGURANÇA)' as info;
SELECT '' as info;

SELECT 
  tablename as "🔒 Tabela",
  CASE 
    WHEN rowsecurity THEN '✅ Habilitado'
    ELSE '❌ DESABILITADO - PERIGO!'
  END as "RLS Status"
FROM pg_tables
WHERE schemaname = 'public'
  AND tablename IN ('plans', 'therapists', 'patients', 'sessions', 'packages', 'payments', 'subscriptions', 'profiles', 'user_roles', 'invitations')
ORDER BY tablename;

SELECT '' as info;

-- ============================================
-- 5. VERIFICAR POLICIES
-- ============================================

SELECT '5️⃣ VERIFICANDO POLICIES (REGRAS DE ACESSO)' as info;
SELECT '' as info;

SELECT 
  tablename as "📋 Tabela",
  COUNT(*) as "Quantidade de Policies",
  CASE 
    WHEN COUNT(*) > 0 THEN '✅'
    ELSE '❌ SEM POLICIES!'
  END as "Status"
FROM pg_policies
WHERE schemaname = 'public'
GROUP BY tablename
ORDER BY tablename;

SELECT '' as info;

-- ============================================
-- 6. VERIFICAR EDGE FUNCTIONS (via config)
-- ============================================

SELECT '6️⃣ EDGE FUNCTIONS ESPERADAS' as info;
SELECT '' as info;

SELECT 
  unnest(ARRAY[
    '📧 send-invitation',
    '💳 mp_checkout',
    '🔔 mp_webhook'
  ]) as "Função",
  '⚠️ Verifique manualmente no Backend' as "Status";

SELECT '' as info;
SELECT 'Para verificar: Lovable Cloud → Backend → Functions' as info;
SELECT '' as info;

-- ============================================
-- 7. VERIFICAR SECRETS (via tentativa)
-- ============================================

SELECT '7️⃣ SECRETS NECESSÁRIOS' as info;
SELECT '' as info;

SELECT 
  unnest(ARRAY[
    'RESEND_API_KEY',
    'MP_ACCESS_TOKEN',
    'MP_WEBHOOK_SECRET',
    'VITE_SITE_URL'
  ]) as "🔑 Secret",
  '⚠️ Verifique manualmente em Settings → Secrets' as "Status";

SELECT '' as info;
SELECT 'Para verificar: Lovable Cloud → Settings → Secrets' as info;
SELECT '' as info;

-- ============================================
-- 8. ESTATÍSTICAS GERAIS
-- ============================================

SELECT '8️⃣ ESTATÍSTICAS DO SISTEMA' as info;
SELECT '' as info;

SELECT 
  (SELECT COUNT(*) FROM public.therapists) as "👥 Total de Therapists",
  (SELECT COUNT(*) FROM public.therapists WHERE active = true) as "✅ Therapists Ativos",
  (SELECT COUNT(*) FROM public.patients) as "🏥 Total de Pacientes",
  (SELECT COUNT(*) FROM public.sessions) as "📅 Total de Sessões",
  (SELECT COUNT(*) FROM public.subscriptions WHERE status = 'active') as "💳 Subscriptions Ativas",
  (SELECT COUNT(*) FROM public.invitations WHERE accepted_at IS NULL) as "📨 Convites Pendentes";

SELECT '' as info;

-- ============================================
-- 9. ÚLTIMAS ATIVIDADES
-- ============================================

SELECT '9️⃣ ÚLTIMAS ATIVIDADES' as info;
SELECT '' as info;

SELECT 
  '📧 Último convite enviado' as "Tipo",
  TO_CHAR(MAX(created_at), 'DD/MM/YYYY HH24:MI') as "Data/Hora"
FROM public.invitations
UNION ALL
SELECT 
  '👤 Último therapist criado',
  TO_CHAR(MAX(created_at), 'DD/MM/YYYY HH24:MI')
FROM public.therapists
UNION ALL
SELECT 
  '💳 Última subscription criada',
  TO_CHAR(MAX(created_at), 'DD/MM/YYYY HH24:MI')
FROM public.subscriptions;

SELECT '' as info;

-- ============================================
-- 10. CHECKLIST FINAL
-- ============================================

SELECT '🎯 CHECKLIST DE CONFIGURAÇÃO' as info;
SELECT '' as info;

SELECT 
  '❓' as "Status",
  'Planos cadastrados' as "Item",
  CASE 
    WHEN (SELECT COUNT(*) FROM public.plans WHERE active = true) >= 2 
    THEN '✅ OK'
    ELSE '❌ Faltam planos'
  END as "Resultado"
UNION ALL
SELECT 
  '❓',
  'Pelo menos 1 superuser',
  CASE 
    WHEN EXISTS (SELECT 1 FROM public.user_roles WHERE role = 'superuser')
    THEN '✅ OK'
    ELSE '❌ Criar admin'
  END
UNION ALL
SELECT 
  '❓',
  'RLS habilitado em todas as tabelas',
  CASE 
    WHEN NOT EXISTS (
      SELECT 1 FROM pg_tables 
      WHERE schemaname = 'public' 
        AND tablename IN ('plans', 'therapists', 'patients', 'sessions', 'subscriptions', 'invitations')
        AND rowsecurity = false
    )
    THEN '✅ OK'
    ELSE '❌ Verificar RLS'
  END
UNION ALL
SELECT 
  '❓',
  'Policies configuradas',
  CASE 
    WHEN (SELECT COUNT(DISTINCT tablename) FROM pg_policies WHERE schemaname = 'public') >= 5
    THEN '✅ OK'
    ELSE '⚠️ Poucas policies'
  END;

SELECT '' as info;
SELECT '========================================' as info;
SELECT '✅ VERIFICAÇÃO CONCLUÍDA' as info;
SELECT '========================================' as info;
