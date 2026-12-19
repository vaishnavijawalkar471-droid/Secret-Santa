import { useState } from 'react';
import {
  CheckCircle2,
  Compass,
  Eye,
  Gift,
  Heart,
  Package,
  ShieldCheck
} from 'lucide-react';
import { PageIntro, Panel } from '../components/Panel.jsx';
import { api } from '../services/api.js';

const STAGES = [
  { id: 'NOT_STARTED', label: "View recipient's wishlist", hint: 'Read Must-haves, Would-loves, and Please-avoids.', Icon: Eye },
  { id: 'SHOPPING', label: 'Explore gift ideas', hint: 'Browse Gift Compass or ask anonymously.', Icon: Compass },
  { id: 'PACKED', label: 'Choose a gift', hint: 'Pick the perfect surprise within budget.', Icon: Heart },
  { id: 'SHIPPED', label: 'Mark gift as purchased', hint: 'Bought or ordered to their city.', Icon: Package },
  { id: 'DELIVERED', label: 'Mark gift as wrapped', hint: 'Ribbon tied, note tucked in, ready!', Icon: Gift }
];

export function GiftTracking({ eventId = '' }) {
  const [stageIndex, setStageIndex] = useState(1);
  const [saving, setSaving] = useState(false);
  const [savedLabel, setSavedLabel] = useState('');
  const [error, setError] = useState('');

  async function selectStage(index) {
    setError('');
    setSavedLabel('');
    setStageIndex(index);
    const chosen = STAGES[index];
    setSaving(true);
    try {
      if (import.meta.env.VITE_API_BASE_URL && eventId) {
        await api(`/events/${eventId}/gift-status`, {
          method: 'POST',
          body: JSON.stringify({ eventId, status: chosen.id })
        });
      }
      setSavedLabel(`Saved: ${chosen.label}`);
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  const pct = ((stageIndex + 1) / STAGES.length) * 100;

  return (
    <>
      <PageIntro
        eyebrow="SANTA'S PROGRESS TRACKER"
        title="Keep the surprise on track."
        description="Track your private gifting checklist. Your recipient never sees your progress or identity."
      />
      <Panel
        title="Your private gifting checklist"
        subtitle={`${stageIndex + 1} of ${STAGES.length} stages completed`}
      >
        <div className="progress-track" style={{ marginTop: 6 }}>
          <div style={{ width: `${pct}%` }} />
        </div>

        <div className="tracker-steps">
          {STAGES.map((stage, idx) => {
            const Icon = stage.Icon;
            const done = idx <= stageIndex;
            const current = idx === stageIndex;
            return (
              <button
                key={stage.id}
                type="button"
                className={`tracker-step ${done ? 'is-done' : ''} ${current ? 'is-current' : ''}`}
                onClick={() => selectStage(idx)}
                disabled={saving}
              >
                <span className="tracker-icon">
                  {done ? <CheckCircle2 size={18} /> : <Icon size={18} />}
                </span>
                <div className="tracker-copy">
                  <b>{idx + 1}. {stage.label}</b>
                  <small>{stage.hint}</small>
                </div>
                <span className={`status ${done ? '' : 'warn'}`}>
                  {current ? 'Current' : done ? 'Done' : 'Upcoming'}
                </span>
              </button>
            );
          })}
        </div>

        {error && <div className="error-banner">{error}</div>}
        {savedLabel && <div className="form-note">{savedLabel}</div>}

        <div className="notice">
          <ShieldCheck size={14} style={{ verticalAlign: '-2px', marginRight: 6 }} />
          Only non-sensitive status codes sync to the backend (`NOT_STARTED` → `DELIVERED`). Your identity stays completely hidden from your recipient.
        </div>
      </Panel>
    </>
  );
}
