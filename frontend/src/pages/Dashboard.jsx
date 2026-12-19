import { Link } from 'react-router-dom';
import { Gift, Plus, Users } from 'lucide-react';
import { PageIntro, Panel } from '../components/Panel.jsx';

export function Dashboard({ eventName, userName }) {
  const title = userName ? `Your exchanges, ${userName}.` : 'Your exchanges.';

  return (
    <>
      <PageIntro
        eyebrow="WELCOME BACK"
        title={title}
        description="Everything for your upcoming celebrations, in one place."
      />
      <div className="dashboard-grid">
        <div>
          <Panel title="Upcoming exchange" subtitle="Next celebration">
            <div className="event-card">
              <div className="event-card-top">
                <span className="status live">Open</span>
                <span>24 Dec 2026</span>
              </div>
              <h2>{eventName}</h2>
              <div className="event-card-meta">
                <span><Users size={15} />8 participants</span>
                <span><Gift size={15} />₹1,800 budget</span>
              </div>
              <div className="event-progress"><div style={{ width: '75%' }} /></div>
              <div className="event-card-actions">
                <Link className="btn secondary" to="/participant">View exchange</Link>
                <Link className="btn primary" to="/organizer">Manage</Link>
              </div>
            </div>
          </Panel>
        </div>
        <aside>
          <Panel title="Quick actions" subtitle="Jump back in">
            <div className="quick-actions">
              <Link to="/create">
                <span><Plus /></span>
                <div><b>Create exchange</b><small>Start with a date and budget</small></div>
              </Link>
              <Link to="/join">
                <span><Users /></span>
                <div><b>Join an exchange</b><small>Use an invitation link</small></div>
              </Link>
              <Link to="/wishlist">
                <span><Gift /></span>
                <div><b>Edit wishlist</b><small>Share thoughtful ideas</small></div>
              </Link>
            </div>
          </Panel>
        </aside>
      </div>
    </>
  );
}
