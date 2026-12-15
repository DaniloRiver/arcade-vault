import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";

// Cliente de Supabase para código que se ejecuta en el servidor (Route Handlers,
// Server Actions y Server Components). Lee las cookies de la petición, así que:
// - no se puede llamar dentro de `use cache` (Next lanza un error);
// - en Server Components debe quedar detrás de un <Suspense> (cacheComponents).
export async function createClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

  if (!url) {
    throw new Error("Falta la variable de entorno NEXT_PUBLIC_SUPABASE_URL");
  }
  if (!key) {
    throw new Error("Falta la variable de entorno NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY");
  }

  const cookieStore = await cookies();

  return createServerClient(url, key, {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet) {
        try {
          cookiesToSet.forEach(({ name, value, options }) => cookieStore.set(name, value, options));
        } catch {
          // Next no permite escribir cookies durante el render de un Server
          // Component. Es esperado: la escritura solo funciona en Route Handlers
          // y Server Actions (el refresco de sesión llegará con el proxy en la
          // spec de autenticación).
        }
      },
    },
  });
}
