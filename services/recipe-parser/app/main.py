import logging
from contextlib import asynccontextmanager

from fastapi import Depends, FastAPI, HTTPException
from ingredient_parser import parse_ingredient

from .auth import verify_token
from .image_extraction import extract_recipe_from_images
from .models import ParseImageRequest, ParseRequest, ParsedRecipe
from .parsing import SSRFError, build_recipe_from_images, parse_recipe, validate_url

logging.basicConfig(level=logging.INFO)
log = logging.getLogger(__name__)


def dev():
    import uvicorn

    uvicorn.run("app.main:app", host="0.0.0.0", port=8000, reload=True)


@asynccontextmanager
async def lifespan(app: FastAPI):
    parse_ingredient("1 cup flour", string_units=True)
    yield


app = FastAPI(title="Recipe Parser", lifespan=lifespan)


@app.post("/parse", response_model=ParsedRecipe)
def parse(
    request: ParseRequest, _token: dict = Depends(verify_token)
) -> ParsedRecipe:
    try:
        validate_url(str(request.url))
    except SSRFError as e:
        raise HTTPException(status_code=400, detail=str(e))
    try:
        return parse_recipe(request.html, str(request.url))
    except Exception:
        raise HTTPException(
            status_code=422,
            detail="Failed to parse recipe. Please check the URL and try again.",
        )


@app.post("/parse-image", response_model=ParsedRecipe)
def parse_image(
    request: ParseImageRequest, _token: dict = Depends(verify_token)
) -> ParsedRecipe:
    try:
        result = extract_recipe_from_images(request.images)
        return build_recipe_from_images(result)
    except Exception:
        log.exception("Image parsing failed")
        raise HTTPException(
            status_code=422,
            detail="Failed to parse recipe from image. Please try again.",
        )
