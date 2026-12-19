import { CheckCircle2, ShieldCheck, AlertTriangle, RefreshCw } from 'lucide-react';

export function MatchingTransparency({
  status = 'VALID',
  drawVersion = 1,
  preservedCount = null,
  totalParticipants = 8,
  exclusionsCount = 2,
  compact = false
}) {
  const statusMap = {
    VALID: { label: 'Valid matching', tone: 'good', Icon: CheckCircle2 },
    RECOVERED: { label: 'Recovery successful', tone: 'good', Icon: RefreshCw },
    CONSTRAINTS: { label: 'Constraints satisfied', tone: 'good', Icon: ShieldCheck },
    ACTION: { label: 'Action required', tone: 'warn', Icon: AlertTriangle }
  };
  const badge = statusMap[status] || statusMap.VALID;
  const BadgeIcon = badge.Icon;

  const checks = [
    { label: '1 giver & 1 receiver per friend', ok: status !== 'ACTION', detail: `${totalParticipants} active` },
    { label: 'Self-assignment prevented', ok: status !== 'ACTION', detail: 'Enforced' },
    { label: 'Off-limits exclusions respected', ok: status !== 'ACTION', detail: `${exclusionsCount} rules` },
    {
      label: 'Assignments preserved on recovery',
      ok: true,
      detail: preservedCount !== null ? `${preservedCount} kept` : 'Ready'
    }
  ];

  return (
    <div className={`transparency-card ${compact ? 'is-compact' : ''}`}>
      <div className="transparency-head">
        <div>
          <span className="transparency-kicker">
            <ShieldCheck size={13} /> Fairness verification
          </span>
          <h3>Matching transparency</h3>
        </div>
        <span className={`transparency-badge is-${badge.tone}`}>
          <BadgeIcon size={13} />
          {badge.label}
        </span>
      </div>
      <div className="transparency-grid">
        {checks.map(c => (
          <div className="transparency-row" key={c.label}>
            <span className={`transparency-dot ${c.ok ? 'is-ok' : 'is-warn'}`}>
              {c.ok ? '✓' : '!'}
            </span>
            <span className="transparency-label">{c.label}</span>
            <small>{c.detail}</small>
          </div>
        ))}
      </div>
      <p className="transparency-note">
        Draw v{drawVersion} · Complete assignment mappings are never exposed to the organiser or other participants.
      </p>
    </div>
  );
}
