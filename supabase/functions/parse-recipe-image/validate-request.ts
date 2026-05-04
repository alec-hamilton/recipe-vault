type ValidationSuccess = { ok: true; images: string[] };
type ValidationError = { ok: false; error: string; status: number };

export function validateImageRequest(
  body: unknown,
): ValidationSuccess | ValidationError {
  if (!body || typeof body !== "object" || !("images" in body)) {
    return { ok: false, error: "Missing images field", status: 400 };
  }

  const images = body.images;

  if (!Array.isArray(images)) {
    return { ok: false, error: "images must be an array", status: 400 };
  }

  if (images.length === 0) {
    return { ok: false, error: "At least one image is required", status: 400 };
  }

  if (images.length > 3) {
    return { ok: false, error: "Maximum 3 images allowed", status: 400 };
  }

  for (let i = 0; i < images.length; i++) {
    if (typeof images[i] !== "string" || images[i].length === 0) {
      return {
        ok: false,
        error: `Image at index ${i} must be a non-empty string`,
        status: 400,
      };
    }
  }

  return { ok: true, images: images as string[] };
}
