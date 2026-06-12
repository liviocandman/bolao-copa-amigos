const fallbackAuthRedirectPath = "/palpites";
const allowedAuthRedirectPathnames = new Set([
  "/",
  "/admin",
  "/palpites",
  "/ranking",
  "/regras"
]);

export function getSafeAuthRedirectPath(
  rawPath: string | null | undefined,
  fallback = fallbackAuthRedirectPath
) {
  if (!rawPath || !rawPath.startsWith("/") || rawPath.startsWith("//")) {
    return fallback;
  }

  try {
    const url = new URL(rawPath, "https://bolao.local");

    if (!allowedAuthRedirectPathnames.has(url.pathname)) {
      return fallback;
    }

    return `${url.pathname}${url.search}${url.hash}`;
  } catch {
    return fallback;
  }
}
