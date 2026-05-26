import ipaddress
import logging
import re
import socket
import time
from urllib.parse import urlparse

import httpx
from ingredient_parser import inspect_parser, parse_ingredient
from recipe_scrapers import scrape_html

from .image_extraction import ImageExtractionResult
from .llm_extraction import LlmRecipe, extract_recipe_from_html
from .models import (
    IngredientAmount,
    ParsedIngredient,
    ParsedRecipe,
    ParsedStep,
)

log = logging.getLogger(__name__)


def parse_recipe(html: str, url: str) -> ParsedRecipe:
    start = time.monotonic()
    log.info("Parsing recipe for %s", url)

    for source, source_html in _html_sources(html, url):
        try:
            scraper = scrape_html(source_html, org_url=url, supported_only=False)
            raw_ingredients = scraper.ingredients()
            raw_steps = scraper.instructions_list()
            if raw_ingredients and raw_steps:
                log.info("scrape_html succeeded for %s (source: %s)", url, source)
                recipe = build_recipe_from_scraper(scraper, url)
                elapsed = time.monotonic() - start
                log.info("Done: %d ingredients, %d steps in %.1fs", len(recipe.ingredients), len(recipe.steps), elapsed)
                return recipe
            log.info("scrape_html returned empty data for %s (source: %s)", url, source)
        except Exception as e:
            log.info("scrape_html failed for %s (source: %s): %s", url, source, e)

    log.info("All scraper sources exhausted for %s, trying LLM", url)
    llm_result = extract_recipe_from_html(html, url)
    recipe = build_recipe_from_llm(llm_result, url)
    elapsed = time.monotonic() - start
    log.info("LLM done: %d ingredients, %d steps in %.1fs", len(recipe.ingredients), len(recipe.steps), elapsed)
    return recipe


class SSRFError(Exception):
    pass


def validate_url(url: str) -> None:
    parsed = urlparse(url)
    if parsed.scheme not in ("http", "https"):
        raise SSRFError("URL must use HTTP or HTTPS")
    hostname = parsed.hostname
    if not hostname:
        raise SSRFError("URL has no hostname")
    try:
        addr_infos = socket.getaddrinfo(hostname, None, proto=socket.IPPROTO_TCP)
    except socket.gaierror:
        raise SSRFError("Could not resolve hostname")
    for _, _, _, _, sockaddr in addr_infos:
        ip = ipaddress.ip_address(sockaddr[0])
        if ip.is_private or ip.is_loopback or ip.is_link_local or ip.is_reserved:
            raise SSRFError("URL resolves to a private address")


def _check_redirect(response: httpx.Response) -> None:
    if response.is_redirect and response.next_request:
        validate_url(str(response.next_request.url))


def _html_sources(webview_html: str, url: str):
    try:
        validate_url(url)
        with httpx.Client(
            follow_redirects=True,
            timeout=10,
            headers={"User-Agent": "Mozilla/5.0 (compatible; RecipeParser/1.0)"},
            event_hooks={"response": [_check_redirect]},
        ) as client:
            response = client.get(url)
            response.raise_for_status()
        log.info("Server fetch succeeded for %s (%d bytes)", url, len(response.text))
        yield "server-fetch", response.text
    except SSRFError as e:
        log.warning("SSRF blocked for %s: %s", url, e)
    except Exception as e:
        log.info("Server fetch failed for %s: %s", url, e)

    yield "webview", webview_html


def build_recipe_from_scraper(scraper, url: str) -> ParsedRecipe:
    ingredients = []
    position = 0
    try:
        groups = scraper.ingredient_groups()
    except Exception:
        groups = [type("G", (), {"purpose": None, "ingredients": scraper.ingredients()})()]
    for group_position, group in enumerate(groups):
        group_name = group.purpose
        for raw in group.ingredients:
            ing = map_ingredient(raw, position, group_name, group_position)
            ingredients.append(ing)
            position += 1

    steps = [
        ParsedStep(instruction=text, position=i)
        for i, text in enumerate(scraper.instructions_list())
    ]

    prep, cook = resolve_times(scraper)

    return ParsedRecipe(
        title=scraper.title(),
        description=safe_call(scraper.description),
        image_url=safe_call(scraper.image),
        source_url=url,
        source_name=safe_call(scraper.host),
        servings=parse_yields(safe_call(scraper.yields)),
        prep_time_minutes=prep,
        cook_time_minutes=cook,
        ingredients=ingredients,
        steps=steps,
    )


