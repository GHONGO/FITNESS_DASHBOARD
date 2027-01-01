import Link from 'next/link';

export const metadata = { title: 'Privacy policy' };

const CONTACT = process.env.NEXT_PUBLIC_CONTACT_EMAIL;

export default function PrivacyPage() {
  return (
    <main style={{ maxWidth: 720, margin: '40px auto', padding: '0 20px', lineHeight: 1.7 }}>
      <p><Link href="/">← Home</Link></p>
      <h1>Privacy policy</h1>
      <p>Last updated: 1 January 2027</p>
      <p>This explains what ForgeFit collects, why, and who can see it.</p>

      <h2>What we collect</h2>
      <ul>
        <li>Account details: your email address and name. With Google sign-in we also receive basic profile information from Google.</li>
        <li>What you enter: profile photo, goals, workouts, exercises, meals, diet plans, recipes, forum posts, replies, likes, blog posts and images.</li>
        <li>Usage and error data: actions such as creating a workout or logging a meal type, pages visited, errors and technical logs. Analytics is linked to your account ID, not your name or email.</li>
        <li>Technical data such as your IP address and browser type, and cookies or local storage used to keep you signed in and to measure usage.</li>
      </ul>

      <h2>Why we use it</h2>
      <p>To run your account and the features you use, send the weekly summary email, keep the service secure, moderate content and fix problems. We do not sell your data.</p>

      <h2>Who can see what</h2>
      <ul>
        <li>Other members can see your display name, photo, forum activity, and anything you publish or share.</li>
        <li>Published blog posts, and your name and photo on them, are public. Forum posts and shared recipes should also be treated as public.</li>
        <li>Anyone who has the link to an uploaded image can open it.</li>
        <li>Your goals, workouts, meals and diet plans are not shown to other members, except a coach whose invitation you accept, until either of you ends it. Private messages are shown to you and the person you send them to. They are not end-to-end encrypted. Site administrators can access data, including messages, to run and protect the service, and moderators can view profiles and remove content.</li>
      </ul>

      <h2>Services we use</h2>
      <p>Your data is processed by these providers, which may store it outside your country: Supabase (accounts, database and files), Vercel (hosting), Google (sign-in), Resend (email), Upstash (rate limits and scheduled jobs), PostHog (analytics and logs) and Sentry (error reports).</p>

      <h2>Your choices</h2>
      <ul>
        <li>Edit your profile, delete your content where the app allows it, and turn off weekly emails in Email preferences or from the link in any summary.</li>
        <li>Ask for a copy of your data, a correction, or deletion of your account.</li>
      </ul>
      <p>We keep your data while your account is open, unless you ask us to delete it or the law requires us to keep it.</p>

      <h2>Contact</h2>
      <p>{CONTACT ? <>Email <a href={`mailto:${CONTACT}`}>{CONTACT}</a>.</> : 'Contact the site administrator.'}</p>
    </main>
  );
}
