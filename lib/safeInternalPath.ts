// Used by login and sign-up to decide whether a ?callbackUrl= value is safe
// to redirect to. No server-only imports, so client components can use it.

const PLACEHOLDER_ORIGIN = "http://internal.invalid";

/**
 * Returns `raw` unchanged if it is a path inside this app, otherwise null.
 *
 * Rejected: empty values, anything not starting with "/", protocol-relative
 * "//host", and any backslash or control character. Browsers treat "\" as "/"
 * (so "/\evil.com" becomes "//evil.com") and strip tabs/newlines (so
 * "/<tab>/evil.com" becomes "//evil.com"). As a last safety net the value
 * must also resolve to the same origin when parsed as a URL.
 */
export function safeInternalPath(raw: string | null | undefined): string | null {
    if (!raw) return null;
    if (!raw.startsWith("/") || raw.startsWith("//")) return null;

    for (const ch of raw) {
        const code = ch.charCodeAt(0);
        if (ch === "\\" || code <= 0x1f || code === 0x7f) return null;
    }

    try {
        if (new URL(raw, PLACEHOLDER_ORIGIN).origin !== PLACEHOLDER_ORIGIN) {
            return null;
        }
    } catch {
        return null;
    }

    return raw;
}

/**
 * Builds a link to `path` that keeps the callback, e.g. "/signup" ->
 * "/signup?callbackUrl=%2Finvite%2F...". The callback is re-checked here, so an
 * unsafe or missing value gives the plain `path`.
 */
export function withCallbackUrl(
    path: string,
    callbackUrl: string | null | undefined
): string {
    const safe = safeInternalPath(callbackUrl);
    return safe ? `${path}?callbackUrl=${encodeURIComponent(safe)}` : path;
}
