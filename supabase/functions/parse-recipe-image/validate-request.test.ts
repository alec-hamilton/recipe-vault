import { assertEquals } from "@std/assert/equals";
import { validateImageRequest } from "./validate-request.ts";

Deno.test("rejects missing images field", () => {
  const result = validateImageRequest({});
  assertEquals(result, {
    ok: false,
    error: "Missing images field",
    status: 400,
  });
});

Deno.test("rejects non-object body", () => {
  const result = validateImageRequest("not an object");
  assertEquals(result, {
    ok: false,
    error: "Missing images field",
    status: 400,
  });
});

Deno.test("rejects null body", () => {
  const result = validateImageRequest(null);
  assertEquals(result, {
    ok: false,
    error: "Missing images field",
    status: 400,
  });
});

Deno.test("rejects non-array images", () => {
  const result = validateImageRequest({ images: "not an array" });
  assertEquals(result, {
    ok: false,
    error: "images must be an array",
    status: 400,
  });
});

Deno.test("rejects empty images array", () => {
  const result = validateImageRequest({ images: [] });
  assertEquals(result, {
    ok: false,
    error: "At least one image is required",
    status: 400,
  });
});

Deno.test("rejects more than 3 images", () => {
  const result = validateImageRequest({ images: ["a", "b", "c", "d"] });
  assertEquals(result, {
    ok: false,
    error: "Maximum 3 images allowed",
    status: 400,
  });
});

Deno.test("rejects non-string image element", () => {
  const result = validateImageRequest({ images: [123] });
  assertEquals(result, {
    ok: false,
    error: "Image at index 0 must be a non-empty string",
    status: 400,
  });
});

Deno.test("rejects empty string image element", () => {
  const result = validateImageRequest({ images: ["valid", ""] });
  assertEquals(result, {
    ok: false,
    error: "Image at index 1 must be a non-empty string",
    status: 400,
  });
});

Deno.test("accepts valid single image", () => {
  const result = validateImageRequest({ images: ["base64data"] });
  assertEquals(result, { ok: true, images: ["base64data"] });
});

Deno.test("accepts valid multiple images up to 3", () => {
  const result = validateImageRequest({ images: ["a", "b", "c"] });
  assertEquals(result, { ok: true, images: ["a", "b", "c"] });
});
