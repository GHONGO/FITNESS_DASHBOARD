import Link from 'next/link';
import { notFound } from 'next/navigation';
import { getPublishedPostBySlug } from '../../../lib/blog';
import { siteConfig } from '../../../lib/seo';

export async function generateMetadata({ params }) {
  const { slug } = await params;
  const post = await getPublishedPostBySlug(slug);

  if (!post) {
    return {
      title: 'Article not found',
      robots: { index: false, follow: false },
    };
  }

  const description =
    post.excerpt || post.body.replace(/\s+/g, ' ').slice(0, 155);

  return {
    title: post.title,
    description,
    alternates: {
      canonical: `/blog/${post.slug}`,
    },
    openGraph: {
      title: post.title,
      description,
      url: `/blog/${post.slug}`,
      type: 'article',
      publishedTime: post.published_at,
      modifiedTime: post.updated_at,
      authors: [post.profiles?.display_name || siteConfig.name],
      images: [post.coverUrl || '/opengraph-image'],
    },
    twitter: {
      card: 'summary_large_image',
      title: post.title,
      description,
      images: [post.coverUrl || '/opengraph-image'],
    },
  };
}

export const revalidate = 300;

export default async function BlogArticlePage({ params }) {
  const { slug } = await params;
  const post = await getPublishedPostBySlug(slug);

  if (!post) notFound();

  const articleStructuredData = {
    '@context': 'https://schema.org',
    '@type': 'Article',
    headline: post.title,
    description:
      post.excerpt || post.body.replace(/\s+/g, ' ').slice(0, 155),
    articleBody: post.body,
    datePublished: post.published_at,
    dateModified: post.updated_at,
    author: {
      '@type': 'Person',
      name: post.profiles?.display_name || siteConfig.name,
    },
    publisher: {
      '@type': 'Organization',
      name: siteConfig.name,
    },
    mainEntityOfPage: `${siteConfig.url}/blog/${post.slug}`,
  };

  return (
    <main className="public-page">
      <nav className="landing-nav" aria-label="Article navigation">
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

      <article className="article-page">
        <header>
          <p className="eyebrow">
            {post.profiles?.display_name || 'ForgeFit'} ·{' '}
            {new Date(post.published_at).toLocaleDateString('en-US', {
              year: 'numeric',
              month: 'long',
              day: 'numeric',
            })}
          </p>
          <h1>{post.title}</h1>
          {post.excerpt && <p className="article-dek">{post.excerpt}</p>}
        </header>
        {post.coverUrl && <img src={post.coverUrl} alt="" style={{ display: 'block', maxWidth: '100%', height: 'auto', borderRadius: 8, margin: '12px 0' }} />}
        <div className="article-body">{post.body}</div>
        <Link href="/blog" className="blog-read-link">← All articles</Link>
      </article>

      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          // Escape "<" so post text cannot close this script tag.
          __html: JSON.stringify(articleStructuredData).replace(/</g, '\\u003c'),
        }}
      />
    </main>
  );
}
