import logging
import re
from html.parser import HTMLParser

import anthropic
from pydantic import BaseModel

log = logging.getLogger(__name__)

client = anthropic.Anthropic()

SYSTEM_PROMPT = """You are a recipe extraction assistant. You are given simplified HTML from a recipe web page. Extract the complete recipe into structured data.

Rules:
- Extract the recipe title exactly as shown on the page.
- If the site name or author is visible, set source_name.
- Extract ALL ingredients in the order they appear. Group ingredients by their section headings (e.g., "For the sauce", "For the dough"). Each group has a name (the heading) and a list of ingredient strings. If there are no section headings, return a single group with name set to null.
- Extract ALL steps in order. Each step should be a complete instruction.
- Ignore advertisements, navigation menus, comments, and unrelated content.
- If prep time, cook time, or servings are stated, extract them as integers (minutes for times).
- If an image URL for the finished dish is present (in <img> or <meta> tags), extract it as image_url."""


class LlmIngredientGroup(BaseModel):
    name: str | None = None
    ingredients: list[str]


class LlmStep(BaseModel):
    instruction: str


class LlmRecipe(BaseModel):
    title: str
    description: str | None = None
    image_url: str | None = None
    source_name: str | None = None
    servings: int | None = None
    prep_time_minutes: int | None = None
    cook_time_minutes: int | None = None
    ingredient_groups: list[LlmIngredientGroup]
    steps: list[LlmStep]


def extract_recipe_from_html(html: str, url: str) -> LlmRecipe:
    stripped = strip_html(html)
    log.info("LLM extraction for %s (%d chars stripped HTML)", url, len(stripped))

    response = client.messages.create(
        model="claude-sonnet-4-6",
        max_tokens=4096,
        system=SYSTEM_PROMPT,
        messages=[
            {"role": "user", "content": f"Extract the recipe from this page:\n\n{stripped}"}
        ],
        tools=[
            {
                "name": "extract_recipe",
                "description": "Extract structured recipe data from HTML",
                "input_schema": LlmRecipe.model_json_schema(),
            }
        ],
        tool_choice={"type": "tool", "name": "extract_recipe"},
    )

    for block in response.content:
        if block.type == "tool_use":
            return LlmRecipe.model_validate(block.input)

    raise ValueError("LLM did not return structured recipe data")


REMOVE_TAGS = {
    "script", "style", "svg", "noscript", "nav", "footer", "iframe",
    "head",
    "form", "button", "select", "input", "label", "fieldset",
    "dialog", "details",
    "video", "audio", "picture", "source", "canvas", "object", "embed",
}

REMOVE_LEAF_TAGS = {"link", "a", "span", "div"}

VOID_TAGS = {"br", "hr", "img", "input", "meta", "link", "col", "area", "wbr"}

KEEP_ATTRS = {
    "img": {"src", "alt"},
    "meta": {"property", "name", "content"},
    "td": {"colspan"},
    "th": {"colspan"},
    "time": {"datetime"},
}


class _HtmlCleaner(HTMLParser):
    def __init__(self):
        super().__init__()
        self.parts: list[str] = []
        self.skip_depth = 0
        self.in_json_ld = False

    def handle_starttag(self, tag: str, attrs: list[tuple[str, str | None]]):
        if tag == "script":
            attr_map = dict(attrs)
            if attr_map.get("type") == "application/ld+json":
                self.in_json_ld = True
                return
            self.skip_depth += 1
            return
        if tag in REMOVE_TAGS:
            if tag not in VOID_TAGS:
                self.skip_depth += 1
            return
        if self.skip_depth or tag in REMOVE_LEAF_TAGS:
            return

        kept = KEEP_ATTRS.get(tag, set())
        attr_str = ""
        if kept:
            pairs = [f' {k}="{v}"' for k, v in attrs if k in kept and v]
            attr_str = "".join(pairs)
        self.parts.append(f"<{tag}{attr_str}>")

    def handle_endtag(self, tag: str):
        if tag == "script":
            if self.in_json_ld:
                self.in_json_ld = False
                return
            self.skip_depth = max(0, self.skip_depth - 1)
            return
        if tag in REMOVE_TAGS:
            self.skip_depth = max(0, self.skip_depth - 1)
            return
        if self.skip_depth or tag in REMOVE_LEAF_TAGS:
            return
        self.parts.append(f"</{tag}>")

    def handle_data(self, data: str):
        if self.in_json_ld:
            self.parts.append(data)
            return
        if self.skip_depth:
            return
        self.parts.append(data)


EMPTY_TAG = re.compile(r"<(?P<tag>[a-z][a-z0-9]*)\b[^>]*>\s*</(?P=tag)>")


def strip_html(html: str) -> str:
    cleaner = _HtmlCleaner()
    cleaner.feed(html)
    result = "".join(cleaner.parts)
    result = re.sub(r"\s+", " ", result)
    result = _remove_empty_tags(result)
    return result.strip()[:50000]


def _remove_empty_tags(html: str) -> str:
    while True:
        cleaned = EMPTY_TAG.sub(
            lambda m: m.group() if m.group("tag") in VOID_TAGS else "", html
        )
        if cleaned == html:
            return cleaned
        html = cleaned
