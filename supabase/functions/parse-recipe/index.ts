import { createClient } from "@supabase/supabase-js";
import { enrichIngredients } from "./parse-ingredients.ts";
import { parseRecipeFromHtml } from "./parse-recipe.ts";
import { validateUrlTarget } from "./validate-url.ts";

// biome-ignore lint/style/noNonNullAssertion: <>
const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
// biome-ignore lint/style/noNonNullAssertion: <>
const supabaseAnonKey = Deno.env.get("SUPABASE_ANON_KEY")!;
// TODO: create a wrapper for the supabase client and Auth
Deno.serve(async (req) => {
  if (req.method !== "POST") {
    return new Response(JSON.stringify({ error: "Method not allowed" }), {
      status: 405,
      headers: { "Content-Type": "application/json" },
    });
  }

  const authHeader =
    req.headers.get("Authorization") ?? req.headers.get("authorization");
  if (!authHeader) {
    return new Response(JSON.stringify({ error: "Missing authorization" }), {
      status: 401,
      headers: { "Content-Type": "application/json" },
    });
  }

  const supabase = createClient(supabaseUrl, supabaseAnonKey, {
    global: { headers: { Authorization: authHeader } },
  });
  const { error: authError } = await supabase.auth.getUser();
  if (authError) {
    return new Response(JSON.stringify({ error: "Invalid authorization" }), {
      status: 401,
      headers: { "Content-Type": "application/json" },
    });
  }

  let body: { url?: string };
  try {
    body = await req.json();
  } catch {
    return new Response(JSON.stringify({ error: "Invalid JSON body" }), {
      status: 400,
      headers: { "Content-Type": "application/json" },
    });
  }

  if (!body.url || typeof body.url !== "string") {
    return new Response(JSON.stringify({ error: "Missing url field" }), {
      status: 400,
      headers: { "Content-Type": "application/json" },
    });
  }

  let parsedUrl: URL;
  try {
    parsedUrl = new URL(body.url);
  } catch {
    return new Response(JSON.stringify({ error: "Invalid URL" }), {
      status: 400,
      headers: { "Content-Type": "application/json" },
    });
  }

  if (parsedUrl.protocol !== "https:") {
    return new Response(
      JSON.stringify({ error: "URL must use HTTPS" }),
      {
        status: 400,
        headers: { "Content-Type": "application/json" },
      },
    );
  }

  const urlError = await validateUrlTarget(parsedUrl);
  if (urlError) {
    return new Response(JSON.stringify({ error: urlError }), {
      status: 400,
      headers: { "Content-Type": "application/json" },
    });
  }

  let html: string;
  try {
    const response = await fetch(body.url, {
      headers: {
        "User-Agent":
          "Mozilla/5.0 (compatible; RecipeVault/1.0; +https://recipevault.app)",
      },
      signal: AbortSignal.timeout(10_000),
      redirect: "follow",
    });

    const finalUrl = new URL(response.url);
    if (finalUrl.protocol !== "https:") {
      return new Response(
        JSON.stringify({ error: "Redirect target must use HTTPS" }),
        { status: 400, headers: { "Content-Type": "application/json" } },
      );
    }
    const redirectError = await validateUrlTarget(finalUrl);
    if (redirectError) {
      return new Response(JSON.stringify({ error: redirectError }), {
        status: 400,
        headers: { "Content-Type": "application/json" },
      });
    }

    html = await response.text();
  } catch {
    return new Response(
      JSON.stringify({ error: "Failed to fetch the provided URL" }),
      { status: 502, headers: { "Content-Type": "application/json" } },
    );
  }

  try {
    const recipe = parseRecipeFromHtml(html, body.url);
    const enriched = await enrichIngredients(recipe);
    return new Response(JSON.stringify(enriched), {
      status: 200,
      headers: { "Content-Type": "application/json" },
    });
  } catch {
    return new Response(
      JSON.stringify({
        error: "No structured recipe data found on this page",
      }),
      { status: 422, headers: { "Content-Type": "application/json" } },
    );
  }
});
