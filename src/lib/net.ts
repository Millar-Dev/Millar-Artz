/** True for a request that never got an answer: dropped mobile data, a
 *  flaky Wi-Fi hop, an in-app browser cutting the connection. */
export function isNetworkError(e: unknown) {
  const msg = e instanceof Error ? e.message : String(e ?? "");
  return /failed to fetch|load failed|networkerror|network request failed|network connection was lost|the internet connection appears to be offline/i.test(
    msg,
  );
}

/** Runs `fn`, trying again (up to `tries` times in all) only when the
 *  connection failed. Use it for requests that are safe to repeat. */
export async function withRetry<T>(
  fn: () => Promise<T>,
  tries = 3,
): Promise<T> {
  for (let attempt = 1; ; attempt++) {
    try {
      return await fn();
    } catch (e) {
      if (attempt >= tries || !isNetworkError(e)) throw e;
      await new Promise((r) => setTimeout(r, 600 * attempt));
    }
  }
}

/** The message to show for `e`, never a raw browser network error. */
export function friendlyError(e: unknown, fallback: string) {
  if (isNetworkError(e))
    return "We couldn't reach the server — check your connection and try again.";
  return e instanceof Error && e.message ? e.message : fallback;
}
