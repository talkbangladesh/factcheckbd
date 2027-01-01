/**
 * Retry a Supabase query (or any async fn returning { data, error })
 * on transient backend errors (HTTP 503 / PGRST002 schema-cache).
 *
 * Uses linear backoff: 1.5s, 3s, 4.5s, 6s.
 */
const TRANSIENT_CODES = new Set(["PGRST002", "PGRST001", "503"]);

function isTransient(error: any): boolean {
  if (!error) return false;
  const code = String(error.code ?? error.status ?? "");
  if (TRANSIENT_CODES.has(code)) return true;
  const msg = String(error.message ?? "").toLowerCase();
  return (
    msg.includes("schema cache") ||
    msg.includes("temporarily") ||
    msg.includes("503") ||
    msg.includes("failed to fetch") ||
    msg.includes("networkerror") ||
    msg.includes("network error") ||
    msg.includes("load failed") ||
    msg.includes("disconnect") ||
    msg.includes("timeout")
  );
}

export async function retryQuery<T>(
  fn: () => PromiseLike<{ data: T; error: any }>,
  maxAttempts = 4,
): Promise<{ data: T; error: any }> {
  let attempt = 0;
  // eslint-disable-next-line no-constant-condition
  while (true) {
    const res = await fn();
    if (!res.error || !isTransient(res.error) || attempt >= maxAttempts - 1) {
      return res;
    }
    await new Promise((r) => setTimeout(r, 1500 * (attempt + 1)));
    attempt++;
  }
}