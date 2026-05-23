import logging
from contextlib import asynccontextmanager

from fastapi import Depends, FastAPI, HTTPException
from ingredient_parser import parse_ingredient

from .auth import verify_token
from .models import ParseRequest, ParsedRecipe
from .parsing import SSRFError, parse_recipe, validate_url

logging.basicConfig(level=logging.INFO)


def dev():
    import uvicorn

    uvicorn.run("app.main:app", host="0.0.0.0", port=8000, reload=True)


@asynccontextmanager
async def lifespan(app: FastAPI):
    parse_ingredient("1 cup flour", string_units=True)
    yield


app = FastAPI(title="Recipe Parser", lifespan=lifespan)


@app.post("/parse", response_model=ParsedRecipe)
async def parse(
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
