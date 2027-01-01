import { redirect } from 'next/navigation';
import FitnessDashboard from '../../components/FitnessDashboard';
import { createClient } from '../../lib/supabase/server';

export default async function DashboardPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect('/login');

  const [
    profileResult,
    workoutsResult,
    mealsResult,
    forumResult,
    blogResult,
    notificationsResult,
    likesResult,
  ] =
    await Promise.all([
      supabase.from('profiles').select('*').eq('id', user.id).single(),
      supabase
        .from('workout_sessions')
        .select('*')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false })
        .limit(50),
      supabase
        .from('meal_logs')
        .select('*')
        .eq('user_id', user.id)
        .order('logged_at', { ascending: false })
        .limit(50),
      supabase
        .from('forum_posts')
        .select('*, profiles:author(display_name, avatar_url), media_assets!forum_posts_media_asset_id_fkey(storage_bucket, object_path)')
        .eq('status', 'published')
        .order('created_at', { ascending: false })
        .limit(30),
      supabase
        .from('blog_posts')
        .select('*, profiles:author(display_name, avatar_url), media_assets!blog_posts_cover_media_id_fkey(storage_bucket, object_path)')
        .eq('status', 'published')
        .order('published_at', { ascending: false })
        .limit(20),
      supabase
        .from('notifications')
        .select('*')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false })
        .limit(20),
      supabase
        .from('forum_post_reactions')
        .select('post_id')
        .eq('user_id', user.id)
        .eq('reaction', 'like'),
    ]);

      // Show the error page instead of pretending the lists are empty.
  const failed = [
    profileResult, workoutsResult, mealsResult, forumResult,
    blogResult, notificationsResult, likesResult,
  ].find((result) => result.error);
  if (failed) throw failed.error;
    
  return (
    <FitnessDashboard
      initialProfile={profileResult.data}
      initialWorkouts={workoutsResult.data || []}
      initialMeals={mealsResult.data || []}
      initialForumPosts={forumResult.data || []}
      initialBlogPosts={blogResult.data || []}
      initialNotifications={notificationsResult.data || []}
      initialLikedIds={(likesResult.data || []).map((like) => like.post_id)}
    />
  );
}
