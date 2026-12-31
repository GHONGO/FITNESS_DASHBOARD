import 'server-only';

import { cache } from 'react';
import { createClient } from './supabase/server';
import { createAdminClient } from './supabase/admin';
import { getMediaUrl } from './media';

// Visitors can't read media_assets, so look up covers on the server.
// Only call this with posts that are already known to be published.
async function addCoverUrls(posts) {
  const ids = posts.map((post) => post.cover_media_id).filter(Boolean);
  if (ids.length === 0) return posts;

  try {
    const { data, error } = await createAdminClient()
      .from('media_assets')
      .select('id,storage_bucket,object_path')
      .eq('storage_bucket', 'blog-media')
      .in('id', ids);
    if (error) throw error;
    const urls = new Map(data.map((asset) => [asset.id, getMediaUrl(asset)]));
    return posts.map((post) => ({ ...post, coverUrl: urls.get(post.cover_media_id) || null }));
  } catch (error) {
    console.error('Could not load blog cover images', error.message);
    return posts;
  }
}

export const getPublishedPosts = cache(async () => {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from('blog_posts')
    .select(
      'id,title,slug,excerpt,cover_media_id,published_at,updated_at,profiles!blog_posts_author_id_fkey(display_name,avatar_url)'
    )
    .eq('status', 'published')
    .not('published_at', 'is', null)
    .order('published_at', { ascending: false });

  if (error) throw error;
  return addCoverUrls(data || []);
});

export const getPublishedPostBySlug = cache(async (slug) => {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from('blog_posts')
    .select(
      '*,profiles!blog_posts_author_id_fkey(display_name,avatar_url)'
    )
    .eq('slug', slug)
    .eq('status', 'published')
    .not('published_at', 'is', null)
    .maybeSingle();

  if (error) throw error;
  if (!data) return null;
  const [post] = await addCoverUrls([data]);
  return post;
});
