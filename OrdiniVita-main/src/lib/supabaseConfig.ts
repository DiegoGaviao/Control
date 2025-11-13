/**
 * Utilitário para verificar se as variáveis de ambiente do Supabase estão configuradas.
 * NOTA: O arquivo client.ts é auto-gerado e não deve ser editado.
 */
export function isSupabaseEnvConfigured(): boolean {
  const url = import.meta.env.VITE_SUPABASE_URL;
  const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY || import.meta.env.VITE_SUPABASE_ANON_KEY;
  
  if (!url || !key) {
    console.error("[ENV] Supabase URL ou PUBLISHABLE_KEY/ANON_KEY ausentes.", {
      hasUrl: !!url,
      hasKey: !!key,
      siteUrl: import.meta.env.VITE_SITE_URL || null,
    });
    return false;
  }
  
  return true;
}

export function getSupabaseEnvStatus() {
  return {
    url: !!import.meta.env.VITE_SUPABASE_URL,
    key: !!(import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY || import.meta.env.VITE_SUPABASE_ANON_KEY),
    siteUrl: import.meta.env.VITE_SITE_URL || null,
  };
}
