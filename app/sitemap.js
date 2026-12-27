import { createAdminClient } from '../lib/supabase/admin';
import { siteConfig } from '../lib/seo';

export const revalidate = 300;

export default async function sitemap() {
  const staticRoutes = [
    {
      url: siteConfig.url,
      lastModified: new Date(),
      changeFrequency: 'weekly',
      priority: 1,
    },
    {
      url: `${siteConfig.url}/blog`,
      lastModified: new Date(),
      changeFrequency: 'weekly',
      priority: 0.8,
    },
  ];

  try {
    const supabase = createAdminClient();
    const { data: posts, error } = await supabase
      .from('blog_posts')
      .select('slug,published_at,updated_at')
      .eq('status', 'published')
      .not('published_at', 'is', null)
      .order('published_at', { ascending: false });
    if (error) throw error;
    const postRoutes = posts.map((post) => ({
      url: `${siteConfig.url}/blog/${post.slug}`,
      lastModified: new Date(post.updated_at || post.published_at),
      changeFrequency: 'monthly',
      priority: 0.7,
    }));
    return [...staticRoutes, ...postRoutes];
  } catch (error) {
    console.error(
      JSON.stringify({
        level: 'error',
        message: 'Could not build dynamic sitemap',
        error: error instanceof Error ? error.message : 'Unknown error',
      })
    );
    return staticRoutes;
  }
}
