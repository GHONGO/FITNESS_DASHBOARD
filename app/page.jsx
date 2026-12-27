import Link from 'next/link';
import Image from 'next/image';
import ScrollReveal from '../components/ScrollReveal';

export default function HomePage() {
  return (
    <main className="landing-page">
      <nav className="landing-nav" aria-label="Primary navigation">
        <Link href="/" className="landing-brand">
          <span className="brand-mark"><span /></span>
          <span>FORGE<span>FIT</span></span>
        </Link>
        <div>
          <Link href="/blog">Fitness blog</Link>
          <Link href="/login">Sign in</Link>
          <Link href="/signup" className="landing-primary-link">Start free</Link>
        </div>
      </nav>

      <section className="landing-hero">
        <div className="landing-copy">
          <p className="eyebrow">Training · Nutrition · Momentum</p>
          <h1>Build the body.<br /><span>Own the day.</span></h1>
          <p>
            ForgeFit brings workouts, nutrition, community, and fitness guidance
            into one focused workspace built for consistent progress.
          </p>
          <div className="landing-actions">
            <Link href="/signup" className="landing-primary-link">Create your plan</Link>
            <Link href="/blog" className="landing-secondary-link">Explore the blog</Link>
          </div>
        </div>
        <div className="landing-hero-media" aria-label="Modern gym equipment">
          <Image
            src="https://images.unsplash.com/photo-1534438327276-14e5300c3a48?auto=format&fit=crop&w=1200&q=85"
            alt="Modern gym equipment ready for a workout"
            fill
            priority
            sizes="(max-width: 800px) 100vw, 420px"
          />
          <div className="landing-media-overlay">
            <span>84</span>
            <small>READINESS</small>
            <p>One plan. Clear priorities. Daily momentum.</p>
          </div>
        </div>
      </section>

      <ScrollReveal
        as="section"
        className="landing-features"
        aria-labelledby="features-heading"
      >
        <div className="landing-section-heading">
          <p className="eyebrow">Everything in one place</p>
          <h2 id="features-heading">A better way to stay on track</h2>
        </div>
        <div className="landing-feature-grid">
          <article>
            <span>01</span>
            <h3>Workout planning</h3>
            <p>Build a weekly training plan, schedule sessions, and mark completed workouts.</p>
          </article>
          <article>
            <span>02</span>
            <h3>Nutrition tracking</h3>
            <p>Log meals and monitor daily calories and protein against clear targets.</p>
          </article>
          <article>
            <span>03</span>
            <h3>Community and guidance</h3>
            <p>Share progress, join conversations, and publish useful fitness articles.</p>
          </article>
        </div>
      </ScrollReveal>

      <ScrollReveal as="section" className="landing-cta">
        <div>
          <p className="eyebrow">Start today</p>
          <h2>Turn intent into a plan.</h2>
        </div>
        <Link href="/signup" className="landing-primary-link">Create a free account</Link>
      </ScrollReveal>

      <footer className="landing-footer">
        <span>© {new Date().getFullYear()} ForgeFit</span>
        <div>
          <Link href="/blog">Blog</Link>
          <Link href="/login">Sign in</Link>
          <Link href="/signup">Create account</Link>
        </div>
      </footer>
    </main>
  );
}
