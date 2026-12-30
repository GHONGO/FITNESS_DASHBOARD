export const siteConfig = {
  name: 'ForgeFit',
  description:
    'Plan workouts, track nutrition, publish fitness stories, and build momentum with a focused fitness workspace.',
  locale: 'en_US',
  url: normalizeSiteUrl(process.env.NEXT_PUBLIC_APP_URL),
};

function normalizeSiteUrl(value) {
  const fallback = 'https://fitnessdashboard-ruddy.vercel.app';
  if (!value) return fallback;

  try {
    const url = new URL(value);
    url.pathname = '';
    url.search = '';
    url.hash = '';
    return url.toString().replace(/\/$/, '');
  } catch {
    return fallback;
  }
}