def build_recipe_from_llm(llm_result: LlmRecipe, url: str) -> ParsedRecipe:
    ingredients = []
    position = 0
    for group_position, group in enumerate(llm_result.ingredient_groups):
        group_name = group.name
        for raw_text in group.ingredients:
            ing = map_ingredient(raw_text, position, group_name, group_position)
            ingredients.append(ing)
            position += 1

    steps = [
        ParsedStep(instruction=step.instruction, position=i)
        for i, step in enumerate(llm_result.steps)
    ]

    return ParsedRecipe(
        title=llm_result.title,
        description=llm_result.description,
        image_url=llm_result.image_url,
        source_url=url,
        source_name=llm_result.source_name,
        servings=llm_result.servings,
        prep_time_minutes=llm_result.prep_time_minutes,
        cook_time_minutes=llm_result.cook_time_minutes,
        ingredients=ingredients,
        steps=steps,
    )


def build_recipe_from_images(result: ImageExtractionResult) -> ParsedRecipe:
    ingredients = []
    position = 0
    for group_position, group in enumerate(result.ingredient_groups):
        group_name = group.name
        for img_ing in group.ingredients:
            ing = map_ingredient(
                img_ing.raw_text, position, group_name, group_position, img_ing.aisle,
            )
            ingredients.append(ing)
            position += 1

    steps = [
        ParsedStep(instruction=step.instruction, position=i)
        for i, step in enumerate(result.steps)
    ]

    return ParsedRecipe(
        title=result.title,
        description=result.description,
        source_type="photo",
        source_name=result.source_name,
        servings=result.servings,
        prep_time_minutes=result.prep_time_minutes,
        cook_time_minutes=result.cook_time_minutes,
        ingredients=ingredients,
        steps=steps,
    )


def map_tokens_to_chars(
    sentence: str,
    tokens: list[str],
    singularised_indices: set[int],
) -> list[tuple[int, int] | None]:
    ranges: list[tuple[int, int] | None] = []
    pos = 0
    for i, tok in enumerate(tokens):
        while pos < len(sentence) and sentence[pos] in " \t":
            pos += 1
        if pos >= len(sentence):
            ranges.append(None)
            continue
        if i in singularised_indices:
            end = pos
            while end < len(sentence) and sentence[end] not in " \t":
                end += 1
            if i + 1 < len(tokens) and i + 1 not in singularised_indices:
                idx = sentence.find(tokens[i + 1], pos + 1)
                if idx != -1 and idx < end:
                    end = idx
            ranges.append((pos, end))
            pos = end
        elif sentence[pos : pos + len(tok)] == tok:
            ranges.append((pos, pos + len(tok)))
            pos += len(tok)
        else:
            end = pos
            while end < len(sentence) and sentence[end] not in " \t":
                end += 1
            if "#" in tok and sentence[pos:end].isdigit():
                while end < len(sentence) and sentence[end] in " \t":
                    end += 1
                while end < len(sentence) and sentence[end] not in " \t":
                    end += 1
            if i + 1 < len(tokens) and i + 1 not in singularised_indices:
                idx = sentence.find(tokens[i + 1], pos + 1)
                if idx != -1 and idx < end:
                    end = idx
            ranges.append((pos, end))
            pos = end
    return ranges


def build_display_text(raw_text: str) -> str:
    try:
        info = inspect_parser(raw_text)
    except Exception:
        return raw_text

    post = info.PostProcessor
    token_objs = post.tokens
    tokens = [t.text for t in token_objs]
    labels = [t.label for t in token_objs]
    singularised = set(info.PreProcessor.singularised_indices)
    char_ranges = map_tokens_to_chars(raw_text, tokens, singularised)

    bold_spans: list[list[tuple[int, int, str]]] = []
    current_group: list[tuple[int, int, str]] = []

    for tok, label, rng in zip(tokens, labels, char_ranges):
        if rng is None:
            continue
        if label in ("QTY", "UNIT"):
            current_group.append((rng[0], rng[1], label))
        else:
            if current_group:
                bold_spans.append(current_group)
                current_group = []
            if label == "SIZE":
                bold_spans.append([(rng[0], rng[1], label)])

    if current_group:
        bold_spans.append(current_group)

    if not bold_spans:
        return raw_text

    result = list(raw_text)
    for span in reversed(bold_spans):
        span_start = span[0][0]
        span_end = span[-1][1]
        result.insert(span_end, "**")
        for char_start, char_end, label in reversed(span):
            if label == "QTY":
                result.insert(char_end, "}")
                result.insert(char_start, "{")
        result.insert(span_start, "**")

    return "".join(result)


