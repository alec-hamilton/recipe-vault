export function isStoragePath(url: string | null | undefined): url is string {
  if (!url) return false;
  return !url.startsWith("http") && !url.startsWith("file://");
}
