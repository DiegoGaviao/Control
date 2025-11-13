-- Allow admin profiles without therapist link
ALTER TABLE public.profiles ALTER COLUMN therapist_id DROP NOT NULL;

-- Detach therapist link for the known admin account (by email)
UPDATE public.profiles p
SET therapist_id = NULL
FROM auth.users u
WHERE p.user_id = u.id
  AND u.email = 'drmgaviao@gmail.com';