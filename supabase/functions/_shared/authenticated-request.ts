import { createClient, type SupabaseClient } from "@supabase/supabase-js";

type Success = { ok: true; body: unknown; supabase: SupabaseClient };
type Failure = { ok: false; response: Response };

const JSON_HEADERS = { "Content-Type": "application/json" };

// biome-ignore lint/style/noNonNullAssertion: env vars guaranteed by Supabase runtime
const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
// biome-ignore lint/style/noNonNullAssertion: env vars guaranteed by Supabase runtime
const supabaseAnonKey = Deno.env.get("SUPABASE_ANON_KEY")!;

export async function authenticatedRequest(
  req: Request,
): Promise<Success | Failure> {
  if (req.method !== "POST") {
    return {
      ok: false,
      response: new Response(
        JSON.stringify({ error: "Method not allowed" }),
        { status: 405, headers: JSON_HEADERS },
      ),
    };
  }

  const authHeader =
    req.headers.get("Authorization") ?? req.headers.get("authorization");
  if (!authHeader) {
    return {
      ok: false,
      response: new Response(
        JSON.stringify({ error: "Missing authorization" }),
        { status: 401, headers: JSON_HEADERS },
      ),
    };
  }

  const supabase = createClient(supabaseUrl, supabaseAnonKey, {
    global: { headers: { Authorization: authHeader } },
  });
  const { error: authError } = await supabase.auth.getUser();
  if (authError) {
    return {
      ok: false,
      response: new Response(
        JSON.stringify({ error: "Invalid authorization" }),
        { status: 401, headers: JSON_HEADERS },
      ),
    };
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return {
      ok: false,
      response: new Response(
        JSON.stringify({ error: "Invalid JSON body" }),
        { status: 400, headers: JSON_HEADERS },
      ),
    };
  }

  return { ok: true, body, supabase };
}
