import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Users,
  Gift,
  CheckCircle2,
  AlertCircle,
  Copy,
  Check,
  Shuffle,
  LoaderCircle,
  RefreshCw,
  ShieldCheck
} from 'lucide-react';
import { PageIntro, Panel } from '../components/Panel.jsx';
import { api } from '../services/api.js';

const DEMO_MEMBERS = [
  { id: 'am', initials: 'AM', name: 'Alex Morgan', city: 'Mumbai', status: 'Ready' },
  { id: 'ps', initials: 'PS', name: 'Priya Shah', city: 'Bengaluru', status: 'Ready' },
  { id: 'jr', initials: 'JR', name: 'Jamie Roy', city: 'London', status: 'Wishlist needed', warn: true },
  { id: 'sk', initials: 'SK', name: 'Sam Kapoor', city: 'Delhi', status: 'Ready' }
];

export function Organizer({ eventName, eventId = '' }) {
  const [result, setResult] = useState('');
  const [loading, setLoading] = useState(false);
  const [copied, setCopied] = useState(false);
  const [dropoutId, setDropoutId] = useState('');
  const [repairLoading, setRepairLoading] = useState(false);
  const [repairSummary, setRepairSummary] = useState('');

  async function startDraw() {
    setLoading(true);
    setResult('');
    try {
      if (import.meta.env.VITE_API_BASE_URL && eventId) {
        const res = await api(`/events/${eventId}/draw`, {
          method: 'POST',
          body: JSON.stringify({ eventId })
        });
        setResult(
          `Draw v${res.drawVersion || 1} generated for ${res.participantCount} friends. Assignments remain hidden — each participant reveals only their own match.`
        );
      } else {
        setResult(
          'Draw generated (demo). Participants can now reveal only their own assignment — organizer never sees who drew whom.'
        );
      }
    } catch (err) {
      setResult(err.message);
    } finally {
      setLoading(false);
    }
  }

  async function handleDropout(e) {
    e.preventDefault();
    if (!dropoutId.trim()) return;
    setRepairLoading(true);
    setRepairSummary('');
    try {
      if (import.meta.env.VITE_API_BASE_URL && eventId) {
        const res = await api(`/events/${eventId}/dropout`, {
          method: 'POST',
          body: JSON.stringify({ eventId, dropoutId: dropoutId.trim() })
        });
        setRepairSummary(
          `Draw repaired (v${res.drawVersion}). ${res.preservedCount} assignment(s) stayed unchanged, ${res.changedCount} affected participant(s) were silently rematched, and ${res.remainingCount} remain. Zero assignments were exposed.`
        );
      } else {
        setRepairSummary(
          'Draw repaired privately (demo). Unaffected assignments stayed locked, affected matches were silently reassigned, and zero pairs were revealed.'
        );
      }
      setDropoutId('');
    } catch (err) {
      setRepairSummary(err.message);
    } finally {
      setRepairLoading(false);
    }
  }

  const invite = eventId ? `${window.location.origin}/join/${eventId}` : '';
  function copyInvite() {
    navigator.clipboard?.writeText(invite);
    setCopied(true);
    setTimeout(() => setCopied(false), 2200);
  }

  return (
    <>
      <PageIntro
        eyebrow="ORGANIZER SPACE"
        title="Your exchange, at a glance."
        description={`Keep ${eventName} moving smoothly. Draw generation and late dropout repair run in Lambda + DynamoDB and never expose assignment pairs.`}
      />
      <div className="stats">
        <div><Users /><strong>8</strong><small>Participants</small></div>
        <div><Gift /><strong>₹1,800</strong><small>Gift budget</small></div>
        <div><CheckCircle2 /><strong>6 / 8</strong><small>Wishlists ready</small></div>
        <div><AlertCircle /><strong>1</strong><small>Needs attention</small></div>
      </div>
      <div className="organizer-layout">
        <div>
          <Panel title="Event checklist" subtitle="A quick view of what remains">
            <div className="check-row">
              <span className="check done">✓</span>
              <div><b>Event created</b><small>Budget and date are set</small></div>
              <span className="status">Done</span>
            </div>
            <div className="check-row">
              <span className="check done">✓</span>
              <div><b>Invitations ready</b><small>Share the unique exchange link</small></div>
              <span className="status">Done</span>
            </div>
            <div className="check-row">
              <span className="check pending">!</span>
              <div><b>Collect wishlists</b><small>2 participants still need to finish</small></div>
              <span className="status warn">Pending</span>
            </div>
            <div className="check-row">
              <span className="check pending">↗</span>
              <div><b>Generate the draw</b><small>Off-limits pairs &amp; history are checked atomically</small></div>
              <span className="status">Next</span>
            </div>
            <div className="organizer-actions">
              <Link className="btn secondary" to="/restrictions">Manage exclusions</Link>
              <button className="btn primary" type="button" onClick={startDraw} disabled={loading}>
                {loading ? (
                  <><LoaderCircle className="spin" size={16} />Generating...</>
                ) : (
                  <><Shuffle size={16} />Start draw</>
                )}
              </button>
            </div>
            {result && <div className="form-note">{result}</div>}
          </Panel>

          <Panel
            title="Handle a late dropout"
            subtitle="Repair the draw atomically without revealing any assignments"
          >
            <form className="inline-form" onSubmit={handleDropout}>
              <input
                value={dropoutId}
                onChange={e => setDropoutId(e.target.value)}
                placeholder="Participant Cognito ID or name dropping out"
                aria-label="Participant dropping out"
              />
              <button className="btn secondary" type="submit" disabled={repairLoading || !dropoutId.trim()}>
                {repairLoading ? (
                  <><LoaderCircle className="spin" size={15} />Repairing...</>
                ) : (
                  <><RefreshCw size={15} />Repair draw</>
                )}
              </button>
            </form>
            <div className="notice" style={{ marginTop: 0 }}>
              <ShieldCheck size={14} style={{ verticalAlign: '-2px', marginRight: 6 }} />
              <b>Zero-leak guarantee:</b> The backend keeps unaffected matches pinned, releases only
              as many pins as needed to stay valid, commits the repair in one DynamoDB transaction,
              and returns only counts — never who drew whom.
            </div>
            {repairSummary && <div className="form-note">{repairSummary}</div>}
          </Panel>
        </div>

        <aside>
          <Panel title="Invitation link" subtitle="Share with friends in any city">
            {invite ? (
              <div className="copy-box compact">
                <input readOnly value={invite} />
                <button
                  type="button"
                  aria-label={copied ? 'Copied' : 'Copy link'}
                  onClick={copyInvite}
                >
                  {copied ? <Check size={16} /> : <Copy size={16} />}
                </button>
              </div>
            ) : (
              <p className="muted">Create an exchange to generate an invitation link.</p>
            )}
          </Panel>
          <Panel title="Participants" subtitle="Readiness & cities">
            {DEMO_MEMBERS.map(m => (
              <div className="person-row" key={m.id}>
                <span className="avatar">{m.initials}</span>
                <div>
                  <b>{m.name}</b>
                  <small style={{ display: 'block', fontSize: 11, opacity: 0.7 }}>{m.city}</small>
                </div>
                <span className={`status ${m.warn ? 'warn' : ''}`}>{m.status}</span>
              </div>
            ))}
          </Panel>
        </aside>
      </div>
    </>
  );
}
