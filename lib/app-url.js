// Sign-in must finish on the same site it started on, because the
// temporary sign-in cookie only exists there.

export function getAppOrigin() {
  if (typeof window !== 'undefined') return window.location.origin;
  return normalizeOrigin(process.env.NEXT_PUBLIC_APP_URL);
}

export function getServerAppOrigin(request) {
  return (
    normalizeOrigin(new URL(request.url).origin) ||
    normalizeOrigin(process.env.NEXT_PUBLIC_APP_URL)
  );
}

function normalizeOrigin(value) {
  if (!value) return '';

  try {
    const url = new URL(value);
    if (url.protocol !== 'http:' && url.protocol !== 'https:') return '';
    return url.origin;
  } catch {
    return '';
  }
}
