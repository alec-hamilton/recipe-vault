function isPrivateIp(ip: string): boolean {
  if (
    ip === "::1" ||
    ip.startsWith("fc") ||
    ip.startsWith("fd") ||
    ip.startsWith("fe80")
  ) {
    return true;
  }
  const parts = ip.split(".").map(Number);
  if (parts.length !== 4 || parts.some((p) => Number.isNaN(p))) return false;
  const [a, b] = parts;
  return (
    a === 0 ||
    a === 10 ||
    a === 127 ||
    (a === 172 && b >= 16 && b <= 31) ||
    (a === 192 && b === 168) ||
    (a === 169 && b === 254)
  );
}

export async function validateUrlTarget(
  url: URL,
): Promise<string | undefined> {
  const hostname = url.hostname;

  if (/^\d+\.\d+\.\d+\.\d+$/.test(hostname) || hostname.includes(":")) {
    if (isPrivateIp(hostname)) return "URL points to a private address";
    return undefined;
  }

  try {
    const [aRecords, aaaaRecords] = await Promise.all([
      Deno.resolveDns(hostname, "A").catch((): string[] => []),
      Deno.resolveDns(hostname, "AAAA").catch((): string[] => []),
    ]);
    const allIps = [...aRecords, ...aaaaRecords];

    if (allIps.length === 0) return "Could not resolve hostname";
    if (allIps.some(isPrivateIp)) return "URL resolves to a private address";
  } catch {
    return "Could not resolve hostname";
  }

  return undefined;
}
