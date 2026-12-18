import { useState } from 'react';
import { Link } from 'react-router-dom';
import { PageIntro, Panel } from '../components/Panel.jsx';
import { Gift, Eye, EyeOff, Compass, Heart, MapPin } from 'lucide-react';
import { api } from '../services/api.js';

const DEMO_DATA = {
  recipient: { displayName: 'Priya Shah', city: 'Bengaluru' },
  wishlist: {
    items: [
      { title: 'Insulated travel mug', price: 799 },
      { title: 'Paperback mystery novel', price: 499 },
      { title: 'Desk reading lamp', price: 1499 }
    ],
    interests: 'Books, travel, cozy evenings',
    dislikes: 'Strong perfumes'
  },
  budget: 1800,
  currency: 'INR'
};

export function Reveal({ eventName, eventId = '' }) {
  const [show, setShow] = useState(false);
  const [assignment, setAssignment] = useState(null);
  const [error, setError] = useState('');

  async function reveal() {
    setError('');
    if (!show && import.meta.env.VITE_API_BASE_URL && eventId) {
      try {
        const data = await api(`/events/${eventId}/assignment`);
        setAssignment(data);
      } catch (err) {
        setError(err.message);
        return;
      }
    }
    setShow(v => !v);
  }

  const active = assignment || DEMO_DATA;
  const recipient = active.recipient || DEMO_DATA.recipient;
  const wishlist = active.wishlist || DEMO_DATA.wishlist;
  const interestTags = wishlist.interests
    ? wishlist.interests.split(',').map(s => s.trim()).filter(Boolean)
    : [];
  const budgetSymbol = active.currency === 'USD' ? '$' : active.currency === 'GBP' ? '£' : '₹';

  return (
    <>
      <PageIntro
        eyebrow="THE BIG REVEAL"
        title="Your Secret Santa assignment."
        description="Verified via Cognito JWT so only your own assignment and their private wishlist appear here."
      />
      <Panel title="Your recipient" subtitle={eventName}>
        <div className={`reveal-card ${show ? 'is-revealed' : ''}`}>
          <div className="reveal-gift"><Gift size={54} /></div>
          {show ? (
            <>
              <div className="eyebrow">YOU'RE GIFTING</div>
              <h2>{recipient.displayName}</h2>
              <p>
                {recipient.city ? (
                  <>
                    <MapPin size={13} style={{ verticalAlign: '-2px', marginRight: 4 }} />
                    {recipient.city} ·{' '}
                  </>
                ) : null}
                {wishlist.items?.length || 0} wishlist ideas · Budget {budgetSymbol}
                {Number(active.budget || 1800).toLocaleString()}
              </p>
              {interestTags.length > 0 && (
                <div className="recipient-wishes">
                  {interestTags.map(tag => (
                    <span key={tag}><Heart size={13} />{tag}</span>
                  ))}
                </div>
              )}
              {wishlist.items?.length > 0 && (
                <div className="notice" style={{ maxWidth: 460, margin: '0 auto 20px', textAlign: 'left' }}>
                  <b>Private wishlist</b>
                  <ul style={{ margin: '8px 0 0', paddingLeft: 18 }}>
                    {wishlist.items.map((item, idx) => (
                      <li key={idx}>
                        {item.title}
                        {item.price ? ` (est. ${budgetSymbol}${item.price})` : ''}
                      </li>
                    ))}
                  </ul>
                  {wishlist.dislikes && (
                    <small style={{ display: 'block', marginTop: 8 }}>
                      <b>Avoid:</b> {wishlist.dislikes}
                    </small>
                  )}
                </div>
              )}
            </>
          ) : (
            <>
              <h2>Your surprise is waiting.</h2>
              <p>Tap below to reveal only the person you're gifting.</p>
            </>
          )}
          <div className="reveal-actions">
            <button className="btn primary" onClick={reveal}>
              {show ? (
                <><EyeOff size={17} />Hide assignment</>
              ) : (
                <><Eye size={17} />Reveal my person</>
              )}
            </button>
            {show && (
              <Link className="btn secondary" to="/gift-compass">
                <Compass size={17} />Find a gift
              </Link>
            )}
          </div>
          {error && <div className="error-banner">{error}</div>}
        </div>
      </Panel>
    </>
  );
}
