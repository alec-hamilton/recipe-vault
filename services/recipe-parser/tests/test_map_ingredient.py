from app.parsing import map_ingredient


class TestMapIngredient:
    def test_simple_ingredient_with_quantity_and_unit(self):
        ing = map_ingredient("2 cups flour", position=0)
        assert ing.name == "flour"
        assert ing.quantity == 2.0
        assert ing.unit == "cup"
        assert ing.position == 0

    def test_ingredient_with_preparation(self):
        ing = map_ingredient("2 garlic cloves, minced", position=0)
        assert ing.name is not None
        assert "garlic" in ing.name
        assert ing.preparation == "minced"

    def test_ingredient_with_no_quantity(self):
        ing = map_ingredient("salt and pepper to taste", position=0)
        assert ing.raw_text == "salt and pepper to taste"
        assert ing.quantity is None

    def test_range_quantity(self):
        ing = map_ingredient("1-2 tablespoons olive oil", position=0)
        assert ing.quantity == 1.0
        assert ing.quantity_max == 2.0
        assert ing.unit == "tablespoon"

    def test_group_metadata_passed_through(self):
        ing = map_ingredient("100g butter", position=3, group_name="For the pastry", group_position=1)
        assert ing.group_name == "For the pastry"
        assert ing.group_position == 1
        assert ing.position == 3

    def test_aisle_passed_through(self):
        ing = map_ingredient("200g chicken", position=0, aisle="Meat & Fish")
        assert ing.aisle == "Meat & Fish"

    def test_display_text_has_bold_markers(self):
        ing = map_ingredient("2 cups flour", position=0)
        assert "**" in ing.display_text
        assert "{2}" in ing.display_text

    def test_metric_weight_ingredient(self):
        ing = map_ingredient("400g tinned tomatoes", position=0)
        assert ing.quantity == 400.0
        assert ing.name is not None

    def test_fractional_quantity(self):
        ing = map_ingredient("½ cup sugar", position=0)
        assert ing.quantity == 0.5
        assert ing.unit == "cup"

    def test_amounts_list_populated(self):
        ing = map_ingredient("2 cups flour", position=0)
        assert len(ing.amounts) >= 1
        assert ing.amounts[0].quantity == 2.0
