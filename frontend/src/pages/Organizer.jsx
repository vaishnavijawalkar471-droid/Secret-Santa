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
  ShieldCheck,
  AlertTriangle,
  Eye,
  X
} from 'lucide-react';
import { PageIntro, Panel } from '../components/Panel.jsx';
import { MatchingTransparency } from '../components/MatchingTransparency.jsx';
import { api } from '../services/api.js';

const DEMO_MEMBERS = [
  { id: 'am', initials: 'AM', name: 'Alex Morgan', city: 'Mumbai', status: 'Ready' },
  { id: 'ps', initials: 'PS', name: 'Priya Shah', city: 'Bengaluru', status: 'Ready' },
  { id: 'jr', initials: 'JR', name: 'Jamie Roy', city: 'London', status: 'Wishlist needed', warn: true },
  { id: 'sk', initials: 'SK', name: 'Sam Kapoor', city: 'Delhi', status: 'Ready' }
];

export function Organizer({ eventName, eventId = '', onNotify }) {
  const [drawResult, setDrawResult] = useState('');
  const [drawVersion, setDrawVersion] = useState(1);
  const [drawStatus, setDrawStatus] = useState('VALID');
  const [lastPreserved, setLastPreserved] = useState(null);
  const [remainingCount, setRemainingCount] = useState(8);
  const [loading, setLoading] = useState(false);
  const [copied, setCopied] = useState(false);

  // Santa's SOS state
  const [dropoutId, setDropoutId] = useState('');
  const [previewLoading, setPreviewLoading] = useState(false);
  const [confirmLoading, setConfirmLoading] = useState(false);
  const [sosPreview, setSosPreview] = useState(null);
  const [sosConfirmed, setSosConfirmed] = useState(null);
  const [sosError, setSosError] = useState('');

  async function startDraw() {
    setLoading(true);
    setDrawResult('');
    try {
      if (import.meta.env.VITE_API_BASE_URL && eventId) {
        const res = await api(`/events/${eventId}/draw`, {
          method: 'POST',
          body: JSON.stringify({ eventId })
        });
        setDrawVersion(res.drawVersion || 1);
        setRemainingCount(res.participantCount || remainingCount);
        setDrawStatus('VALID');
        setDrawResult(
          `Draw v${res.drawVersion || 1} generated for ${res.participantCount} friends. Assignments remain hidden — each participant reveals only their own match.`
        );
      } else {
        setDrawVersion(1);
        setDrawStatus('VALID');
        setDrawResult(
          'Draw generated (demo). Participants can now reveal only their own assignment — organiser never sees who drew whom.'
        );
      }
      onNotify?.({
        type: 'draw',
        title: 'Secret draw complete',
        body: 'Everyone can now open their private assignment reveal.'
      });
    } catch (err) {
      setDrawStatus('ACTION');
      setDrawResult(err.message);
    } finally {
      setLoading(false);
    }
  }

  async function previewRecovery(e) {
    e.preventDefault();
    if (!dropoutId.trim()) return;
    setPreviewLoading(true);
    setSosError('');
    setSosPreview(null);
    setSosConfirmed(null);
    try {
      if (import.meta.env.VITE_API_BASE_URL && eventId) {
        const res = await api(`/events/${eventId}/dropout`, {
          method: 'POST',
          body: JSON.stringify({
            eventId,
            dropoutId: dropoutId.trim(),
            dryRun: true,
            expectedDrawVersion: drawVersion
          })
        });
        setSosPreview({ ...res, targetLabel: dropoutId.trim() });
      } else {
        // Privacy-safe local preview when live API is not configured
        const preserved = Math.max(0, remainingCount - 2);
        setSosPreview({
          preview: true,
          feasible: true,
          drawVersion,
          totalPrevious: remainingCount,
          preservedCount: preserved,
          changedCount: Math.min(2, remainingCount - 1),
          remainingCount: Math.max(2, remainingCount - 1),
          usedHistoricalFallback: false,
          repeatedPairCount: 0,
          targetLabel: dropoutId.trim(),
          isDemo: true,
          alreadyRevealedNotice: 'An assignment already revealed cannot be unseen.'
        });
      }
    } catch (err) {
      setSosError(err.message);
    } finally {
      setPreviewLoading(false);
    }
  }

  async function confirmRecovery() {
    if (!sosPreview || !sosPreview.feasible) return;
    setConfirmLoading(true);
    setSosError('');
    try {
      if (import.meta.env.VITE_API_BASE_URL && eventId) {
        const res = await api(`/events/${eventId}/dropout`, {
          method: 'POST',
          body: JSON.stringify({
            eventId,
            dropoutId: sosPreview.targetLabel,
            expectedDrawVersion: sosPreview.drawVersion
          })
        });
        setDrawVersion(res.drawVersion);
        setLastPreserved(res.preservedCount);
        setRemainingCount(res.remainingCount);
        setDrawStatus('RECOVERED');
        setSosConfirmed(res);
      } else {
        const nextVersion = drawVersion + 1;
        setDrawVersion(nextVersion);
        setLastPreserved(sosPreview.preservedCount);
        setRemainingCount(sosPreview.remainingCount);
        setDrawStatus('RECOVERED');
        setSosConfirmed({
          repaired: true,
          drawVersion: nextVersion,
          preservedCount: sosPreview.preservedCount,
          changedCount: sosPreview.changedCount,
          remainingCount: sosPreview.remainingCount,
          totalPrevious: sosPreview.totalPrevious,
          isDemo: true
        });
      }
      setSosPreview(null);
      setDropoutId('');
      onNotify?.({
        type: 'recovery',
        title: "Santa's SOS recovery committed",
        body: 'Affected participants only are flagged for notification. Zero mappings exposed.'
      });
    } catch (err) {
      setSosError(err.message);
    } finally {
      setConfirmLoading(false);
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
        eyebrow="ORGANISER SPACE"
        title="Your exchange, at a glance."
        description={`Keep ${eventName} moving smoothly. Draw generation and Santa's SOS recovery run atomically and never expose assignment pairs.`}
      />

      <div className="stats">
        <div><Users /><strong>{remainingCount}</strong><small>Active friends</small></div>
        <div><Gift /><strong>₹1,800</strong><small>Gift budget</small></div>
        <div><CheckCircle2 /><strong>v{drawVersion}</strong><small>Draw version</small></div>
        <div><AlertCircle /><strong>1</strong><small>Needs wishlist</small></div>
      </div>

      <div className="organizer-layout">
        <div>
          <MatchingTransparency
            status={drawStatus}
            drawVersion={drawVersion}
            preservedCount={lastPreserved}
            totalParticipants={remainingCount}
            exclusionsCount={2}
          />

          <Panel title="Smart Secret Draw" subtitle="Constraint-checked and atomic in DynamoDB">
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
              <span className="status">Ready</span>
            </div>
            <div className="organizer-actions">
              <Link className="btn secondary" to="/restrictions">Manage exclusions</Link>
              <button className="btn primary" type="button" onClick={startDraw} disabled={loading}>
                {loading ? (
                  <><LoaderCircle className="spin" size={16} />Generating...</>
                ) : (
                  <><Shuffle size={16} />Run Secret Draw</>
                )}
              </button>
            </div>
            {drawResult && <div className="form-note">{drawResult}</div>}
          </Panel>

          <Panel
            title="Santa's SOS: Intelligent Dropout Recovery"
            subtitle="Preview recovery safely before committing — even after reveals have started"
          >
            <form className="inline-form" onSubmit={previewRecovery}>
              <input
                value={dropoutId}
                onChange={e => setDropoutId(e.target.value)}
                placeholder="Withdrawn participant Cognito ID or name"
                aria-label="Participant dropping out"
              />
              <button
                className="btn secondary"
                type="submit"
                disabled={previewLoading || !dropoutId.trim()}
              >
                {previewLoading ? (
                  <><LoaderCircle className="spin" size={15} />Checking...</>
                ) : (
                  <><Eye size={15} />Preview recovery</>
                )}
              </button>
            </form>

            {sosError && <div className="error-banner">{sosError}</div>}

            {sosPreview && (
              <div className={`sos-preview-card ${sosPreview.feasible ? 'is-feasible' : 'is-blocked'}`}>
                <div className="sos-preview-head">
                  <div>
                    <span className="sos-kicker">
                      {sosPreview.feasible ? <ShieldCheck size={14} /> : <AlertTriangle size={14} />}
                      Santa's SOS Recovery Preview
                      {sosPreview.isDemo ? ' · Demo preview' : ''}
                    </span>
                    <h3>
                      {sosPreview.feasible
                        ? `${sosPreview.preservedCount} of ${sosPreview.totalPrevious} assignments preserved`
                        : 'No valid rematch available'}
                    </h3>
                  </div>
                  <button
                    type="button"
                    className="icon-close"
                    aria-label="Cancel preview"
                    onClick={() => setSosPreview(null)}
                  >
                    <X size={16} />
                  </button>
                </div>

                {sosPreview.feasible ? (
                  <>
                    <div className="sos-metrics">
                      <div>
                        <strong>{sosPreview.preservedCount}</strong>
                        <small>Preserved</small>
                      </div>
                      <div>
                        <strong>{sosPreview.changedCount}</strong>
                        <small>Affected</small>
                      </div>
                      <div>
                        <strong>{sosPreview.remainingCount}</strong>
                        <small>Remaining</small>
                      </div>
                      <div>
                        <strong>Valid</strong>
                        <small>Rematch status</small>
                      </div>
                    </div>

                    <div className="sos-warning">
                      <AlertTriangle size={15} />
                      <span>
                        <b>Privacy &amp; reveal note:</b> An assignment already revealed cannot be unseen.
                        Confirming updates only affected matches atomically (Draw v{sosPreview.drawVersion} → v{sosPreview.drawVersion + 1}) and exposes <b>zero</b> giver-recipient pairs.
                      </span>
                    </div>

                    <div className="form-actions">
                      <button
                        className="btn primary"
                        type="button"
                        onClick={confirmRecovery}
                        disabled={confirmLoading}
                      >
                        {confirmLoading ? (
                          <><LoaderCircle className="spin" size={15} />Committing...</>
                        ) : (
                          <><RefreshCw size={15} />Confirm recovery</>
                        )}
                      </button>
                      <button
                        className="btn secondary"
                        type="button"
                        onClick={() => setSosPreview(null)}
                      >
                        Cancel
                      </button>
                    </div>
                  </>
                ) : (
                  <p className="muted">
                    {sosPreview.reason || 'Current exclusions leave no valid circular draw without this participant. Previous valid state is retained.'}
                  </p>
                )}
              </div>
            )}

            {sosConfirmed && (
              <div className="success-banner sos-confirmed">
                <span>✓</span>
                <div>
                  <b>Recovery complete — Draw v{sosConfirmed.drawVersion} committed atomically</b>
                  <small>
                    {sosConfirmed.preservedCount} assignment(s) preserved · {sosConfirmed.changedCount} participant(s) silently rematched · {sosConfirmed.remainingCount} active. Zero mappings exposed.
                    {sosConfirmed.isDemo ? ' (Demo mode — connect AWS backend for atomic DynamoDB commit & notifications.)' : ''}
                  </small>
                </div>
              </div>
            )}

            {!sosPreview && !sosConfirmed && (
              <div className="notice" style={{ marginTop: 0 }}>
                <ShieldCheck size={14} style={{ verticalAlign: '-2px', marginRight: 6 }} />
                <b>Zero-leak guarantee:</b> Preview runs with <code>dryRun: true</code> against the real matching engine without changing saved matches. If recovery fails, the previous valid draw stays intact.
              </div>
            )}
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
                  <small className="person-city">{m.city}</small>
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
