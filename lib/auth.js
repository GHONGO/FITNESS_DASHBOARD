export function getSafeNextPath(value, fallback = '/dashboard') {
  if (
    typeof value !== 'string' ||
    !value.startsWith('/') ||
    value.startsWith('//')
  ) {
    return fallback;
  }

  try {
    const url = new URL(value, 'https://forgefit.local');
    if (url.origin !== 'https://forgefit.local') return fallback;
    return `${url.pathname}${url.search}${url.hash}`;
  } catch {
    return fallback;
  }
}
