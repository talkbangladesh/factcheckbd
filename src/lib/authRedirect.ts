const RETURN_KEY = "factcheckbd.auth.returnTo";

export function safeAuthDestination(value: unknown): string {
  if (typeof value !== "string" || !value.startsWith("/") || value.startsWith("//") || /[\\\u0000-\u0020]/.test(value)) return "/";
  try {
    const url = new URL(value, "https://factcheckbd.org");
    if (url.origin !== "https://factcheckbd.org" || url.pathname === "/auth") return "/";
    return `${url.pathname}${url.search}${url.hash}`;
  } catch { return "/"; }
}

export function rememberAuthDestination(destination: string) {
  try { sessionStorage.setItem(RETURN_KEY, safeAuthDestination(destination)); } catch { /* Storage may be disabled. */ }
}

export function readAuthDestination(): string {
  try { return safeAuthDestination(sessionStorage.getItem(RETURN_KEY)); } catch { return "/"; }
}

export function clearAuthDestination() {
  try { sessionStorage.removeItem(RETURN_KEY); } catch { /* Storage may be disabled. */ }
}