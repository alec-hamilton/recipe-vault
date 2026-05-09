import { createClient } from "@supabase/supabase-js";
import { authenticatedRequest } from "../_shared/authenticated-request.ts";

const JSON_HEADERS = { "Content-Type": "application/json" };

Deno.serve(async (req) => {
  const auth = await authenticatedRequest(req);
  if (!auth.ok) return auth.response;

  const {
    data: { user },
  } = await auth.supabase.auth.getUser();

  if (!user) {
    return new Response(JSON.stringify({ error: "User not found" }), {
      status: 401,
      headers: JSON_HEADERS,
    });
  }

  // biome-ignore lint/style/noNonNullAssertion: env vars guaranteed by Supabase runtime
  const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
  // biome-ignore lint/style/noNonNullAssertion: env vars guaranteed by Supabase runtime
  const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;

  const serviceClient = createClient(supabaseUrl, serviceRoleKey);
  const { error } = await serviceClient.auth.admin.deleteUser(user.id);

  if (error) {
    return new Response(JSON.stringify({ error: "Failed to delete account" }), {
      status: 500,
      headers: JSON_HEADERS,
    });
  }

  return new Response(JSON.stringify({ success: true }), {
    status: 200,
    headers: JSON_HEADERS,
  });
});
