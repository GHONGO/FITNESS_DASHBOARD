// Only allow paths on this site, so a link cannot send people elsewhere after sign-in.
export function safeNextPath(value, fallback = '/dashboard') {
  if (!value || !value.startsWith('/') || value.startsWith('//') || /[\\\t\r\n]/.test(value)) {
    return fallback;
  }
  return value;
}