def map_ingredient(
    raw_text: str,
    position: int,
    group_name: str | None = None,
    group_position: int | None = None,
    aisle: str | None = None,
) -> ParsedIngredient:
    display_text = build_display_text(raw_text)

    try:
        parsed = parse_ingredient(raw_text, string_units=True)
    except Exception:
        return ParsedIngredient(
            raw_text=raw_text,
            display_text=display_text,
            aisle=aisle,
            position=position,
            group_name=group_name,
            group_position=group_position,
        )

    name = " ".join(n.text for n in parsed.name) if parsed.name else None
    preparation = parsed.preparation.text if parsed.preparation else None
    size = parsed.size.text if parsed.size else None
    comment = parsed.comment.text if parsed.comment else None
    purpose = parsed.purpose.text if parsed.purpose else None

    amounts = build_amounts(parsed.amount)

    primary = amounts[0] if amounts else None
    primary_qty = primary.quantity if primary else None
    primary_qty_max = primary.quantity_max if primary else None
    primary_unit = primary.unit if primary else None

    if primary_unit is None:
        primary_unit = extract_fallback_unit(parsed.amount)

    return ParsedIngredient(
        raw_text=raw_text,
        display_text=display_text,
        name=name,
        quantity=primary_qty,
        quantity_max=primary_qty_max,
        unit=primary_unit,
        preparation=preparation,
        size=size,
        comment=comment,
        purpose=purpose,
        amounts=amounts,
        aisle=aisle,
        position=position,
        group_name=group_name,
        group_position=group_position,
    )


def build_amounts(amount_data: list) -> list[IngredientAmount]:
    if not amount_data:
        return []

    amounts: list[IngredientAmount] = []
    for item in amount_data:
        if hasattr(item, "amounts"):
            for sub in item.amounts:
                mapped = map_single_amount(sub)
                if mapped:
                    amounts.append(mapped)
        else:
            mapped = map_single_amount(item)
            if mapped:
                amounts.append(mapped)
    return amounts


SINGULAR = {
    "cups": "cup",
    "teaspoons": "teaspoon",
    "tablespoons": "tablespoon",
    "ounces": "ounce",
    "pounds": "pound",
    "pints": "pint",
    "quarts": "quart",
    "gallons": "gallon",
    "grams": "gram",
    "kilograms": "kilogram",
    "milliliters": "milliliter",
    "liters": "liter",
    "tbsps": "tbsp",
    "tsps": "tsp",
    "pinches": "pinch",
    "bunches": "bunch",
    "cloves": "clove",
    "sprigs": "sprig",
    "slices": "slice",
    "pieces": "piece",
    "handfuls": "handful",
    "heads": "head",
    "stalks": "stalk",
    "cans": "can",
    "tins": "tin",
    "bottles": "bottle",
    "jars": "jar",
    "bags": "bag",
    "packets": "packet",
}


def singularize_unit(unit: str) -> str:
    return SINGULAR.get(unit, unit)


def extract_fallback_unit(amount_data: list) -> str | None:
    for item in amount_data:
        items = item.amounts if hasattr(item, "amounts") else [item]
        for amt in items:
            unit_str = str(amt.unit) if amt.unit else None
            if unit_str and unit_str != "dimensionless":
                return singularize_unit(unit_str)
    return None


def map_single_amount(amt) -> IngredientAmount | None:
    try:
        qty = float(amt.quantity)
    except (ValueError, TypeError):
        return None

    unit_str = str(amt.unit) if amt.unit else None
    if not unit_str or unit_str == "dimensionless":
        unit_str = None
    elif unit_str:
        unit_str = singularize_unit(unit_str)

    return IngredientAmount(
        quantity=qty,
        quantity_max=float(amt.quantity_max) if amt.RANGE else None,
        unit=unit_str,
        is_approximate=bool(amt.APPROXIMATE),
        is_range=bool(amt.RANGE),
    )


def parse_yields(yields_str: str | None) -> int | None:
    if not yields_str:
        return None
    match = re.search(r"(\d+)", yields_str)
    return int(match.group(1)) if match else None


def resolve_times(scraper) -> tuple[int | None, int | None]:
    prep = safe_call(scraper.prep_time)
    cook = safe_call(scraper.cook_time)
    total = safe_call(scraper.total_time)

    if prep and cook:
        return prep, cook
    if prep and total and not cook:
        return prep, total - prep if total > prep else None
    if total and not prep and not cook:
        return None, total
    return prep, cook


def safe_call(fn, default=None):
    try:
        result = fn()
        return result if result else default
    except Exception:
        return default
