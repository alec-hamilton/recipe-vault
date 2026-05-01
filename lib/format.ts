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
