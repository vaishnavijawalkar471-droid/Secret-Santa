import { useState } from 'react';
import { Plus, Trash2, ShieldCheck, ArrowLeftRight } from 'lucide-react';
import { PageIntro, Panel } from '../components/Panel.jsx';
import { api } from '../services/api.js';

export function Restrictions({ eventId = '' }) {
  const [pairs, setPairs] = useState([
    { giver: 'Alex Morgan', recipient: 'Priya Shah', giverId: '', recipientId: '' },
    { giver: 'Jamie Roy', recipient: 'Sam Kapoor', giverId: '', recipientId: '' }
  ]);
  const [draft, setDraft] = useState({ giver: '', recipient: '', giverId: '', recipientId: '', bothWays: true });
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState('');

  function addPair(e) {
    e.preventDefault();
    setError('');
    const giver = draft.giver.trim();
    const recipient = draft.recipient.trim();
    if (!giver || !recipient) return setError('Enter both giver and recipient.');
    if (giver.toLowerCase() === recipient.toLowerCase()) {
      return setError('A participant cannot be paired with themselves.');
    }
    const next = [...pairs, { giver, recipient, giverId: draft.giverId.trim(), recipientId: draft.recipientId.trim() }];
    if (draft.bothWays) {
      next.push({ giver: recipient, recipient: giver, giverId: draft.recipientId.trim(), recipientId: draft.giverId.trim() });
    }
    setPairs(next);
    setDraft({ giver: '', recipient: '', giverId: '', recipientId: '', bothWays: true });
    setSaved(false);
  }

  async function save() {
    setSaved(false);
    setError('');
    try {
      if (import.meta.env.VITE_API_BASE_URL && eventId) {
        const exclusions = pairs
          .filter(p => p.giverId && p.recipientId)
          .map(p => ({ giverId: p.giverId, recipientId: p.recipientId }));
        await api(`/events/${eventId}/restrictions`, {
          method: 'POST',
          body: JSON.stringify({ eventId, exclusions })
        });
      }
      setSaved(true);
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <>
      <PageIntro
        eyebrow="FAIR FOR EVERYONE"
        title="Set off-limits pairings."
        description="Prevent couples, siblings, or last year's pairs from drawing each other while keeping the draw valid."
      />
      <div className="restrictions-layout">
        <div>
          <Panel title="Add exclusion rule" subtitle="Directed rule — toggle both directions for mutual blocks">
            <form className="form-grid" onSubmit={addPair}>
              <label>
                Giver name
                <input
                  value={draft.giver}
                  onChange={e => setDraft({ ...draft, giver: e.target.value })}
                  placeholder="e.g. Alex Morgan"
                />
              </label>
              <label>
                Cannot draw
                <input
                  value={draft.recipient}
                  onChange={e => setDraft({ ...draft, recipient: e.target.value })}
                  placeholder="e.g. Priya Shah"
                />
              </label>
              <label>
                <span className="label-row"><span>Giver Cognito ID</span><span className="optional">For live API</span></span>
                <input
                  value={draft.giverId}
                  onChange={e => setDraft({ ...draft, giverId: e.target.value })}
                  placeholder="cognito-sub-a"
                />
              </label>
              <label>
                <span className="label-row"><span>Recipient Cognito ID</span><span className="optional">For live API</span></span>
                <input
                  value={draft.recipientId}
                  onChange={e => setDraft({ ...draft, recipientId: e.target.value })}
                  placeholder="cognito-sub-b"
                />
              </label>
              <label className="span-2 checkbox-inline">
                <input
                  type="checkbox"
                  checked={draft.bothWays}
                  onChange={e => setDraft({ ...draft, bothWays: e.target.checked })}
                />
                <span>Block both directions (neither can draw the other)</span>
              </label>
              {error && <div className="error-banner span-2">{error}</div>}
              <div className="span-2">
                <button className="btn secondary" type="submit">
                  <Plus size={15} /> Add rule
                </button>
              </div>
            </form>
          </Panel>

          <Panel title={`Restricted pairings (${pairs.length})`} subtitle="Enforced strictly during draw & Santa's SOS recovery">
            {pairs.length === 0 ? (
              <p className="muted">No exclusions added yet. Everyone can draw anyone else.</p>
            ) : (
              pairs.map((p, i) => (
                <div className="wishlist-item" key={`${p.giver}-${p.recipient}-${i}`}>
                  <span className="lock"><ArrowLeftRight size={15} /></span>
                  <div className="restriction-row-copy">
                    <b>{p.giver}</b>
                    <small>cannot draw</small>
                    <b>{p.recipient}</b>
                  </div>
                  <button
                    type="button"
                    aria-label={`Remove ${p.giver} to ${p.recipient}`}
                    onClick={() => { setPairs(pairs.filter((_, j) => j !== i)); setSaved(false); }}
                  >
                    <Trash2 size={15} />
                  </button>
                </div>
              ))
            )}
          </Panel>
        </div>

        <aside>
          <Panel title="Draw safety" subtitle="Before you start">
            <div className="notice" style={{ marginTop: 0 }}>
              <ShieldCheck size={14} style={{ verticalAlign: '-2px', marginRight: 6 }} />
              <b>Feasibility guaranteed</b>
              <p style={{ margin: '6px 0 0' }}>
                The Lambda matcher validates every rule and avoids past-year directed pairs whenever a valid draw exists. Impossible rules are rejected before anything is saved.
              </p>
            </div>
            <button className="btn primary full" type="button" onClick={save}>
              {saved ? 'Exclusions saved ✓' : 'Save exclusions'}
            </button>
          </Panel>
        </aside>
      </div>
    </>
  );
}
