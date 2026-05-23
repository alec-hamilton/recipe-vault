const NO_PLURAL = new Set([
  "g",
  "kg",
  "mg",
  "ml",
  "l",
  "oz",
  "lb",
  "fl oz",
  "tsp",
  "tbsp",
]);

export function pluralizeUnit(
  unit: string,
  quantity: number,
  quantityMax?: number | null,
): string {
  const effective = quantityMax ?? quantity;
  if (effective === 1) return unit;
  if (NO_PLURAL.has(unit)) return unit;
  if (unit.endsWith("s")) return unit;
  if (unit.endsWith("ch") || unit.endsWith("sh")) return `${unit}es`;
  return `${unit}s`;
}

export function formatTime(minutes: number): string {
  if (minutes < 60) return `${minutes}m`;
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return m > 0 ? `${h}h ${m}m` : `${h}h`;
}

export function totalTime(
  prepMinutes: number | undefined | null,
  cookMinutes: number | undefined | null,
): number | undefined {
  const sum = (prepMinutes ?? 0) + (cookMinutes ?? 0);
  return sum || undefined;
}
