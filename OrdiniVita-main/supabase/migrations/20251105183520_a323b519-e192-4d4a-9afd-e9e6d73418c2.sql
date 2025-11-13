-- Add public profile fields to therapists table
ALTER TABLE public.therapists 
ADD COLUMN IF NOT EXISTS bio text,
ADD COLUMN IF NOT EXISTS specialties text[],
ADD COLUMN IF NOT EXISTS public_profile_enabled boolean DEFAULT false,
ADD COLUMN IF NOT EXISTS profile_slug character varying UNIQUE;

-- Add index for profile slug lookups
CREATE INDEX IF NOT EXISTS idx_therapists_profile_slug ON public.therapists(profile_slug) WHERE public_profile_enabled = true;

-- Add function to auto-generate slug from name
CREATE OR REPLACE FUNCTION generate_profile_slug(therapist_name text)
RETURNS text
LANGUAGE plpgsql
AS $$
DECLARE
  base_slug text;
  final_slug text;
  counter integer := 0;
BEGIN
  -- Generate base slug from name (lowercase, replace spaces with hyphens, remove special chars)
  base_slug := lower(regexp_replace(therapist_name, '[^a-zA-Z0-9\s-]', '', 'g'));
  base_slug := regexp_replace(base_slug, '\s+', '-', 'g');
  final_slug := base_slug;
  
  -- Check if slug exists and add counter if needed
  WHILE EXISTS (SELECT 1 FROM public.therapists WHERE profile_slug = final_slug) LOOP
    counter := counter + 1;
    final_slug := base_slug || '-' || counter;
  END LOOP;
  
  RETURN final_slug;
END;
$$;

-- Update existing therapists to have a slug
UPDATE public.therapists 
SET profile_slug = generate_profile_slug(name)
WHERE profile_slug IS NULL;