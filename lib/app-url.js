export function getAppOrigin() {
  const configured =
    process.env.NEXT_PUBLIC_APP_URL ||
    (typeof window !== 'undefined' ? window.location.origin : '');

  try {
    const url = new URL(configured);
    if (url.protocol !== 'http:' && url.protocol !== 'https:') {
      throw new Error('Unsupported protocol');
    }
    return url.origin;
  } catch {
    if (typeof window !== 'undefined') return window.location.origin;
    return '';
  }
}

export function getServerAppOrigin(request) {
  if (process.env.NEXT_PUBLIC_APP_URL) {
    try {
      return new URL(process.env.NEXT_PUBLIC_APP_URL).origin;
    } catch {
      // Fall through to the request origin.
    }
  }
  return new URL(request.url).origin;
}
