import { createClient as createSupabaseClient } from "@supabase/supabase-js";

// Cliente de Supabase con la clave secreta: omite RLS, así que SOLO debe usarse
// en el servidor (hoy, únicamente la Server Action que guarda puntuaciones).
// - La variable no lleva prefijo NEXT_PUBLIC_, por lo que Next no la expone al navegador.
// - Nunca lo importes desde un archivo con "use client".
// - No usa cookies ni sesión: es una credencial de servicio, no de usuario.
export function createAdminClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SECRET_KEY;

  if (!url) {
    throw new Error("Falta la variable de entorno NEXT_PUBLIC_SUPABASE_URL");
  }
  if (!key) {
    throw new Error("Falta la variable de entorno SUPABASE_SECRET_KEY");
  }

  return createSupabaseClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}
