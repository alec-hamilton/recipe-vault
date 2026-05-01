import { assertEquals } from "@std/assert/equals";
import { assertThrows } from "@std/assert/throws";
import { parseRecipeFromHtml } from "./parse-recipe.ts";

Deno.test("parses a simple JSON-LD Recipe into ParsedRecipe", () => {
  const html = `
    <html>
    <head>
      <script type="application/ld+json">
      {
        "@context": "https://schema.org",
        "@type": "Recipe",
        "name": "Classic Pancakes",
        "recipeIngredient": [
          "2 cups flour",
          "1 cup milk",
          "2 eggs"
        ],
        "recipeInstructions": [
          {
            "@type": "HowToStep",
            "text": "Mix dry ingredients."
          },
          {
            "@type": "HowToStep",
            "text": "Add wet ingredients and stir."
          }
        ]
      }
      </script>
    </head>
    <body></body>
    </html>
  `;

  const result = parseRecipeFromHtml(html, "https://example.com/pancakes");

  assertEquals(result.title, "Classic Pancakes");
  assertEquals(result.source_url, "https://example.com/pancakes");
  assertEquals(result.ingredients.length, 3);
  assertEquals(result.ingredients[0], {
    raw_text: "2 cups flour",
    position: 0,
  });
  assertEquals(result.ingredients[2], {
    raw_text: "2 eggs",
    position: 2,
  });
  assertEquals(result.steps.length, 2);
  assertEquals(result.steps[0], {
    instruction: "Mix dry ingredients.",
    position: 0,
  });
  assertEquals(result.steps[1], {
    instruction: "Add wet ingredients and stir.",
    position: 1,
  });
});

Deno.test("finds Recipe nested inside @graph array", () => {
  const html = `
    <html>
    <head>
      <script type="application/ld+json">
      {
        "@context": "https://schema.org",
        "@graph": [
          {
            "@type": "WebPage",
            "name": "My Food Blog"
          },
          {
            "@type": "Recipe",
            "name": "Spaghetti Bolognese",
            "recipeIngredient": ["500g spaghetti", "400g beef mince"],
            "recipeInstructions": [
              { "@type": "HowToStep", "text": "Boil the pasta." }
            ]
          }
        ]
      }
      </script>
    </head>
    <body></body>
    </html>
  `;

  const result = parseRecipeFromHtml(html, "https://example.com/bolognese");

  assertEquals(result.title, "Spaghetti Bolognese");
  assertEquals(result.ingredients.length, 2);
  assertEquals(result.ingredients[0].raw_text, "500g spaghetti");
  assertEquals(result.steps[0].instruction, "Boil the pasta.");
});

Deno.test("normalizes description, image string, author string, servings, and durations", () => {
  const html = `
    <html><head><script type="application/ld+json">
    {
      "@type": "Recipe",
      "name": "Soup",
      "description": "A warm bowl of soup.",
      "image": "https://example.com/soup.jpg",
      "author": "Jamie Oliver",
      "recipeYield": "4 servings",
      "prepTime": "PT15M",
      "cookTime": "PT1H30M",
      "recipeIngredient": ["1 onion", "2 carrots", "500ml stock"],
      "recipeInstructions": [
        { "@type": "HowToStep", "text": "Dice the onion and carrots." },
        { "@type": "HowToStep", "text": "Sauté vegetables for 5 minutes." },
        { "@type": "HowToStep", "text": "Add stock and simmer for 20 minutes." },
        { "@type": "HowToStep", "text": "Blend until smooth and serve." }
      ]
    }
    </script></head><body></body></html>
  `;

  const result = parseRecipeFromHtml(html, "https://example.com/soup");

  assertEquals(result.description, "A warm bowl of soup.");
  assertEquals(result.image_url, "https://example.com/soup.jpg");
  assertEquals(result.source_name, "Jamie Oliver");
  assertEquals(result.servings, 4);
  assertEquals(result.prep_time_minutes, 15);
  assertEquals(result.cook_time_minutes, 90);
  assertEquals(result.ingredients.length, 3);
  assertEquals(result.steps.length, 4);
  assertEquals(result.steps[0], {
    instruction: "Dice the onion and carrots.",
    position: 0,
  });
  assertEquals(result.steps[1], {
    instruction: "Sauté vegetables for 5 minutes.",
    position: 1,
  });
  assertEquals(result.steps[2], {
    instruction: "Add stock and simmer for 20 minutes.",
    position: 2,
  });
  assertEquals(result.steps[3], {
    instruction: "Blend until smooth and serve.",
    position: 3,
  });
});

