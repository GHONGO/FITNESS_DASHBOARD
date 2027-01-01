'use client';

import { useEffect, useMemo, useState } from 'react';
import {
  createBlogPost,
  createForumPost,
  createMeal,
  createWorkout,
  markMediaReady,
  toggleWorkout as toggleWorkoutAction,
} from '../app/actions';
import { markNotificationsRead, toggleLike as toggleLikeAction } from '../app/community-actions';
import posthog from 'posthog-js';
import Link from 'next/link';
import { createClient } from '../lib/supabase/client';
import { getMediaUrl } from '../lib/media';

const navItems = [
  ['overview', 'Overview'],
  ['workouts', 'Workouts'],
  ['nutrition', 'Nutrition'],
  ['community', 'Community'],
  ['blog', 'Blog'],
];

function Icon({ name, size = 20 }) {
  const common = { width: size, height: size, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 1.8, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true };
  const paths = {
    overview: <><rect x="3" y="3" width="7" height="7" rx="2"/><rect x="14" y="3" width="7" height="7" rx="2"/><rect x="3" y="14" width="7" height="7" rx="2"/><rect x="14" y="14" width="7" height="7" rx="2"/></>,
    workouts: <><path d="M6 7v10M18 7v10M3 9v6M21 9v6M6 12h12"/></>,
    nutrition: <><path d="M12 22c4.4 0 8-3.6 8-8 0-5-4-10-8-12-4 2-8 7-8 12 0 4.4 3.6 8 8 8Z"/><path d="M12 22c-2.8-4-2.8-8 0-12 2.8 4 2.8 8 0 12Z"/></>,
    community: <><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75"/></>,
    blog: <><path d="M5 3h14v18H5z"/><path d="M9 7h6M9 11h6M9 15h4"/></>,
    calendar: <><rect x="3" y="5" width="18" height="16" rx="3"/><path d="M16 3v4M8 3v4M3 10h18"/></>,
    bell: <><path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9M13.7 21h-3.4"/></>,
    plus: <><path d="M12 5v14M5 12h14"/></>,
    arrow: <><path d="M5 12h14M13 6l6 6-6 6"/></>,
    fire: <><path d="M12 22c4 0 7-3 7-7 0-3-2-5-4-7 0 2-1 3-2 3 1-4-1-7-5-9 1 4-3 6-3 11 0 5 3 9 7 9Z"/></>,
    clock: <><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></>,
    target: <><circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1"/></>,
    check: <><path d="m5 12 4 4L19 6"/></>,
    chevron: <><path d="m9 18 6-6-6-6"/></>,
  };
  return <svg {...common}>{paths[name]}</svg>;
}

// Server actions return { data } or { error }. Turn errors back into exceptions.
async function unwrap(request) {
  const result = await request;
  if (result.error) throw new Error(result.error);
  return result.data;
}

