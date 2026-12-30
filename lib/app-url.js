export function getAppOrigin() {
  if (typeof window === 'undefined') {
    return normalizeOrigin(process.env.NEXT_PUBLIC_APP_URL);
  }

  const browserOrigin = normalizeOrigin(window.location.origin);
  const configuredOrigin = normalizeOrigin(process.env.NEXT_PUBLIC_APP_URL);
  const browserIsLocal = isLocalOrigin(browserOrigin);
  const configuredIsLocal = isLocalOrigin(configuredOrigin);

  if (browserIsLocal) return configuredIsLocal ? browserOrigin : browserOrigin;
  if (configuredOrigin && !configuredIsLocal) return configuredOrigin;
  return browserOrigin;
}

export function getServerAppOrigin(request) {
  const requestOrigin = normalizeOrigin(new URL(request.url).origin);
  const configuredOrigin = normalizeOrigin(process.env.NEXT_PUBLIC_APP_URL);

  if (requestOrigin && !isLocalOrigin(requestOrigin)) {
    if (configuredOrigin && !isLocalOrigin(configuredOrigin)) {
      return configuredOrigin;
    }
    return requestOrigin;
  }
  if (configuredOrigin) return configuredOrigin;
  return requestOrigin;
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

function isLocalOrigin(origin) {
  if (!origin) return false;
  try {
    const { hostname } = new URL(origin);
    return (
      hostname === 'localhost' ||
      hostname === '127.0.0.1' ||
      hostname === '::1'
    );
  } catch {
    return false;
  }
}
