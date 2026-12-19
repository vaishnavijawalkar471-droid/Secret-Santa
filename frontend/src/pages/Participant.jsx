import { Link } from 'react-router-dom';
import { Compass, MessageCircle, PackageCheck, Heart, Gift } from 'lucide-react';
import { PageIntro, Panel } from '../components/Panel.jsx';

export function Participant({ eventName, userName }) {
  return (
    <>
      <PageIntro
        eyebrow="YOUR SECRET SANTA SPACE"
        title={userName ? `Hello, ${userName}.` : 'Hello there.'}
        description="Your private exchange hub — reveal your match, ask anonymously, and track your surprise."
      />
      <div className="participant-layout">
        <Panel title={eventName} subtitle="Your exchange">
          <div className="participant-event">
            <div className="participant-date">
              <span>DEC</span>
              <b>24</b>
            </div>
            <div>
              <b>Gift exchange</b>
              <small>24 December 2026</small>
            </div>
            <div className="participant-budget">
              ₹1,800
              <small>budget</small>
            </div>
          </div>
          <div className="notice">
            <b>Your assignment is private.</b>
            <br />
            Verified via Cognito so only your own recipient and authorised wishlist appear.
          </div>
          <div className="form-actions" style={{ marginTop: 18 }}>
            <Link to="/reveal" className="btn primary">
              <Gift size={16} /> Unwrap my assignment
            </Link>
            <Link to="/messages" className="btn secondary">
              <MessageCircle size={16} /> Anonymous chat
            </Link>
          </div>
        </Panel>
        <Panel title="Next steps" subtitle="Your private mission checklist">
          <div className="check-row">
            <span className="check done">✓</span>
            <div>
              <b>Organise your wishlist</b>
              <small>Must-have, Would-love, Please-avoid, and Surprise me.</small>
            </div>
            <Link to="/wishlist">Edit</Link>
          </div>
          <div className="check-row">
            <span className="check pending">↗</span>
            <div>
              <b>Open Gift Compass</b>
              <small>Get 3 personalised ideas within budget.</small>
            </div>
            <Link to="/gift-compass">Open</Link>
          </div>
          <div className="check-row">
            <span className="check pending">↗</span>
            <div>
              <b>Update progress tracker</b>
              <small>Purchased? Wrapped? Keep it private from your recipient.</small>
            </div>
            <Link to="/tracking">Track</Link>
          </div>
        </Panel>
      </div>
      <div className="feature-strip" style={{ marginTop: 4 }}>
        <Link to="/wishlist" className="feature-item feature-link">
          <span className="feature-icon"><Heart size={19} /></span>
          <b>Smart Wishlist</b>
          <small>Share wishes privately with clear privacy tiers.</small>
        </Link>
        <Link to="/gift-compass" className="feature-item feature-link">
          <span className="feature-icon"><Compass size={19} /></span>
          <b>Gift Compass</b>
          <small>Thoughtful ideas tuned to interests &amp; dislikes.</small>
        </Link>
        <Link to="/tracking" className="feature-item feature-link">
          <span className="feature-icon"><PackageCheck size={19} /></span>
          <b>Progress Tracker</b>
          <small>Private 5-stage gifting checklist just for you.</small>
        </Link>
      </div>
    </>
  );
}
