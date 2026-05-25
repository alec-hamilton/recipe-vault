import base64
import json
import logging
from typing import Literal

import litellm
from pydantic import BaseModel

from .models import ExtractionStep

AISLES = [
    "Fresh Fruit, Veg & Flowers",
    "Meat & Fish",
    "Dairy, Eggs & Chilled",
    "Bakery",
    "Tins, Cans & Packets",
    "Spices & Condiments",
    "Frozen",
    "Household",
    "Other",
]

SIGNATURES = {
    b"\x89PNG": "image/png",
    b"\xff\xd8\xff": "image/jpeg",
    b"RIFF": "image/webp",
    b"GIF8": "image/gif",
}


def _detect_mime(b64: str) -> str:
    header = base64.b64decode(b64[:16])
    for sig, mime in SIGNATURES.items():
        if header[: len(sig)] == sig:
            return mime
    return "image/jpeg"

log = logging.getLogger(__name__)

MODEL = "anthropic/claude-sonnet-4-6"

SYSTEM_PROMPT = f"""You are a recipe extraction assistant. You are given one or more photographs of a recipe from a cookbook or printed page. Extract the complete recipe into structured data.

Rules:
- Extract the recipe title exactly as printed.
- If the cookbook name or author is visible, set source_name.
- Extract ALL ingredients in the order they appear, grouped by section headings (e.g. "For the sauce", "For the dough"). If there are no section headings, return a single group with name set to null.
- For each ingredient, extract:
  - raw_text: the full line as written (e.g. "2 large garlic cloves, crushed")
  - aisle: assign exactly one of these supermarket aisles: {", ".join(f'"{a}"' for a in AISLES)}
- Extract ALL steps in order. Each step should be a complete instruction.
- If the recipe spans multiple images, combine them into a single coherent recipe.
- Ignore advertisements, page numbers, unrelated sidebar content, and other recipes on the same page.
- If prep time, cook time, or servings are stated, extract them.

Aisle examples:
- "400g can chopped tomatoes" → aisle: "Tins, Cans & Packets"
- "2 large garlic cloves" → aisle: "Fresh Fruit, Veg & Flowers"
- "250g chicken breast" → aisle: "Meat & Fish"
- "200ml double cream" → aisle: "Dairy, Eggs & Chilled"
- "1 tsp ground cumin" → aisle: "Spices & Condiments"
- "sourdough loaf" → aisle: "Bakery\""""


Aisle = Literal[tuple(AISLES)]


class ImageIngredient(BaseModel):
    raw_text: str
    aisle: Aisle


class ImageIngredientGroup(BaseModel):
    name: str | None = None
    ingredients: list[ImageIngredient]


class ImageExtractionResult(BaseModel):
    title: str
    description: str | None = None
    source_name: str | None = None
    servings: int | None = None
    prep_time_minutes: int | None = None
    cook_time_minutes: int | None = None
    ingredient_groups: list[ImageIngredientGroup]
    steps: list[ExtractionStep]


def extract_recipe_from_images(base64_images: list[str]) -> ImageExtractionResult:
    log.info("Image extraction with %d image(s)", len(base64_images))

    image_content = [
        {
            "type": "image_url",
            "image_url": {"url": f"data:{_detect_mime(img)};base64,{img}"},
        }
        for img in base64_images
    ]

    response = litellm.completion(
        model=MODEL,
        messages=[
            {"role": "system", "content": SYSTEM_PROMPT},
            {"role": "user", "content": image_content},
        ],
        response_format=ImageExtractionResult,
    )

    content = response.choices[0].message.content
    if not content:
        raise ValueError("LLM did not return structured recipe data")
    return ImageExtractionResult.model_validate(json.loads(content))
