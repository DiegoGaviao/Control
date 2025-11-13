import { defineConfig, loadEnv } from "vite";
import react from "@vitejs/plugin-react";
import path from "path";

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), "");
  
  return {
    plugins: [react()],
    base: '/',
    server: { port: 8080 },
    build: {
      outDir: "dist",
      assetsDir: "assets",
      emptyOutDir: true,
    },
    define: {
      "import.meta.env.VITE_SUPABASE_URL": JSON.stringify(env.VITE_SUPABASE_URL),
      "import.meta.env.VITE_SUPABASE_ANON_KEY": JSON.stringify(env.VITE_SUPABASE_ANON_KEY),
      "import.meta.env.VITE_SITE_URL": JSON.stringify(
        env.VITE_SITE_URL || "https://tempo-clinica-gerenciador.lovable.app",
      ),
    },
    resolve: { alias: { "@": path.resolve(__dirname, "./src") } },
  };
});
