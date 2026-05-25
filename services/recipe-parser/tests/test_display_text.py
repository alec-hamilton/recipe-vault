import pytest

from app.parsing import build_display_text


@pytest.mark.parametrize(
    "raw_text, expected",
    [
        ("2 cups flour, sifted", "**{2} cups** flour, sifted"),
        ("400g tinned tomatoes, drained", "**{400}g** tinned tomatoes, drained"),
        ("100ml double cream", "**{100}ml** double cream"),
        ("Zest of a lemon", "Zest of a lemon"),
        ("Salt and pepper to taste", "Salt and pepper to taste"),
        ("Juice of 2 limes", "Juice of **{2}** limes"),
        ("1 large egg, beaten", "**{1}** **large** egg, beaten"),
        ("1-2 tablespoons olive oil", "**{1-2} tablespoons** olive oil"),
        ("½ cup sugar", "**{½} cup** sugar"),
        ("1½ cups flour", "**{1½} cups** flour"),
        (
            "3 sticks of celery, sliced at an angle into roughly 1cm-thick slices (200g)",
            "**{3} sticks** of celery, sliced at an angle into roughly 1cm-thick slices (**{200}g**)",
        ),
        (
            "2 carrots, peeled and roughly cut into 1 ½ cm cubes (220g)",
            "**{2}** carrots, peeled and roughly cut into 1 ½ cm cubes (**{220}g**)",
        ),
        (
            "2 1/2 cups flour",
            "**{2 1/2} cups** flour",
        ),
    ],
)
def test_build_display_text(raw_text, expected):
    assert build_display_text(raw_text) == expected
