import { useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { CalendarDays, Gift, Users, CheckCircle2, MapPin } from 'lucide-react';
import { PageIntro, Panel } from '../components/Panel.jsx';
import { api } from '../services/api.js';

export function JoinEvent() {
  const { eventId } = useParams();
  const [code, setCode] = useState(eventId || '');
  const [displayName, setDisplayName] = useState('');
  const [city, setCity] = useState('');
  const [joining, setJoining] = useState(false);
  const [joined, setJoined] = useState(false);
  const [error, setError] = useState('');
  const nav = useNavigate();

  async function join(e) {
    e.preventDefault();
    setJoining(true);
    setError('');
    try {
      if (import.meta.env.VITE_API_BASE_URL) {
        await api('/events/join', {
          method: 'POST',
          body: JSON.stringify({
            eventId: code.trim(),
            ...(displayName.trim() ? { displayName: displayName.trim() } : {}),
            ...(city.trim() ? { city: city.trim() } : {})
          })
        });
      }
      setJoined(true);
    } catch (err) {
      setError(err.message);
    } finally {
      setJoining(false);
    }
  }

  if (joined) {
    return (
      <>
        <PageIntro
          eyebrow="WELCOME TO THE EXCHANGE"
          title="You're in!"
          description="Your next step is to build a private wishlist so your Secret Santa has thoughtful ideas."
        />
        <Panel title="Winter Friends Exchange" subtitle="Exchange details">
          <div className="success-banner">
            <span>✓</span>
            <div>
              <b>Successfully joined</b>
              <small>
                {displayName.trim() ? `${displayName.trim()} · ` : ''}
                {city.trim() ? `${city.trim()} · ` : ''}
                Your place in the exchange is confirmed.
              </small>
            </div>
          </div>
          <div className="form-actions">
            <button className="btn primary" type="button" onClick={() => nav('/wishlist')}>
              Build my wishlist
            </button>
            <button className="btn secondary" type="button" onClick={() => nav('/participant')}>
              View exchange
            </button>
          </div>
        </Panel>
      </>
    );
  }

  return (
    <>
      <PageIntro
        eyebrow="YOU'VE BEEN INVITED"
        title="Join the exchange."
        description="Enter your invitation code and city so your Secret Santa knows where to send your gift."
      />
      <Panel title="Exchange invitation" subtitle="Confirm the details before joining">
        <div className="invite-preview">
          <div className="invite-icon">
            <Gift size={28} />
          </div>
          <div>
            <span>EVENT INVITATION</span>
            <h2>Winter Friends Exchange</h2>
            <div className="invite-meta">
              <span><Users size={15} />8 participants</span>
              <span><CalendarDays size={15} />24 Dec 2026</span>
              <span><Gift size={15} />₹1,800 budget</span>
            </div>
          </div>
        </div>
        <form className="join-form" onSubmit={join}>
          <label>
            Invitation code
            <input
              required
              value={code}
              onChange={e => setCode(e.target.value)}
              placeholder="Paste your event ID"
            />
          </label>
          <div className="form-grid">
            <label>
              Your name
              <input
                maxLength="80"
                value={displayName}
                onChange={e => setDisplayName(e.target.value)}
                placeholder="e.g. Priya Shah"
              />
            </label>
            <label>
              Your city
              <div className="input-with-icon">
                <MapPin size={16} />
                <input
                  maxLength="80"
                  value={city}
                  onChange={e => setCity(e.target.value)}
                  placeholder="e.g. Bengaluru, London"
                />
              </div>
            </label>
          </div>
          {error && <div className="error-banner">{error}</div>}
          <button className="btn primary full" type="submit" disabled={joining}>
            {joining ? 'Joining...' : 'Join exchange'} <CheckCircle2 size={16} />
          </button>
        </form>
      </Panel>
    </>
  );
}
