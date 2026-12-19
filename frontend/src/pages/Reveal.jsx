import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Gift,
  Eye,
  EyeOff,
  Compass,
  Heart,
  MapPin,
  MessageCircle,
  PackageCheck,
  Sparkles,
  Ban,
  Star
} from 'lucide-react';
import { PageIntro, Panel } from '../components/Panel.jsx';
import { MatchingTransparency } from '../components/MatchingTransparency.jsx';
import { api } from '../services/api.js';

const DEMO_DATA = {
  recipient: { displayName: 'Priya Shah', city: 'Bengaluru' },
  wishlist: {
    items: [
      { title: 'Insulated travel mug', price: 799, tier: 'must-have', category: 'Lifestyle' },
      { title: 'Paperback mystery novel', price: 499, tier: 'would-love', category: 'Books' },
      { title: 'Warm desk reading lamp', price: 1499, tier: 'would-love', category: 'Home' },
      { title: 'Strong floral perfumes', tier: 'please-avoid', category: 'Beauty' }
    ],
    interests: 'Books, travel, cozy evenings',
    dislikes: 'Strong perfumes',
    surpriseMe: true
  },
  budget: 1800,
  currency: 'INR',
  drawVersion: 1
};

export function Reveal({ eventName, eventId = '' }) {
  const [show, setShow] = useState(false);
  const [animating, setAnimating] = useState(false);
  const [assignment, setAssignment] = useState(null);
  const [error, setError] = useState('');

  async function reveal() {
    setError('');
    if (!show) {
      if (import.meta.env.VITE_API_BASE_URL && eventId) {
        try {
          const data = await api(`/events/${eventId}/assignment`);
          setAssignment(data);
        } catch (err) {
          setError(err.message);
          return;
        }
      }
      setAnimating(true);
      setTimeout(() => {
        setShow(true);
        setAnimating(false);
      }, 420);
    } else {
      setShow(false);
    }
  }

  const active = assignment || DEMO_DATA;
  const recipient = active.recipient || DEMO_DATA.recipient;
  const wishlist = active.wishlist || DEMO_DATA.wishlist;
  const items = wishlist.items || [];
  const mustHaves = items.filter(i => i.tier === 'must-have');
  const wouldLoves = items.filter(i => !i.tier || i.tier === 'would-love');
  const avoids = items.filter(i => i.tier === 'please-avoid');
  const interestTags = wishlist.interests
    ? wishlist.interests.split(',').map(s => s.trim()).filter(Boolean)
    : [];
  const budgetSymbol = active.currency === 'USD' ? '$' : active.currency === 'GBP' ? '£' : '₹';

  return (
    <>
      <PageIntro
        eyebrow="THE SURPRISE REVEAL"
        title="Your Secret Santa assignment."
        description="Verified via Cognito JWT so only your own recipient and their authorised gift preferences appear here."
      />
      <Panel title="Private mission envelope" subtitle={eventName}>
        <div className={`reveal-card ${show ? 'is-revealed' : ''} ${animating ? 'is-unwrapping' : ''}`}>
          <div className="gift-box-wrap" aria-hidden="true">
            <div className="gift-box-lid">
              <span className="gift-box-bow" />
            </div>
            <div className="gift-box-base">
              <Gift size={42} strokeWidth={1.6} />
            </div>
          </div>

          {show ? (
            <>
              <div className="eyebrow mission-kicker">
                <Sparkles size={12} /> Your mission begins!
              </div>
              <h2>{recipient.displayName}</h2>
              <p>
                {recipient.city ? (
                  <>
                    <MapPin size={13} style={{ verticalAlign: '-2px', marginRight: 4 }} />
                    {recipient.city} ·{' '}
                  </>
                ) : null}
                Budget {budgetSymbol}
                {Number(active.budget || 1800).toLocaleString()} · Draw v{active.drawVersion || 1}
              </p>

              {interestTags.length > 0 && (
                <div className="recipient-wishes">
                  {interestTags.map(tag => (
                    <span key={tag}><Heart size={12} />{tag}</span>
                  ))}
                  {wishlist.surpriseMe && (
                    <span className="surprise-tag"><Sparkles size={12} />Open to surprises</span>
                  )}
                </div>
              )}

              <div className="reveal-wishlist-grid">
                <div className="reveal-wish-card">
                  <b><Star size={14} /> Must-have</b>
                  {mustHaves.length ? (
                    <ul>
                      {mustHaves.map((item, i) => (
                        <li key={i}>{item.title}{item.price ? ` · ${budgetSymbol}${item.price}` : ''}</li>
                      ))}
                    </ul>
                  ) : <small>None listed</small>}
                </div>
                <div className="reveal-wish-card">
                  <b><Heart size={14} /> Would-love</b>
                  {wouldLoves.length ? (
                    <ul>
                      {wouldLoves.map((item, i) => (
                        <li key={i}>{item.title}{item.price ? ` · ${budgetSymbol}${item.price}` : ''}</li>
                      ))}
                    </ul>
                  ) : <small>None listed</small>}
                </div>
                <div className="reveal-wish-card is-avoid">
                  <b><Ban size={14} /> Please-avoid</b>
                  {avoids.length || wishlist.dislikes ? (
                    <ul>
                      {avoids.map((item, i) => <li key={i}>{item.title}</li>)}
                      {wishlist.dislikes && <li>{wishlist.dislikes}</li>}
                    </ul>
                  ) : <small>No restrictions</small>}
                </div>
              </div>

              <div className="mission-shortcuts">
                <Link className="btn secondary" to="/gift-compass">
                  <Compass size={16} /> Gift Compass
                </Link>
                <Link className="btn secondary" to="/messages">
                  <MessageCircle size={16} /> Ask anonymously
                </Link>
                <Link className="btn secondary" to="/tracking">
                  <PackageCheck size={16} /> Track progress
                </Link>
              </div>
            </>
          ) : (
            <>
              <h2>Your wrapped surprise is waiting.</h2>
              <p>Tap below to unwrap only the friend you're gifting this season.</p>
            </>
          )}

          <div className="reveal-actions">
            <button className="btn primary" onClick={reveal}>
              {show ? (
                <><EyeOff size={17} /> Hide assignment</>
              ) : (
                <><Eye size={17} /> Unwrap my person</>
              )}
            </button>
          </div>
          {error && <div className="error-banner">{error}</div>}
        </div>
      </Panel>

      <MatchingTransparency
        compact
        status="CONSTRAINTS"
        drawVersion={active.drawVersion || 1}
        totalParticipants={8}
        exclusionsCount={2}
      />
    </>
  );
}
