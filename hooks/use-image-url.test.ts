import { describe, expect, it } from "vitest";
import { isStoragePath } from "@/lib/image-url";

describe("isStoragePath", () => {
  it.each([
    [null, false],
    [undefined, false],
    ["", false],
    ["https://example.com/photo.jpg", false],
    ["http://example.com/photo.jpg", false],
    ["file:///var/tmp/ImageManipulator/abc123.jpg", false],
    ["abc123/def456.jpg", true],
    ["user-id-123/recipe-id-456.jpg", true],
  ] as const)("isStoragePath(%j) → %s", (input, expected) => {
    expect(isStoragePath(input)).toBe(expected);
  });
});
