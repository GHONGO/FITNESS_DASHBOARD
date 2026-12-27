import 'server-only';

import { cache } from 'react';
import { createClient } from './supabase/server';

export const getPublishedPosts = cache(async () => {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from('blog_posts')
    .select(
      'id,title,slug,excerpt,published_at,updated_at,profiles!blog_posts_author_id_fkey(display_name,avatar_url)'
    )
    .eq('status', 'published')
    .not('published_at', 'is', null)
    .order('published_at', { ascending: false });

  if (error) throw error;
  return data || [];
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
  return data;
});
