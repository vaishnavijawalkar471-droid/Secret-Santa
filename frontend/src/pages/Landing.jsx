import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  ChevronDown,
  ShieldCheck,
  RefreshCw,
  Compass,
  Snowflake,
  Gift,
  Sparkles,
  Heart,
  MessageCircle,
  Lock,
  Star,
} from 'lucide-react';

export function Landing() {
  const stars = useMemo(() => {
    const items = [];
    for (let i = 0; i < 36; i++) {
      const r1 = ((i * 9301 + 49297) % 233280) / 233280;
      const r2 = ((i * 7621 + 12345) % 233280) / 233280;
      const r3 = ((i * 3571 + 9871) % 233280) / 233280;
      items.push({
        id: i,
        top: `${(3 + r1 * 56).toFixed(1)}%`,
        left: `${(2 + r2 * 96).toFixed(1)}%`,
        size: `${(1.8 + r3 * 3.0).toFixed(1)}px`,
        delay: `${(r1 * 4.5).toFixed(2)}s`,
        duration: `${(2.4 + r2 * 3.4).toFixed(2)}s`,
        tint: i % 5 === 0 ? 'gold' : i % 7 === 0 ? 'aqua' : 'white',
      });
    }
    return items;
  }, []);

  const scrollToExplore = () => {
    document.getElementById('how-it-works')?.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <>
      <section className="hero-night" aria-label="Secret Santa, Sorted hero">
        <div className="hero-night-media" aria-hidden="true">
          {/* Full-bleed sky backdrop ensures zero hard edges at any extreme aspect ratio */}
          <div className="hero-sky-fill" />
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
          <div className="hero-scrim-top" />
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
              Gather friends across any city. Set a budget, share wishlists privately, and keep
              every match a true surprise until unwrap night.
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
              <span>Cognito private · Fair draws · Free for your circle</span>
            </div>
          </div>

          <div className="hero-bottom-rail">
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
                  <small>Exclusions respected strictly</small>
                </div>
              </div>
              <div className="magic-chip">
                <span className="magic-chip-icon icon-frost">
                  <Snowflake size={14} />
                </span>
                <div>
                  <b>Zero spoilers</b>
                  <small>Only you see your match</small>
                </div>
              </div>
            </div>

            <button
              type="button"
              className="hero-scroll-cue"
              onClick={scrollToExplore}
              aria-label="Scroll to explore how it works"
            >
              <span>Scroll to explore</span>
              <ChevronDown size={15} />
            </button>
          </div>
        </div>

        {/* Soft curved horizon transition into the distinct scrolled background */}
        <svg
          className="hero-horizon-curve"
          viewBox="0 0 1440 76"
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          <path d="M0,44 C260,84 520,6 760,34 C1020,64 1240,12 1440,38 L1440,76 L0,76 Z" />
        </svg>
      </section>

      <div className="landing-scrolled-zone">
        <div className="scrolled-bg-decor" aria-hidden="true">
          <span className="scrolled-orb orb-a" />
          <span className="scrolled-orb orb-b" />
          <span className="scrolled-orb orb-c" />
        </div>

        <div className="landing-body">
          <section className="steps-section" id="how-it-works">
            <div className="section-heading">
              <span className="eyebrow">HOW IT WORKS</span>
              <h2>From group chat chaos to all wrapped up.</h2>
              <p className="section-sub">
                Three effortless steps so you spend less time chasing spreadsheets and more time
                choosing a gift they'll actually keep.
              </p>
            </div>
            <div className="steps">
              <article className="step-card">
                <div className="step-top">
                  <span className="step-number">01</span>
                  <Gift size={18} className="step-accent-icon" />
                </div>
                <h3>Set up your exchange</h3>
                <p>
                  Pick a date, set a comfortable budget, and block any pairings that shouldn't draw
                  each other this year.
                </p>
              </article>
              <article className="step-card">
                <div className="step-top">
                  <span className="step-number">02</span>
                  <Heart size={18} className="step-accent-icon" />
                </div>
                <h3>Share one invite link</h3>
                <p>
                  Friends join from any city, add Must-have and Please-avoid wishes, and keep their
                  list tucked away privately.
                </p>
              </article>
              <article className="step-card">
                <div className="step-top">
                  <span className="step-number">03</span>
                  <Lock size={18} className="step-accent-icon" />
                </div>
                <h3>Draw &amp; keep the secret</h3>
                <p>
                  Run an atomic constraint-aware draw. Everyone unwraps only their own match — not
                  even the organiser sees the pairs.
                </p>
              </article>
            </div>
          </section>

          <section className="showcase-section">
            <div className="section-heading">
              <span className="eyebrow">BUILT FOR THE HARD PART</span>
              <h2>Every detail made thoughtful &amp; unspoilable.</h2>
              <p className="section-sub">
                Explore the tools that keep your exchange fair, private, and joyful from first
                invite to final unwrap.
              </p>
            </div>

            <div className="showcase-grid">
              <Link to="/organizer" className="showcase-card is-featured">
                <span className="showcase-icon icon-ruby">
                  <RefreshCw size={20} />
                </span>
                <div className="showcase-meta">
                  <span className="showcase-tag">Signature feature</span>
                  <h3>Santa's SOS Recovery</h3>
                  <p>
                    Someone drops out after reveals started? Preview how many assignments stay
                    intact, then rematch atomically with zero mappings leaked.
                  </p>
                  <span className="showcase-link">
                    Preview Santa's SOS <ArrowRight size={14} />
                  </span>
                </div>
              </Link>

              <Link to="/gift-compass" className="showcase-card">
                <span className="showcase-icon icon-gold">
                  <Compass size={20} />
                </span>
                <div className="showcase-meta">
                  <span className="showcase-tag">Smart gifting</span>
                  <h3>Gift Compass</h3>
                  <p>
                    Get three thoughtful ideas tuned to interests, dislikes, existing items, and
                    budget — complete with budget-friendly swaps.
                  </p>
                  <span className="showcase-link">
                    Explore ideas <ArrowRight size={14} />
                  </span>
                </div>
              </Link>

              <Link to="/messages" className="showcase-card">
                <span className="showcase-icon icon-frost">
                  <MessageCircle size={20} />
                </span>
                <div className="showcase-meta">
                  <span className="showcase-tag">Zero spoilers</span>
                  <h3>Anonymous Santa Chat</h3>
                  <p>
                    Ask your recipient about snacks, sizes, or vibes without ever exposing your name
                    or city in the conversation.
                  </p>
                  <span className="showcase-link">
                    Open messages <ArrowRight size={14} />
                  </span>
                </div>
              </Link>

              <Link to="/wishlist" className="showcase-card">
                <span className="showcase-icon icon-ruby">
                  <Star size={20} />
                </span>
                <div className="showcase-meta">
                  <span className="showcase-tag">Privacy first</span>
                  <h3>Tiered Smart Wishlist</h3>
                  <p>
                    Sort wishes into Must-have, Would-love, Please-avoid, and Surprise me — shared
                    strictly with your assigned Santa.
                  </p>
                  <span className="showcase-link">
                    Build wishlist <ArrowRight size={14} />
                  </span>
                </div>
              </Link>
            </div>
          </section>

          <section className="feature-strip">
            <div className="feature-item">
              <span className="feature-icon">
                <Compass size={19} />
              </span>
              <b>Honest Gift Compass</b>
              <small>Clear rule-based ranking today, Bedrock-ready when configured.</small>
            </div>
            <div className="feature-item">
              <span className="feature-icon">
                <RefreshCw size={19} />
              </span>
              <b>Atomic dropout fixes</b>
              <small>Optimistic locking protects matches from race conditions.</small>
            </div>
            <div className="feature-item">
              <span className="feature-icon">
                <ShieldCheck size={19} />
              </span>
              <b>Private by design</b>
              <small>Secured with AWS Cognito, Lambda, and single-table DynamoDB.</small>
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
      </div>
    </>
  );
}
