import { Link } from 'react-router-dom';
import { useEffect, useState } from 'react';
import {
  Bell,
  CheckCheck,
  Gift,
  Mail,
  MessageCircle,
  RefreshCw,
  Shuffle,
  CalendarClock,
  UserPlus,
  Heart
} from 'lucide-react';
import { PageIntro, Panel } from '../components/Panel.jsx';
import { api } from '../services/api.js';

const ICON_MAP = {
  invite: Mail,
  join: UserPlus,
  wishlist: Heart,
  draw: Shuffle,
  reveal: Gift,
  recovery: RefreshCw,
  message: MessageCircle,
  reminder: CalendarClock
};

export function Notifications({ eventId = '', items = [], onMarkAllRead }) {
  const [liveItems, setLiveItems] = useState([]);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!eventId) return;
    let cancelled = false;
    api(`/events/${eventId}/notifications`)
      .then(data => !cancelled && setLiveItems(data.notifications || []))
      .catch(err => !cancelled && setError(err.message));
    return () => { cancelled = true; };
  }, [eventId]);

  const merged = [...items, ...liveItems.filter(live =>
    !items.some(local => local.id === live.id)
  )];
  const unread = merged.filter(n => !n.read).length;

  return (
    <>
      <PageIntro
        eyebrow="NOTIFICATION CENTRE"
        title="Stay in the loop."
        description="Updates on invites, wishlists, draws, Santa's SOS recoveries, anonymous questions, and gift deadlines."
      />

      <div className="notifications-layout">
        <Panel
          title={`All updates (${merged.length})`}
          subtitle={unread > 0 ? `${unread} unread update${unread === 1 ? '' : 's'}` : 'You are all caught up'}
        >
          <div className="notif-toolbar">
            <button
              type="button"
              className="btn secondary"
              onClick={onMarkAllRead}
              disabled={unread === 0}
            >
              <CheckCheck size={15} /> Mark all read
            </button>
          </div>

          {error && <div className="error-banner">{error}</div>}
          {merged.length === 0 ? (
            <div className="empty-state">
              <Bell size={28} />
              <b>No notifications yet</b>
              <p>Updates from draws, recoveries, and anonymous messages will appear here.</p>
            </div>
          ) : (
            <div className="notif-list">
              {merged.map(n => {
                const Icon = ICON_MAP[n.type] || Bell;
                return (
                  <div key={n.id} className={`notif-item ${n.read ? '' : 'is-unread'}`}>
                    <span className={`notif-icon is-${n.type || 'invite'}`}>
                      <Icon size={16} />
                    </span>
                    <div className="notif-copy">
                      <div className="notif-title-row">
                        <b>{n.title}</b>
                        {!n.read && <span className="notif-pill">New</span>}
                      </div>
                      <small>{n.body}</small>
                      <span className="notif-time">{n.time}</span>
                    </div>
                    {n.to && (
                      <Link className="btn secondary notif-action" to={n.to}>
                        Open
                      </Link>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </Panel>

        <aside>
          <Panel title="Email delivery" subtitle="Amazon SES integration">
            <div className="notice" style={{ marginTop: 0 }}>
              <Mail size={14} style={{ verticalAlign: '-2px', marginRight: 6 }} />
              <b>Backend optional hook</b>
              <p style={{ margin: '6px 0 0' }}>
                In-app notifications capture actions during this session. Email alerts for invitations, draws, SOS recoveries, and anonymous messages plug into <b>Amazon SES</b> once configured by your backend teammate.
              </p>
            </div>
          </Panel>
        </aside>
      </div>
    </>
  );
}