Deno.test("normalizes image as array of strings (takes first)", () => {
  const html = `
    <html><head><script type="application/ld+json">
    {
      "@type": "Recipe",
      "name": "Tacos",
      "image": ["https://example.com/tacos-1.jpg", "https://example.com/tacos-2.jpg"],
      "recipeIngredient": ["tortillas", "beef", "salsa"],
      "recipeInstructions": [
        { "@type": "HowToStep", "text": "Brown the beef." },
        { "@type": "HowToStep", "text": "Warm the tortillas." },
        { "@type": "HowToStep", "text": "Assemble tacos with salsa." }
      ]
    }
    </script></head><body></body></html>
  `;

  const result = parseRecipeFromHtml(html, "https://example.com/tacos");
  assertEquals(result.image_url, "https://example.com/tacos-1.jpg");
  assertEquals(result.steps.length, 3);
  assertEquals(result.steps[2], {
    instruction: "Assemble tacos with salsa.",
    position: 2,
  });
});

Deno.test("normalizes image as ImageObject", () => {
  const html = `
    <html><head><script type="application/ld+json">
    {
      "@type": "Recipe",
      "name": "Curry",
      "image": { "@type": "ImageObject", "url": "https://example.com/curry.jpg" },
      "recipeIngredient": ["rice", "curry paste", "coconut milk"],
      "recipeInstructions": [
        { "@type": "HowToStep", "text": "Cook the rice." },
        { "@type": "HowToStep", "text": "Fry curry paste until fragrant." },
        { "@type": "HowToStep", "text": "Add coconut milk and simmer." }
      ]
    }
    </script></head><body></body></html>
  `;

  const result = parseRecipeFromHtml(html, "https://example.com/curry");
  assertEquals(result.image_url, "https://example.com/curry.jpg");
  assertEquals(result.steps.length, 3);
  assertEquals(result.steps[1], {
    instruction: "Fry curry paste until fragrant.",
    position: 1,
  });
});

Deno.test("normalizes image as array of ImageObjects", () => {
  const html = `
    <html><head><script type="application/ld+json">
    {
      "@type": "Recipe",
      "name": "Salmon",
      "image": [
        { "@type": "ImageObject", "url": "https://example.com/salmon-400.jpg", "width": 400 },
        { "@type": "ImageObject", "url": "https://example.com/salmon-800.jpg", "width": 800 }
      ],
      "recipeIngredient": ["salmon", "spices"],
      "recipeInstructions": [
        { "@type": "HowToStep", "text": "Season the salmon." },
        { "@type": "HowToStep", "text": "Bake for 20 minutes." }
      ]
    }
    </script></head><body></body></html>
  `;

  const result = parseRecipeFromHtml(html, "https://example.com/salmon");
  assertEquals(result.image_url, "https://example.com/salmon-400.jpg");
});

