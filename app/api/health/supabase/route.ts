import { createClient } from "@/lib/supabase/server";

type HealthResponse = { ok: true } | { ok: false; error: string };

// Diagnóstico de conexión con Supabase. No usa tablas: valida las variables de
// entorno (al crear el cliente), la lectura de cookies del servidor y, con una
// petición real a Auth, que la URL y la clave publicable son correctas.
export async function GET(): Promise<Response> {
  try {
    const supabase = await createClient();

    const { error: sessionError } = await supabase.auth.getSession();
    if (sessionError) throw sessionError;

    const res = await fetch(`${process.env.NEXT_PUBLIC_SUPABASE_URL}/auth/v1/health`, {
      headers: { apikey: process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY! },
      cache: "no-store",
    });
    if (!res.ok) {
      throw new Error(`Supabase Auth respondió con estado ${res.status}`);
    }

    return Response.json({ ok: true } satisfies HealthResponse);
  } catch (e) {
    const error = e instanceof Error ? e.message : "Error desconocido";
    return Response.json({ ok: false, error } satisfies HealthResponse, {
      status: 500,
    });
  }
}
