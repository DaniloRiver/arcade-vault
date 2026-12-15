import { createBrowserClient } from "@supabase/ssr";

// Next.js solo inyecta NEXT_PUBLIC_* cuando se accede con la forma literal
// `process.env.NOMBRE`, por eso cada variable se lee y valida por separado.
export function createClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

  if (!url) {
    throw new Error("Falta la variable de entorno NEXT_PUBLIC_SUPABASE_URL");
  }
  if (!key) {
    throw new Error("Falta la variable de entorno NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY");
  }

  return createBrowserClient(url, key);
}
