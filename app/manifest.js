export default function manifest() {
  return {
    name: 'ForgeFit',
    short_name: 'ForgeFit',
    description:
      'A focused fitness workspace for training, nutrition, community, and guidance.',
    start_url: '/',
    scope: '/',
    display: 'standalone',
    background_color: '#080808',
    theme_color: '#e21b31',
    icons: [
      {
        src: '/icon.svg',
        sizes: 'any',
        type: 'image/svg+xml',
        purpose: 'any',
      },
      {
        src: '/apple-icon.svg',
        sizes: '180x180',
        type: 'image/svg+xml',
        purpose: 'any',
      },
    ],
  };
}
