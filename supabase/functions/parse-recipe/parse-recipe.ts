import type { ParsedRecipe } from "../../../schemas/parsed-recipe.ts";

export function parseRecipeFromHtml(
  html: string,
  sourceUrl: string,
): ParsedRecipe {
  const jsonLdBlocks = html.match(
    /<script[^>]*type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi,
  );

  if (!jsonLdBlocks) {
    throw new Error("No structured recipe data found on this page");
  }

  for (const block of jsonLdBlocks) {
    const jsonMatch = block.match(/<script[^>]*>([\s\S]*?)<\/script>/i);
    if (!jsonMatch) continue;

    let data: unknown;
    try {
      data = JSON.parse(jsonMatch[1]);
    } catch {
      continue;
    }
    const recipe = findRecipe(data);
    if (recipe) {
      return normalize(recipe, sourceUrl);
    }
  }

  throw new Error("No structured recipe data found on this page");
}

function hasKey<K extends string>(
  obj: object,
  key: K,
): obj is Record<K, unknown> {
  return key in obj;
}

function isRecipeType(obj: object): boolean {
  if (!hasKey(obj, "@type")) return false;
  const type = obj["@type"];
  return Array.isArray(type) ? type.includes("Recipe") : type === "Recipe";
}

function findRecipe(data: unknown): Record<string, unknown> | null {
  if (Array.isArray(data)) {
    for (const item of data) {
      const found = findRecipe(item);
      if (found) return found;
    }
    return null;
  }

  if (data && typeof data === "object") {
    if (isRecipeType(data)) return data as Record<string, unknown>;
    if (hasKey(data, "@graph") && Array.isArray(data["@graph"])) {
      return findRecipe(data["@graph"]);
    }
    return null;
  }

  return null;
}

function normalize(
  recipe: Record<string, unknown>,
  sourceUrl: string,
): ParsedRecipe {
  const rawIngredients = Array.isArray(recipe.recipeIngredient)
    ? recipe.recipeIngredient
    : [];
  const ingredients = rawIngredients.map((text, i) => ({
    raw_text: String(text),
    position: i,
  }));

  const steps = normalizeSteps(recipe.recipeInstructions);

  const result: ParsedRecipe = {
    title: String(recipe.name ?? ""),
    source_url: sourceUrl,
    source_type: "url",
    ingredients,
    steps,
  };

  if (typeof recipe.description === "string") {
    result.description = recipe.description;
  }

  result.image_url = normalizeImage(recipe.image);
  result.source_name = normalizeAuthor(recipe.author);
  result.servings = parseServings(recipe.recipeYield);
  result.prep_time_minutes = parseDuration(recipe.prepTime);
  result.cook_time_minutes = parseDuration(recipe.cookTime);

  return result;
}

function normalizeImage(image: unknown): string | undefined {
  if (typeof image === "string") return image;
  if (Array.isArray(image)) return normalizeImage(image[0]);
  if (image && typeof image === "object" && hasKey(image, "url")) {
    if (typeof image.url === "string") return image.url;
  }
  return undefined;
}

function normalizeAuthor(author: unknown): string | undefined {
  if (typeof author === "string") return author;
  if (Array.isArray(author)) return normalizeAuthor(author[0]);
  if (author && typeof author === "object" && hasKey(author, "name")) {
    if (typeof author.name === "string") return author.name;
  }
  return undefined;
}

function parseServings(yield_: unknown): number | undefined {
  if (Array.isArray(yield_)) return parseServings(yield_[0]);
  const str =
    typeof yield_ === "string"
      ? yield_
      : typeof yield_ === "number"
        ? String(yield_)
        : undefined;
  if (!str) return undefined;
  const match = str.match(/(\d+)/);
  return match ? parseInt(match[1], 10) : undefined;
}

function parseDuration(duration: unknown): number | undefined {
  if (typeof duration !== "string") return undefined;
  const match = duration.match(/PT(?:(\d+)H)?(?:(\d+)M)?/);
  if (!match) return undefined;
  const hours = match[1] ? parseInt(match[1], 10) : 0;
  const minutes = match[2] ? parseInt(match[2], 10) : 0;
  return hours * 60 + minutes || undefined;
}

function normalizeSteps(instructions: unknown): ParsedRecipe["steps"] {
  if (!Array.isArray(instructions)) return [];

  const flat = flattenInstructions(instructions);
  return flat.map((text, i) => ({ instruction: text, position: i }));
}

function flattenInstructions(items: unknown[]): string[] {
  const result: string[] = [];
  for (const item of items) {
    if (typeof item === "string") {
      result.push(item);
    } else if (item && typeof item === "object" && hasKey(item, "@type")) {
      if (
        item["@type"] === "HowToStep" &&
        hasKey(item, "text") &&
        typeof item.text === "string"
      ) {
        result.push(item.text);
      } else if (
        item["@type"] === "HowToSection" &&
        hasKey(item, "itemListElement") &&
        Array.isArray(item.itemListElement)
      ) {
        result.push(...flattenInstructions(item.itemListElement));
      }
    }
  }
  return result;
}