Deno.test("normalizes author as Person object", () => {
  const html = `
    <html><head><script type="application/ld+json">
    {
      "@type": "Recipe",
      "name": "Salad",
      "author": { "@type": "Person", "name": "Yotam Ottolenghi" },
      "recipeIngredient": ["lettuce", "tomatoes", "cucumber"],
      "recipeInstructions": [
        { "@type": "HowToStep", "text": "Wash and chop vegetables." },
        { "@type": "HowToStep", "text": "Toss with dressing." },
        { "@type": "HowToStep", "text": "Serve immediately." }
      ]
    }
    </script></head><body></body></html>
  `;

  const result = parseRecipeFromHtml(html, "https://example.com/salad");
  assertEquals(result.source_name, "Yotam Ottolenghi");
  assertEquals(result.steps.length, 3);
  assertEquals(result.steps[0], {
    instruction: "Wash and chop vegetables.",
    position: 0,
  });
});

Deno.test("normalizes author as array (takes first)", () => {
  const html = `
    <html><head><script type="application/ld+json">
    {
      "@type": "Recipe",
      "name": "Pizza",
      "author": [
        { "@type": "Person", "name": "Alice" },
        { "@type": "Person", "name": "Bob" }
      ],
      "recipeIngredient": ["dough", "tomato sauce", "mozzarella"],
      "recipeInstructions": [
        { "@type": "HowToStep", "text": "Roll out the dough." },
        { "@type": "HowToStep", "text": "Spread sauce and add cheese." },
        { "@type": "HowToStep", "text": "Bake at 220°C for 12 minutes." }
      ]
    }
    </script></head><body></body></html>
  `;

  const result = parseRecipeFromHtml(html, "https://example.com/pizza");
  assertEquals(result.source_name, "Alice");
  assertEquals(result.steps.length, 3);
  assertEquals(result.steps[2], {
    instruction: "Bake at 220°C for 12 minutes.",
    position: 2,
  });
});

Deno.test("normalizes plain string instructions", () => {
  const html = `
    <html><head><script type="application/ld+json">
    {
      "@type": "Recipe",
      "name": "Toast",
      "recipeIngredient": ["bread", "butter"],
      "recipeInstructions": [
        "Slice the bread.",
        "Toast until golden.",
        "Spread butter on top.",
        "Serve warm."
      ]
    }
    </script></head><body></body></html>
  `;

  const result = parseRecipeFromHtml(html, "https://example.com/toast");
  assertEquals(result.steps.length, 4);
  assertEquals(result.steps[0], {
    instruction: "Slice the bread.",
    position: 0,
  });
  assertEquals(result.steps[1], {
    instruction: "Toast until golden.",
    position: 1,
  });
  assertEquals(result.steps[2], {
    instruction: "Spread butter on top.",
    position: 2,
  });
  assertEquals(result.steps[3], { instruction: "Serve warm.", position: 3 });
});

Deno.test("normalizes HowToSection with nested HowToStep items", () => {
  const html = `
    <html><head><script type="application/ld+json">
    {
      "@type": "Recipe",
      "name": "Lasagna",
      "recipeIngredient": ["pasta sheets", "meat sauce", "béchamel"],
      "recipeInstructions": [
        {
          "@type": "HowToSection",
          "name": "Prepare the sauce",
          "itemListElement": [
            { "@type": "HowToStep", "text": "Brown the mince in a pan." },
            { "@type": "HowToStep", "text": "Add tomatoes and simmer for 30 minutes." }
          ]
        },
        {
          "@type": "HowToSection",
          "name": "Assemble and bake",
          "itemListElement": [
            { "@type": "HowToStep", "text": "Layer pasta, meat sauce, and béchamel." },
            { "@type": "HowToStep", "text": "Repeat layers until dish is full." },
            { "@type": "HowToStep", "text": "Bake at 180°C for 45 minutes." }
          ]
        }
      ]
    }
    </script></head><body></body></html>
  `;

  const result = parseRecipeFromHtml(html, "https://example.com/lasagna");
  assertEquals(result.steps.length, 5);
  assertEquals(result.steps[0], {
    instruction: "Brown the mince in a pan.",
    position: 0,
  });
  assertEquals(result.steps[1], {
    instruction: "Add tomatoes and simmer for 30 minutes.",
    position: 1,
  });
  assertEquals(result.steps[2], {
    instruction: "Layer pasta, meat sauce, and béchamel.",
    position: 2,
  });
  assertEquals(result.steps[3], {
    instruction: "Repeat layers until dish is full.",
    position: 3,
  });
  assertEquals(result.steps[4], {
    instruction: "Bake at 180°C for 45 minutes.",
    position: 4,
  });
});

