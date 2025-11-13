-- Backfill packages.sessions_used to match actual completed sessions
UPDATE public.packages p
SET sessions_used = COALESCE(
  (SELECT COUNT(*)::int FROM public.sessions s WHERE s.package_id = p.id AND s.status = 'done'),
  0
),
updated_at = now();