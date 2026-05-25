from typing import Annotated, Literal

from pydantic import BaseModel, Field, HttpUrl, StringConstraints


class ParseRequest(BaseModel):
    url: HttpUrl
    html: str


NonEmptyStr = Annotated[str, StringConstraints(min_length=1)]


class ParseImageRequest(BaseModel):
    images: list[NonEmptyStr] = Field(min_length=1, max_length=3)


class ExtractionStep(BaseModel):
    instruction: str


class IngredientAmount(BaseModel):
    quantity: float
    quantity_max: float | None = None
    unit: str | None = None
    is_approximate: bool = False
    is_range: bool = False


class ParsedIngredient(BaseModel):
    raw_text: str
    display_text: str
    name: str | None = None
    quantity: float | None = None
    quantity_max: float | None = None
    unit: str | None = None
    preparation: str | None = None
    size: str | None = None
    comment: str | None = None
    purpose: str | None = None
    amounts: list[IngredientAmount] = []
    aisle: str | None = None
    position: int
    group_name: str | None = None
    group_position: int | None = None


class ParsedStep(BaseModel):
    instruction: str
    position: int


class ParsedRecipe(BaseModel):
    title: str
    description: str | None = None
    image_url: str | None = None
    source_url: str | None = None
    source_type: Literal["url", "photo"] = "url"
    source_name: str | None = None
    servings: int | None = None
    prep_time_minutes: int | None = None
    cook_time_minutes: int | None = None
    ingredients: list[ParsedIngredient]
    steps: list[ParsedStep]
