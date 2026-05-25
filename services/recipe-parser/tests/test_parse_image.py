from fastapi.testclient import TestClient

import base64

from app.auth import verify_token
from app.image_extraction import (
    ImageExtractionResult,
    ImageIngredient,
    ImageIngredientGroup,
    _detect_mime,
)
from app.main import app
from app.models import ExtractionStep
from app.parsing import build_recipe_from_images

app.dependency_overrides[verify_token] = lambda: {"sub": "test-user"}
client = TestClient(app, raise_server_exceptions=False)


def test_rejects_empty_images_list():
    response = client.post("/parse-image", json={"images": []})
    assert response.status_code == 422


def test_rejects_more_than_three_images():
    response = client.post("/parse-image", json={"images": ["a", "b", "c", "d"]})
    assert response.status_code == 422


def test_rejects_empty_string_image():
    response = client.post("/parse-image", json={"images": ["valid", ""]})
    assert response.status_code == 422


def test_rejects_missing_images_field():
    response = client.post("/parse-image", json={})
    assert response.status_code == 422


def test_build_recipe_sets_source_type_photo():
    result = ImageExtractionResult(
        title="Pasta",
        ingredient_groups=[
            ImageIngredientGroup(ingredients=[
                ImageIngredient(raw_text="200g pasta", aisle="Tins, Cans & Packets"),
            ]),
        ],
        steps=[ExtractionStep(instruction="Boil the pasta")],
    )
    recipe = build_recipe_from_images(result)
    assert recipe.source_type == "photo"


def test_build_recipe_maps_ingredient_groups_and_aisles():
    result = ImageExtractionResult(
        title="Curry",
        ingredient_groups=[
            ImageIngredientGroup(
                name="For the sauce",
                ingredients=[
                    ImageIngredient(raw_text="400g can chopped tomatoes", aisle="Tins, Cans & Packets"),
                    ImageIngredient(raw_text="200ml coconut milk", aisle="Tins, Cans & Packets"),
                ],
            ),
            ImageIngredientGroup(
                name="To serve",
                ingredients=[
                    ImageIngredient(raw_text="basmati rice", aisle="Tins, Cans & Packets"),
                ],
            ),
        ],
        steps=[ExtractionStep(instruction="Cook it")],
    )
    recipe = build_recipe_from_images(result)

    assert len(recipe.ingredients) == 3
    assert recipe.ingredients[0].position == 0
    assert recipe.ingredients[0].group_name == "For the sauce"
    assert recipe.ingredients[0].group_position == 0
    assert recipe.ingredients[0].aisle == "Tins, Cans & Packets"
    assert recipe.ingredients[1].position == 1
    assert recipe.ingredients[1].group_name == "For the sauce"
    assert recipe.ingredients[2].position == 2
    assert recipe.ingredients[2].group_name == "To serve"
    assert recipe.ingredients[2].group_position == 1


def test_build_recipe_maps_steps_and_metadata():
    result = ImageExtractionResult(
        title="Pancakes",
        description="Fluffy American pancakes",
        source_name="Delia Smith",
        servings=4,
        prep_time_minutes=10,
        cook_time_minutes=15,
        ingredient_groups=[
            ImageIngredientGroup(ingredients=[
                ImageIngredient(raw_text="2 cups flour", aisle="Tins, Cans & Packets"),
            ]),
        ],
        steps=[
            ExtractionStep(instruction="Mix dry ingredients"),
            ExtractionStep(instruction="Add wet ingredients"),
            ExtractionStep(instruction="Cook on griddle"),
        ],
    )
    recipe = build_recipe_from_images(result)

    assert recipe.title == "Pancakes"
    assert recipe.description == "Fluffy American pancakes"
    assert recipe.source_name == "Delia Smith"
    assert recipe.servings == 4
    assert recipe.prep_time_minutes == 10
    assert recipe.cook_time_minutes == 15
    assert len(recipe.steps) == 3
    assert recipe.steps[0].instruction == "Mix dry ingredients"
    assert recipe.steps[0].position == 0
    assert recipe.steps[2].position == 2


def test_detect_mime_identifies_png():
    png_header = b"\x89PNG\r\n\x1a\n" + b"\x00" * 8
    assert _detect_mime(base64.b64encode(png_header).decode()) == "image/png"


def test_detect_mime_identifies_jpeg():
    jpeg_header = b"\xff\xd8\xff\xe0" + b"\x00" * 12
    assert _detect_mime(base64.b64encode(jpeg_header).decode()) == "image/jpeg"


def test_detect_mime_falls_back_to_jpeg():
    unknown = b"\x00\x00\x00\x00" + b"\x00" * 12
    assert _detect_mime(base64.b64encode(unknown).decode()) == "image/jpeg"
