import { authenticatedRequest } from "../_shared/authenticated-request.ts";
import { parseRecipeFromImages } from "./parse-recipe-image.ts";
import { validateImageRequest } from "./validate-request.ts";

Deno.serve(async (req) => {
  const auth = await authenticatedRequest(req);
  if (!auth.ok) return auth.response;

  const validation = validateImageRequest(auth.body);
  if (!validation.ok) {
    return new Response(JSON.stringify({ error: validation.error }), {
      status: validation.status,
      headers: { "Content-Type": "application/json" },
    });
  }

  try {
    const recipe = await parseRecipeFromImages(validation.images);
    return new Response(JSON.stringify(recipe), {
      status: 200,
      headers: { "Content-Type": "application/json" },
    });
  } catch (err) {
    console.error("Recipe extraction failed:", err);
    const message =
      err instanceof Error
        ? err.message
        : "Failed to extract recipe from images";
    return new Response(JSON.stringify({ error: message }), {
      status: 422,
      headers: { "Content-Type": "application/json" },
    });
  }
});
