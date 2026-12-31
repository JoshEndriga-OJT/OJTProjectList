/** Accepts only http(s) links. A missing scheme is treated as https. */
export function safeUrl(value: string | null | undefined): string | null {
  const raw = value?.trim();
  if (!raw) return null;
  try {
    const url = new URL(/^[a-z][a-z0-9+.-]*:/i.test(raw) ? raw : `https://${raw}`);
    const ok = (url.protocol === "https:" || url.protocol === "http:") && !url.username && !url.password;
    return ok ? url.href : null;
  } catch {
    return null;
  }
}