Deno.test("throws when no JSON-LD script tags exist", () => {
  const html = `<html><head><title>Not a recipe</title></head><body><p>Hello</p></body></html>`;

  assertThrows(
    () => parseRecipeFromHtml(html, "https://example.com/nope"),
    Error,
    "No structured recipe data found on this page",
  );
});

Deno.test("throws when JSON-LD exists but has no Recipe type", () => {
  const html = `
    <html><head><script type="application/ld+json">
    {
      "@context": "https://schema.org",
      "@type": "Article",
      "name": "10 Best Recipes",
      "author": "Food Blog"
    }
    </script></head><body></body></html>
  `;

  assertThrows(
    () => parseRecipeFromHtml(html, "https://example.com/article"),
    Error,
    "No structured recipe data found on this page",
  );
});

Deno.test("finds JSON-LD when script tag has extra attributes before type", () => {
  const html = `
    <html><head>
      <script data-testid="page-schema" type="application/ld+json">
      {
        "@type": "Recipe",
        "name": "Lasagne",
        "recipeIngredient": ["pasta sheets", "beef mince", "tomato sauce"],
        "recipeInstructions": [
          { "@type": "HowToStep", "text": "Layer the ingredients." },
          { "@type": "HowToStep", "text": "Bake at 180°C for 40 minutes." }
        ]
      }
      </script>
    </head><body></body></html>
  `;

  const result = parseRecipeFromHtml(html, "https://example.com/lasagne");
  assertEquals(result.title, "Lasagne");
  assertEquals(result.ingredients.length, 3);
});

Deno.test("finds Recipe when @type is an array", () => {
  const html = `
    <html><head><script type="application/ld+json">
    {
      "@type": ["Recipe", "HowTo"],
      "name": "Granola",
      "recipeIngredient": ["oats", "honey", "nuts"],
      "recipeInstructions": [
        { "@type": "HowToStep", "text": "Mix ingredients." },
        { "@type": "HowToStep", "text": "Bake at 150°C for 30 minutes." }
      ]
    }
    </script></head><body></body></html>
  `;

  const result = parseRecipeFromHtml(html, "https://example.com/granola");
  assertEquals(result.title, "Granola");
  assertEquals(result.ingredients.length, 3);
  assertEquals(result.steps.length, 2);
});

Deno.test("parses recipeYield as array (takes first element)", () => {
  const html = `
    <html><head><script type="application/ld+json">
    {
      "@type": "Recipe",
      "name": "Cookies",
      "recipeYield": ["24", "24 cookies"],
      "recipeIngredient": ["flour", "sugar", "butter"],
      "recipeInstructions": [
        { "@type": "HowToStep", "text": "Mix and bake." }
      ]
    }
    </script></head><body></body></html>
  `;

  const result = parseRecipeFromHtml(html, "https://example.com/cookies");
  assertEquals(result.servings, 24);
});

Deno.test("skips malformed JSON-LD and parses valid block", () => {
  const html = `
    <html><head>
      <script type="application/ld+json">{ broken json !!!</script>
      <script type="application/ld+json">
      {
        "@type": "Recipe",
        "name": "Risotto",
        "recipeIngredient": ["rice", "stock", "parmesan"],
        "recipeInstructions": [
          { "@type": "HowToStep", "text": "Stir constantly." }
        ]
      }
      </script>
    </head><body></body></html>
  `;

  const result = parseRecipeFromHtml(html, "https://example.com/risotto");
  assertEquals(result.title, "Risotto");
  assertEquals(result.ingredients.length, 3);
});
