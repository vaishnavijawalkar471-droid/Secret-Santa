import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  ShieldCheck,
  RefreshCw,
  Compass,
  Snowflake,
  Gift,
  Sparkles,
  Heart,
} from 'lucide-react';

export function Landing() {
  const stars = useMemo(() => {
    const items = [];
    for (let i = 0; i < 28; i++) {
      const r1 = ((i * 9301 + 49297) % 233280) / 233280;
      const r2 = ((i * 7621 + 12345) % 233280) / 233280;
      const r3 = ((i * 3571 + 9871) % 233280) / 233280;
      items.push({
        id: i,
        top: `${(4 + r1 * 62).toFixed(1)}%`,
        left: `${(3 + r2 * 94).toFixed(1)}%`,
        size: `${(2 + r3 * 3.2).toFixed(1)}px`,
        delay: `${(r1 * 4.5).toFixed(2)}s`,
        duration: `${(2.4 + r2 * 3.2).toFixed(2)}s`,
        tint: i % 5 === 0 ? 'gold' : i % 7 === 0 ? 'aqua' : 'white',
      });
    }
    return items;
  }, []);

  return (
    <>
      <section className="hero-night">
        <div className="hero-night-media" aria-hidden="true">
          <img
            src="/santa-sleigh-night.jpg"
            alt="Santa Claus riding a crimson and gold sleigh overflowing with colorful gifts pulled by reindeer across a glowing winter night sky"
            className="hero-night-img"
            loading="eager"
          />
          <div className="hero-aurora-layer" />
          <div className="hero-twinkles">
            {stars.map((s) => (
              <span
                key={s.id}
                className={`twinkle-star is-${s.tint}`}
                style={{
                  top: s.top,
                  left: s.left,
                  width: s.size,
                  height: s.size,
                  animationDelay: s.delay,
                  animationDuration: s.duration,
                }}
              />
            ))}
          </div>
          <div className="hero-scrim-left" />
          <div className="hero-scrim-bottom" />
        </div>

        <div className="hero-night-inner">
          <div className="hero-night-copy">
            <div className="eyebrow-pill hero-pill-night">
              <Sparkles size={12} />
              <span>Christmas Eve, made magical</span>
            </div>
            <h1>
              Make the season
              <br />
              <em>full of wonder.</em>
            </h1>
            <p>
              Gather your favorite people under one starry sky. Set a budget, share wishlists
              quietly, and keep every match a real surprise until the night you unwrap.
            </p>
            <div className="hero-actions">
              <Link className="btn primary hero-primary-glow" to="/create">
                Create an exchange <ArrowRight size={17} />
              </Link>
              <Link className="btn hero-secondary-glass" to="/join">
                Join with a code
              </Link>
            </div>
            <div className="trust-line hero-trust-night">
              <ShieldCheck size={15} />
              <span>Private matches · No spoilers · Free for your circle</span>
            </div>
          </div>

          <div className="hero-magic-chips" aria-label="Highlights">
            <div className="magic-chip">
              <span className="magic-chip-icon icon-ruby">
                <Heart size={14} />
              </span>
              <div>
                <b>Private wishlists</b>
                <small>Seen only by your Santa</small>
              </div>
            </div>
            <div className="magic-chip">
              <span className="magic-chip-icon icon-gold">
                <Sparkles size={14} />
              </span>
              <div>
                <b>Fair magical draw</b>
                <small>Exclusions respected automatically</small>
              </div>
            </div>
            <div className="magic-chip">
              <span className="magic-chip-icon icon-frost">
                <Snowflake size={14} />
              </span>
              <div>
                <b>Zero spoilers</b>
                <small>Only you see who you're gifting</small>
              </div>
            </div>
          </div>
        </div>
      </section>

      <div className="landing-body">
        <section className="steps-section">
          <div className="section-heading">
            <span className="eyebrow">HOW IT WORKS</span>
            <h2>From group chat chaos to all wrapped up.</h2>
            <p className="section-sub">
              Three quiet steps so you spend less time chasing spreadsheets and more time picking a
              gift they'll keep.
            </p>
          </div>
          <div className="steps">
            <article className="step-card">
              <span className="step-number">01</span>
              <h3>Set up your exchange</h3>
              <p>
                Pick a date, set a comfortable budget, and add any pairings that shouldn't draw each
                other this year.
              </p>
            </article>
            <article className="step-card">
              <span className="step-number">02</span>
              <h3>Send one invite link</h3>
              <p>
                Friends hop in, jot down what they'd love (and what to skip), and keep their list
                tucked away privately.
              </p>
            </article>
            <article className="step-card">
              <span className="step-number">03</span>
              <h3>Draw &amp; keep the secret</h3>
              <p>
                Run a fair match in one tap. Everyone reveals only their own person — not even the
                organizer sees the full list.
              </p>
            </article>
          </div>
        </section>

        <section className="feature-strip">
          <div className="feature-item">
            <span className="feature-icon">
              <Compass size={19} />
            </span>
            <b>Gift Compass</b>
            <small>Practical gift ideas tailored to their wishlist and your budget.</small>
          </div>
          <div className="feature-item">
            <span className="feature-icon">
              <RefreshCw size={19} />
            </span>
            <b>Easy dropout fixes</b>
            <small>If someone cancels late, affected matches repair without spoiling the rest.</small>
          </div>
          <div className="feature-item">
            <span className="feature-icon">
              <ShieldCheck size={19} />
            </span>
            <b>Private by design</b>
            <small>You only ever see the person you're gifting. No public assignment sheet.</small>
          </div>
        </section>

        <section className="cta-banner">
          <div className="cta-banner-copy">
            <span className="cta-kicker">
              <Gift size={14} /> Ready when your group is
            </span>
            <h2>Start your 2026 Secret Santa in under a minute.</h2>
          </div>
          <Link className="btn cta-btn" to="/create">
            Start an exchange <ArrowRight size={16} />
          </Link>
        </section>
      </div>
    </>
  );
}
