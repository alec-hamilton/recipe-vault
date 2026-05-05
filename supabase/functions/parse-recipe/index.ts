import { authenticatedRequest } from "../_shared/authenticated-request.ts";
import { enrichIngredients } from "./parse-ingredients.ts";
import { parseRecipeFromHtml } from "./parse-recipe.ts";
import { validateUrlTarget } from "./validate-url.ts";

Deno.serve(async (req) => {
  const auth = await authenticatedRequest(req);
  if (!auth.ok) return auth.response;

  const { body } = auth;
  const url = (body as Record<string, unknown>)?.url;

  if (!url || typeof url !== "string") {
    return new Response(JSON.stringify({ error: "Missing url field" }), {
      status: 400,
      headers: { "Content-Type": "application/json" },
    });
  }

  let parsedUrl: URL;
  try {
    parsedUrl = new URL(url);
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
    const response = await fetch(url, {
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
    const recipe = parseRecipeFromHtml(html, url);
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
