import Link from 'next/link';
import { getPublishedPosts } from '../../lib/blog';

export const metadata = {
  title: 'Fitness blog',
  description:
    'Practical training, nutrition, recovery, and consistency guidance from ForgeFit.',
  alternates: {
    canonical: '/blog',
  },
  openGraph: {
    title: 'Fitness blog | ForgeFit',
    description:
      'Practical training, nutrition, recovery, and consistency guidance from ForgeFit.',
    url: '/blog',
    type: 'website',
  },
};

export const revalidate = 300;

export default async function BlogPage() {
  const posts = await getPublishedPosts();

  return (
    <main className="public-page">
      <nav className="landing-nav" aria-label="Blog navigation">
        <Link href="/" className="landing-brand">
          <span className="brand-mark"><span /></span>
          <span>FORGE<span>FIT</span></span>
        </Link>
        <div>
          <Link href="/blog">Blog</Link>
          <Link href="/login">Sign in</Link>
          <Link href="/signup" className="landing-primary-link">Start free</Link>
        </div>
      </nav>

      <section className="public-page-header">
        <p className="eyebrow">Training · Nutrition · Recovery</p>
        <h1>Fitness blog</h1>
        <p>Useful guidance for building stronger habits and better performance.</p>
      </section>

      <section className="blog-index" aria-label="Published articles">
        {posts.length === 0 ? (
          <div className="blog-empty">
            <h2>The next article is on its way.</h2>
            <p>Published ForgeFit stories will appear here.</p>
          </div>
        ) : (
          posts.map((post) => (
            <article className="blog-card" key={post.id}>
              <p className="eyebrow">
                {post.profiles?.display_name || 'ForgeFit'} ·{' '}
                {new Date(post.published_at).toLocaleDateString('en-US', {
                  year: 'numeric',
                  month: 'long',
                  day: 'numeric',
                })}
              </p>
              {post.coverUrl && <img src={post.coverUrl} alt="" style={{ display: 'block', maxWidth: '100%', height: 'auto', borderRadius: 8, margin: '12px 0' }} />}
              <h2><Link href={`/blog/${post.slug}`}>{post.title}</Link></h2>
              <p>{post.excerpt || post.title}</p>
              <Link href={`/blog/${post.slug}`} className="blog-read-link">
                Read article →
              </Link>
            </article>
          ))
        )}
      </section>

      <footer className="landing-footer">
        <span>© {new Date().getFullYear()} ForgeFit</span>
        <Link href="/">Back to ForgeFit</Link>
      </footer>
    </main>
  );
}
