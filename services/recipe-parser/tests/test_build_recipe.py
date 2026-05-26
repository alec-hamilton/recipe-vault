from app.llm_extraction import LlmIngredientGroup, LlmRecipe
from app.models import ExtractionStep
from app.parsing import build_recipe_from_llm


def make_llm_recipe(**overrides):
    defaults = dict(
        title="Test Recipe",
        ingredient_groups=[
            LlmIngredientGroup(ingredients=["1 cup flour"]),
        ],
        steps=[ExtractionStep(instruction="Mix everything")],
    )
    defaults.update(overrides)
    return LlmRecipe(**defaults)


class TestBuildRecipeFromLlm:
    def test_maps_title_and_source_url(self):
        recipe = build_recipe_from_llm(make_llm_recipe(title="Pasta"), "https://example.com")
        assert recipe.title == "Pasta"
        assert recipe.source_url == "https://example.com"

    def test_maps_optional_metadata(self):
        recipe = build_recipe_from_llm(
            make_llm_recipe(
                description="A great dish",
                image_url="https://img.com/photo.jpg",
                source_name="AllRecipes",
                servings=4,
                prep_time_minutes=10,
                cook_time_minutes=30,
            ),
            "https://example.com",
        )
        assert recipe.description == "A great dish"
        assert recipe.image_url == "https://img.com/photo.jpg"
        assert recipe.source_name == "AllRecipes"
        assert recipe.servings == 4
        assert recipe.prep_time_minutes == 10
        assert recipe.cook_time_minutes == 30

    def test_maps_ingredient_groups_with_positions(self):
        llm = make_llm_recipe(
            ingredient_groups=[
                LlmIngredientGroup(name="Sauce", ingredients=["400g tomatoes", "2 garlic cloves"]),
                LlmIngredientGroup(name="Pasta", ingredients=["500g spaghetti"]),
            ],
        )
        recipe = build_recipe_from_llm(llm, "https://example.com")

        assert len(recipe.ingredients) == 3
        assert recipe.ingredients[0].position == 0
        assert recipe.ingredients[0].group_name == "Sauce"
        assert recipe.ingredients[0].group_position == 0
        assert recipe.ingredients[1].position == 1
        assert recipe.ingredients[1].group_name == "Sauce"
        assert recipe.ingredients[2].position == 2
        assert recipe.ingredients[2].group_name == "Pasta"
        assert recipe.ingredients[2].group_position == 1

    def test_maps_steps_with_positions(self):
        llm = make_llm_recipe(
            steps=[
                ExtractionStep(instruction="Boil water"),
                ExtractionStep(instruction="Add pasta"),
                ExtractionStep(instruction="Drain and serve"),
            ],
        )
        recipe = build_recipe_from_llm(llm, "https://example.com")

        assert len(recipe.steps) == 3
        assert recipe.steps[0].instruction == "Boil water"
        assert recipe.steps[0].position == 0
        assert recipe.steps[2].instruction == "Drain and serve"
        assert recipe.steps[2].position == 2

    def test_ingredients_are_parsed_through_map_ingredient(self):
        llm = make_llm_recipe(
            ingredient_groups=[
                LlmIngredientGroup(ingredients=["2 cups flour"]),
            ],
        )
        recipe = build_recipe_from_llm(llm, "https://example.com")

        ing = recipe.ingredients[0]
        assert ing.raw_text == "2 cups flour"
        assert ing.name == "flour"
        assert ing.quantity == 2.0
        assert ing.unit == "cup"

    def test_source_type_defaults_to_url(self):
        recipe = build_recipe_from_llm(make_llm_recipe(), "https://example.com")
        assert recipe.source_type == "url"

    def test_null_group_name_passed_through(self):
        llm = make_llm_recipe(
            ingredient_groups=[
                LlmIngredientGroup(name=None, ingredients=["1 egg"]),
            ],
        )
        recipe = build_recipe_from_llm(llm, "https://example.com")
        assert recipe.ingredients[0].group_name is None
