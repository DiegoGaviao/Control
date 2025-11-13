export default function Health() {
  return (
    <pre style={{ padding: 24, fontFamily: "monospace", fontSize: 14 }}>
      {JSON.stringify(
        {
          ok: true,
          base: "/ordine/",
          env: {
            supabaseUrl: !!import.meta.env.VITE_SUPABASE_URL,
            supabaseKey: !!(import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY || import.meta.env.VITE_SUPABASE_ANON_KEY),
            siteUrl: import.meta.env.VITE_SITE_URL || null,
          },
        },
        null,
        2
      )}
    </pre>
  );
}
