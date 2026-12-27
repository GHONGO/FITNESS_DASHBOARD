import './globals.css';
import Providers from './providers';

export const metadata = {
  title: 'Forge Fitness',
  description: 'A focused fitness planning dashboard.',
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body><Providers>{children}</Providers></body>
    </html>
  );
}