function initials(name) {
  return (name || 'Member')
    .split(' ')
    .filter(Boolean)
    .map((part) => part[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();
}

function Avatar({ name, url, className = '' }) {
  if (url) {
    return <img className={`avatar ${className}`} src={url} alt="" style={{ objectFit: 'cover' }} />;
  }
  return <div className={`avatar ${className}`}>{initials(name)}</div>;
}

function isSameDay(value, date) {
  return Boolean(value && date) && new Date(value).toDateString() === date.toDateString();
}

function normalizeWorkout(workout) {
  return {
    id: workout.id,
    title: workout.title,
    category: workout.category,
    duration: workout.duration_minutes,
    day: workout.scheduled_for
      ? new Date(workout.scheduled_for).toLocaleDateString()
      : 'Next up',
    completed: Boolean(workout.completed_at),
    completedAt: workout.completed_at,
    date: workout.scheduled_for || workout.completed_at || workout.created_at,
  };
}

function normalizeMeal(meal) {
  return {
    id: meal.id,
    name: meal.name,
    calories: meal.calories,
    protein: meal.protein_grams,
    time: meal.meal_type,
    loggedAt: meal.logged_at,
  };
}

function normalizeForumPost(post) {
  return {
    id: post.id,
    author: post.profiles?.display_name || 'ForgeFit member',
    avatarUrl: post.profiles?.avatar_url,
    body: post.body,
    time: new Date(post.created_at).toLocaleDateString(),
    likes: post.like_count || 0,
    imageUrl: getMediaUrl(post.media_assets),
  };
}

export default function FitnessDashboard({
  initialProfile,
  initialWorkouts,
  initialMeals,
  initialForumPosts,
  initialBlogPosts,
  initialNotifications,
  initialLikedIds = [],
}) {
  const [active, setActive] = useState('overview');
  const [workouts, setWorkouts] = useState(initialWorkouts.map(normalizeWorkout));
  const [meals, setMeals] = useState(initialMeals.map(normalizeMeal));
  const [posts, setPosts] = useState(initialForumPosts.map(normalizeForumPost));
  const [blogPosts, setBlogPosts] = useState(initialBlogPosts);
  const [notifications, setNotifications] = useState(initialNotifications);
  const [showNotifications, setShowNotifications] = useState(false);
  const [likedIds, setLikedIds] = useState(initialLikedIds);
  const [workoutTitle, setWorkoutTitle] = useState('');
  const [workoutCategory, setWorkoutCategory] = useState('Strength');
  const [mealTitle, setMealTitle] = useState('');
  const [mealCalories, setMealCalories] = useState('');
  const [mealProtein, setMealProtein] = useState('');
  const [postText, setPostText] = useState('');
  const [forumMedia, setForumMedia] = useState(null);
  const [blogTitle, setBlogTitle] = useState('');
  const [blogBody, setBlogBody] = useState('');
  const [blogCover, setBlogCover] = useState(null);
  const [showNew, setShowNew] = useState(false);
  const [error, setError] = useState('');
  // Set after loading, so dates use the visitor's time zone, not the server's.
  const [now, setNow] = useState(null);

  useEffect(() => {
    setNow(new Date());
  }, []);

  // The dashboard is only reachable when signed in, so identify here.
  useEffect(() => {
    if (!initialProfile?.id) return;
    // Only the user ID is sent: no name or email.
    posthog.identify(initialProfile.id);
  }, [initialProfile?.id]);

  useEffect(() => {
    if (!initialProfile?.id) return undefined;

    const supabase = createClient();
    const channel = supabase
      .channel(`dashboard:${initialProfile.id}`)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'forum_posts',
        },
        async (payload) => {
          if (payload.eventType === 'DELETE') {
            setPosts((items) => items.filter((item) => item.id !== payload.old.id));
            return;
          }

          const { data, error: fetchError } = await supabase
            .from('forum_posts')
            .select(
              '*, profiles:author(display_name, avatar_url), media_assets!forum_posts_media_asset_id_fkey(storage_bucket, object_path)'
            )
            .eq('id', payload.new.id)
            .eq('status', 'published')
            .maybeSingle();

          if (fetchError || !data) return;
          const updated = normalizeForumPost(data);
          // Keep a known post where it is; only new posts go to the top.
          setPosts((items) =>
            items.some((item) => item.id === updated.id)
              ? items.map((item) => (item.id === updated.id ? updated : item))
              : [updated, ...items]
          );
        }
      )
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'notifications',
          filter: `user_id=eq.${initialProfile.id}`,
        },
        (payload) => {
          setNotifications((items) => [
            payload.new,
            ...items.filter((item) => item.id !== payload.new.id),
          ]);
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [initialProfile?.id]);

  // Monday to Sunday of the current week.
  const week = useMemo(() => {
    if (!now) return [];
    const mondayOffset = (now.getDay() + 6) % 7;
    return ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((label, index) => {
      const date = new Date(now.getFullYear(), now.getMonth(), now.getDate() - mondayOffset + index);
      const done = workouts.filter((item) => isSameDay(item.completedAt, date));
      return {
        label,
        date,
        count: done.length,
        minutes: done.reduce((total, item) => total + item.duration, 0),
      };
    });
  }, [now, workouts]);

  const completedThisWeek = week.reduce((total, day) => total + day.count, 0);
  const minutesThisWeek = week.reduce((total, day) => total + day.minutes, 0);
  const openWorkouts = workouts.filter((item) => !item.completed).length;
  // Use the goal from the profile; without one, count planned workouts.
  const weekTotal = initialProfile?.weekly_goal || completedThisWeek + openWorkouts;
  const weekPercent = weekTotal ? Math.min(100, Math.round((completedThisWeek / weekTotal) * 100)) : 0;
  const mostMinutes = Math.max(1, ...week.map((day) => day.minutes));
  const todaysMeals = meals.filter((meal) => isSameDay(meal.loggedAt, now));
  const caloriesToday = todaysMeals.reduce((total, meal) => total + meal.calories, 0);
  const proteinToday = todaysMeals.reduce((total, meal) => total + meal.protein, 0);
  // The earliest scheduled date wins; unscheduled workouts use their creation date.
  const nextWorkout = workouts
    .filter((item) => !item.completed)
    .sort((a, b) => new Date(a.date || Date.now()) - new Date(b.date || Date.now()))[0];

  async function addWorkout(event) {
    event.preventDefault();
    if (!workoutTitle.trim()) return;
    setError('');
    try {
      const row = await unwrap(createWorkout({
        title: workoutTitle,
        category: workoutCategory,
        durationMinutes: 45,
      }));
      setWorkouts((items) => [normalizeWorkout(row), ...items]);
      setWorkoutTitle('');
      setShowNew(false);
    } catch (actionError) {
      setError(actionError.message);
    }
  }

  async function addMeal(event) {
    event.preventDefault();
    if (!mealTitle.trim() || mealCalories === '' || mealProtein === '') return;
    setError('');
    try {
      const row = await unwrap(createMeal({
        name: mealTitle,
        calories: Number(mealCalories),
        proteinGrams: Number(mealProtein),
      }));
      setMeals((items) => [normalizeMeal(row), ...items]);
      setMealTitle('');
      setMealCalories('');
      setMealProtein('');
    } catch (actionError) {
      setError(actionError.message);
    }
  }

  async function addPost(event) {
    event.preventDefault();
    const form = event.currentTarget;
    if (!postText.trim()) return;
    setError('');
    try {
      let media = null;
      if (forumMedia) media = await uploadMedia(forumMedia, 'forum-media');
      const row = await unwrap(createForumPost({ body: postText, mediaAssetId: media?.id ?? null }));
      setPosts((items) => [
        {
          ...normalizeForumPost({
            ...row,
            profiles: {
              display_name: initialProfile?.display_name || 'You',
              avatar_url: initialProfile?.avatar_url,
            },
          }),
          imageUrl: media?.url,
        },
        ...items.filter((item) => item.id !== row.id),
      ]);
      setPostText('');
      setForumMedia(null);
      form.reset();
    } catch (actionError) {
      setError(actionError.message);
    }
  }

  async function toggleWorkout(id) {
    setError('');
    try {
      await unwrap(toggleWorkoutAction(id));
      setWorkouts((items) =>
        items.map((item) =>
          item.id === id
            ? { ...item, completed: !item.completed, completedAt: item.completed ? null : new Date().toISOString() }
            : item
        )
      );
    } catch (actionError) {
      setError(actionError.message);
    }
  }

  async function toggleLike(id) {
    setError('');
    try {
      const { liked, likes } = await unwrap(toggleLikeAction(id));
      setLikedIds((ids) => (liked ? [...ids, id] : ids.filter((item) => item !== id)));
      setPosts((items) => items.map((item) => (item.id === id ? { ...item, likes } : item)));
    } catch (actionError) {
      setError(actionError.message);
    }
  }

  async function openNotifications() {
    const opening = !showNotifications;
    setShowNotifications(opening);
    if (!opening || !notifications.some((item) => !item.read_at)) return;
    const result = await markNotificationsRead();
    if (result.error) return;
    const readAt = new Date().toISOString();
    setNotifications((items) => items.map((item) => ({ ...item, read_at: item.read_at || readAt })));
  }

  async function uploadMedia(file, bucket) {
    const signResponse = await fetch('/api/uploads/sign', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        bucket,
        fileName: file.name,
        contentType: file.type,
        size: file.size,
      }),
    });
    if (!signResponse.ok) {
      throw new Error((await signResponse.json()).error || 'Upload authorization failed');
    }
    const signed = await signResponse.json();
    const uploadResponse = await fetch(signed.signedUrl, {
      method: 'PUT',
      headers: {
        Authorization: `Bearer ${signed.token}`,
        'Content-Type': file.type,
        'x-upsert': 'false',
      },
      body: file,
    });
    if (!uploadResponse.ok) throw new Error('The media upload failed');
    await unwrap(markMediaReady(signed.mediaAssetId));
    return {
      id: signed.mediaAssetId,
      url: getMediaUrl({ storage_bucket: bucket, object_path: signed.path }),
    };
  }

  async function addBlogPost(event) {
    event.preventDefault();
    const form = event.currentTarget;
    if (!blogTitle.trim() || !blogBody.trim()) return;
    setError('');
    try {
      let cover = null;
      if (blogCover) cover = await uploadMedia(blogCover, 'blog-media');
      const row = await unwrap(createBlogPost({
        title: blogTitle,
        body: blogBody,
        status: 'published',
        coverMediaId: cover?.id ?? null,
      }));
      setBlogPosts((items) => [{ ...row, coverUrl: cover?.url }, ...items]);
      setBlogTitle('');
      setBlogBody('');
      setBlogCover(null);
      form.reset();
    } catch (actionError) {
      setError(actionError.message);
    }
  }

  return (
    <div className="app">
      <aside className="sidebar">
        <div className="brand"><span className="brand-mark"><span /></span><span>FORGE<span>FIT</span></span></div>
        <nav className="nav">
          <p className="nav-label">Workspace</p>
          {navItems.map(([id, label]) => (
            <button key={id} className={active === id ? 'nav-item active' : 'nav-item'} onClick={() => setActive(id)}>
              <Icon name={id}/><span>{label}</span>
            </button>
          ))}
        </nav>
        <div className="sidebar-card">
          <div className="mini-ring" style={{ borderColor: weekPercent === 100 ? 'var(--red)' : '#353535' }}>{weekPercent}%</div>
          <div><strong>This week</strong><span>{completedThisWeek} of {weekTotal} sessions</span></div>
        </div>
        <form action="/auth/sign-out" method="post" className="profile" onSubmit={() => { posthog.capture('user_signed_out'); posthog.reset(); }}>
          <Avatar name={initialProfile?.display_name} url={initialProfile?.avatar_url} />
          <div><strong>{initialProfile?.display_name || 'Member'}</strong><span><Link href="/dashboard/profile">Edit profile</Link></span></div>
          <button type="submit" className="profile-signout" aria-label="Sign out"><Icon name="chevron" size={16}/></button>
        </form>
      </aside>

      <main className="main">
        <header className="topbar">
          <button className="mobile-brand" onClick={() => setActive('overview')} aria-label="Go to overview"><span className="brand-mark"><span /></span>FORGEFIT</button>
          <div className="top-actions">
            <Link href="/dashboard/profile" aria-label="Edit profile">
              <Avatar name={initialProfile?.display_name} url={initialProfile?.avatar_url} />
            </Link>
            <Link className="icon-button" href="/dashboard/training" aria-label="Training calendar" style={{ display: 'grid', placeItems: 'center' }}><Icon name="calendar"/></Link>
            <Link className="icon-button" href="/dashboard/messages" aria-label="Messages" style={{ display: 'grid', placeItems: 'center' }}><Icon name="community"/></Link>
            <button
              className="icon-button notification"
              aria-label="Notifications"
              aria-expanded={showNotifications}
              onClick={openNotifications}
            >
              <Icon name="bell"/>
              {notifications.filter((item) => !item.read_at).length > 0 && (
                <span className="notification-count">
                  {notifications.filter((item) => !item.read_at).length}
                </span>
              )}
            </button>
            <button className="add-button" onClick={() => setShowNew(true)}><Icon name="plus" size={18}/>New plan</button>
          </div>
          {showNotifications && (
            <div className="notification-panel">
              <div className="notification-panel-head">
                <strong>Notifications</strong>
                <button onClick={() => setShowNotifications(false)} aria-label="Close notifications">×</button>
              </div>
              {notifications.length === 0 ? (
                <p>No notifications yet.</p>
              ) : (
                notifications.slice(0, 8).map((notification) => (
                  <div className="notification-item" key={notification.id}>
                    <strong>{notification.title}</strong>
                    {notification.action_url?.startsWith('/dashboard/') && <p><Link href={notification.action_url}>View</Link></p>}
                    {notification.body && <p>{notification.body}</p>}
                    <small>{new Date(notification.created_at).toLocaleDateString()}</small>
                  </div>
                ))
              )}
              <p><Link href="/dashboard/settings">Email preferences</Link></p>
            </div>
          )}
        </header>

        <nav className="mobile-nav" aria-label="Dashboard navigation">
          {navItems.map(([id, label]) => (
            <button
              key={id}
              className={active === id ? 'mobile-nav-item active' : 'mobile-nav-item'}
              onClick={() => setActive(id)}
            >
              <Icon name={id} size={18}/>
              <span>{label}</span>
            </button>
          ))}
        </nav>

        <div className="content">
          {error && <div className="dashboard-error">{error}</div>}
          {active === 'overview' && (
            <>
              <section className="hero">
                <div>
                  <p className="eyebrow">{now ? now.toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' }) : 'Today'}</p>
                  <h1>Build the body.<br/><span>Own the day.</span></h1>
                  <p className="hero-copy">Your training, nutrition, and momentum—all in one focused workspace.</p>
                </div>
              </section>

              <section className="metrics">
                <article><div className="metric-icon red"><Icon name="fire"/></div><div><p>Calories eaten today</p><strong>{caloriesToday.toLocaleString('en-US')}</strong><span>{proteinToday}g protein</span></div></article>
                <article><div className="metric-icon"><Icon name="clock"/></div><div><p>Training time</p><strong>{Math.floor(minutesThisWeek / 60)}h {minutesThisWeek % 60}m</strong><span>Completed this week</span></div></article>
                <article><div className="metric-icon"><Icon name="target"/></div><div><p>Weekly sessions</p><strong>{completedThisWeek}/{weekTotal}</strong><span>{openWorkouts} still open</span></div></article>
              </section>

              <div className="dashboard-grid">
                <section className="panel activity-panel">
                  <div className="panel-head"><div><p className="eyebrow">This week</p><h2>Training minutes</h2></div></div>
                  <div className="chart">
                    {week.map((day) => (
                      <div className="bar-wrap" key={day.label}>
                        <div className={`bar ${isSameDay(day.date, now) ? 'hot' : ''}`} style={{ height: `${(day.minutes / mostMinutes) * 85}%`, minHeight: 4 }}>
                          <span>{day.minutes || ''}</span>
                        </div>
                        <small>{day.label[0]}</small>
                      </div>
                    ))}
                  </div>
                </section>

                <section className="panel today-panel">
                  <div className="panel-head"><div><p className="eyebrow">Up next</p><h2>Today&apos;s plan</h2></div></div>
                  {nextWorkout ? (
                    <>
                      <div className="workout-feature">
                        <div className="workout-art"><span>NEXT</span><strong>01</strong></div>
                        <div><p>{nextWorkout.category} · {nextWorkout.duration} min</p><h3>{nextWorkout.title}</h3></div>
                      </div>
                      <button className="primary-button" onClick={() => toggleWorkout(nextWorkout.id)}>Mark complete <Icon name="check" size={17}/></button>
                    </>
                  ) : (
                    <>
                      <p>No workouts waiting. Add one to plan your next session.</p>
                      <button className="primary-button" onClick={() => setShowNew(true)}>Add workout <Icon name="plus" size={17}/></button>
                    </>
                  )}
                </section>
              </div>

              <section className="panel schedule-panel">
                <div className="panel-head"><div><p className="eyebrow">Latest</p><h2>Recent workouts</h2><Link href="/dashboard/training">Plan, schedule and add exercises</Link></div><button className="text-button" onClick={() => setActive('workouts')}>All workouts <Icon name="arrow" size={16}/></button></div>
                <div className="schedule-list">
                  {workouts.slice(0,3).map((workout) => (
                    <button key={workout.id} className={workout.completed ? 'schedule-item done' : 'schedule-item'} onClick={() => toggleWorkout(workout.id)}>
                      <span className="day">{now ? new Date(workout.date).getDate() : ''}<small>{now ? new Date(workout.date).toLocaleDateString('en-US', { month: 'short' }).toUpperCase() : ''}</small></span>
                      <span className="schedule-line"/>
                      <span className="schedule-icon"><Icon name={workout.completed ? 'check' : 'workouts'} /></span>
                      <span className="schedule-info"><small>{workout.category} · {workout.duration} min</small><strong>{workout.title}</strong></span>
                      <span className="schedule-status">{workout.completed ? 'Completed' : workout.day}</span>
                      <Icon name="chevron" size={17}/>
                    </button>
                  ))}
                </div>
              </section>
            </>
          )}

          {active === 'workouts' && (
            <section className="page-section">
              <div className="page-heading"><div><p className="eyebrow">Training library</p><h1>Your workouts</h1><p>Build consistency with a plan designed around your week.</p></div><button className="add-button" onClick={() => setShowNew(true)}><Icon name="plus" size={18}/>Add workout</button></div>
              <div className="workout-grid">
                {workouts.map((workout) => <article className="workout-card" key={workout.id}><div className="workout-card-top"><span>{workout.category}</span><button onClick={() => toggleWorkout(workout.id)} className={workout.completed ? 'complete active' : 'complete'}><Icon name="check" size={16}/></button></div><h2>{workout.title}</h2><p><Icon name="clock" size={15}/>{workout.duration} minutes</p><div className="card-footer"><span>{workout.day}</span><button onClick={() => toggleWorkout(workout.id)}>{workout.completed ? 'Done' : 'Mark complete'} <Icon name="arrow" size={15}/></button></div></article>)}
              </div>
            </section>
          )}

          {active === 'nutrition' && (
            <section className="page-section">
              <div className="page-heading"><div><p className="eyebrow">Fuel your progress</p><h1>Nutrition plan</h1><p>Simple meals that support the work you put in.</p></div></div>
              <div className="nutrition-layout">
                <div className="panel macro-card"><p className="eyebrow">Eaten today</p><h2>{caloriesToday.toLocaleString('en-US')} kcal</h2><p>{proteinToday}g protein</p></div>
                <div className="panel meals-card"><div className="panel-head"><div><p className="eyebrow">History</p><h2>Recent meals</h2><p><Link href="/dashboard/nutrition">Diet plans</Link> · <Link href="/dashboard/recipes">Recipes</Link> · <Link href="/dashboard/history">History</Link></p></div></div><form className="inline-form" onSubmit={addMeal} style={{ flexWrap: 'wrap', gap: 8 }}>
                  <input value={mealTitle} onChange={(e) => setMealTitle(e.target.value)} placeholder="Add a meal..." aria-label="Meal name" minLength={2} maxLength={120} required style={{ flexBasis: '100%', borderRadius: 6 }} />
                  <input type="number" value={mealCalories} onChange={(e) => setMealCalories(e.target.value)} placeholder="Calories (kcal)" aria-label="Calories" min="0" max="5000" step="1" required style={{ width: 0, minWidth: 0, borderRadius: 6 }} />
                  <input type="number" value={mealProtein} onChange={(e) => setMealProtein(e.target.value)} placeholder="Protein (g)" aria-label="Protein in grams" min="0" max="500" step="1" required style={{ width: 0, minWidth: 0, borderRadius: 6 }} />
                  <button aria-label="Add meal" style={{ borderRadius: 6 }}><Icon name="plus" size={17}/></button>
                </form>{meals.map((meal)=><div className="meal" key={meal.id}><span className="meal-dot"/><div><small>{meal.time}</small><strong>{meal.name}</strong></div><p>{meal.calories} kcal <b>{meal.protein}g protein</b></p></div>)}</div>
              </div>
            </section>
          )}

          {active === 'community' && (
            <section className="page-section">
              <div className="page-heading"><div><p className="eyebrow">Momentum together</p><h1>Community</h1><p>Share wins, ask questions, and keep moving.</p></div></div>
              <div className="community-layout" style={{ gridTemplateColumns: '1fr' }}><div className="panel feed"><form className="post-form" onSubmit={addPost}><Avatar name={initialProfile?.display_name} url={initialProfile?.avatar_url} /><div className="post-form-fields"><input value={postText} onChange={(e)=>setPostText(e.target.value)} placeholder="Share a win or ask the community..." /><input type="file" accept="image/jpeg,image/png,image/webp,image/gif" onChange={(event) => setForumMedia(event.target.files?.[0] || null)} /></div><button>Post</button></form>{posts.map((post)=><article className="post" key={post.id}><Avatar name={post.author} url={post.avatarUrl} className="small" /><div><div className="post-head"><strong>{post.author}</strong><span>{post.time}</span></div><p>{post.body}</p>{post.imageUrl && <img src={post.imageUrl} alt="" style={{ display: 'block', maxWidth: '100%', height: 'auto', borderRadius: 8, margin: '12px 0' }} />}<button onClick={() => toggleLike(post.id)} aria-pressed={likedIds.includes(post.id)} style={likedIds.includes(post.id) ? { color: 'var(--red)' } : undefined}>♥ {post.likes} likes</button>{' '}<Link href={`/dashboard/community/${post.id}`}>Replies</Link></div></article>)}</div></div>
            </section>
          )}

          {active === 'blog' && (
            <section className="page-section">
              <div className="page-heading">
                <div><p className="eyebrow">Stories and guidance</p><h1>Fitness blog</h1><p>Publish training, nutrition, and recovery articles.</p></div>
              </div>
              <div className="community-layout">
                <div className="panel feed">
                  <form className="blog-form" onSubmit={addBlogPost}>
                    <label>Article title<input value={blogTitle} onChange={(event) => setBlogTitle(event.target.value)} required /></label>
                    <label>Article body<textarea value={blogBody} onChange={(event) => setBlogBody(event.target.value)} required /></label>
                    <label>Cover image<input type="file" accept="image/jpeg,image/png,image/webp,image/gif" onChange={(event) => setBlogCover(event.target.files?.[0] || null)} /></label>
                    <button className="primary-button">Publish article <Icon name="arrow" size={17}/></button>
                  </form>
                  {blogPosts.map((post) => (
                    <article className="post" key={post.id}>
                      <div>
                        <div className="post-head"><strong>{post.title}</strong><span>{new Date(post.published_at || post.created_at).toLocaleDateString()}</span></div>
                        {(post.coverUrl || getMediaUrl(post.media_assets)) && <img src={post.coverUrl || getMediaUrl(post.media_assets)} alt="" style={{ display: 'block', maxWidth: '100%', height: 'auto', borderRadius: 8, margin: '12px 0' }} />}
                        <p>{post.excerpt || post.body}</p>
                      </div>
                    </article>
                  ))}
                </div>
                <aside className="panel challenge">
                  <p className="eyebrow">Publishing rules</p>
                  <h2>Keep it useful</h2>
                  <p>Articles are public after publishing. Uploaded media is stored in Supabase Objects and is validated by type and size.</p>
                </aside>
              </div>
            </section>
          )}
        </div>
      </main>

      {showNew && <div className="modal-backdrop" onMouseDown={() => setShowNew(false)}><div className="modal" onMouseDown={(e)=>e.stopPropagation()}><div className="modal-head"><div><p className="eyebrow">Plan a session</p><h2>Add a workout</h2></div><button onClick={()=>setShowNew(false)}>×</button></div><form onSubmit={addWorkout}>{error && <p role="alert" style={{ color: 'var(--red)' }}>{error}</p>}<label>Workout name<input value={workoutTitle} onChange={(e)=>setWorkoutTitle(e.target.value)} placeholder="e.g. Lower body strength" autoFocus/></label><label>Focus<select value={workoutCategory} onChange={(e)=>setWorkoutCategory(e.target.value)}><option>Strength</option><option>Cardio</option><option>Mobility</option><option>Recovery</option></select></label><button className="primary-button">Create workout <Icon name="arrow" size={17}/></button></form></div></div>}
    </div>
  );
}
