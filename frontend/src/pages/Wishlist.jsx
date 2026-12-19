import { useState } from 'react';
import {
  Heart,
  Plus,
  Trash2,
  Link as LinkIcon,
  LoaderCircle,
  Star,
  Ban,
  Sparkles,
  ShieldCheck
} from 'lucide-react';
import { PageIntro, Panel } from '../components/Panel.jsx';
import { api } from '../services/api.js';

const TIERS = [
  { id: 'must-have', label: 'Must-have', hint: 'Gifts you genuinely want', Icon: Star },
  { id: 'would-love', label: 'Would-love', hint: 'Things you would appreciate', Icon: Heart },
  { id: 'please-avoid', label: 'Please-avoid', hint: 'Dislikes or items you already own', Icon: Ban }
];

const CATEGORIES = ['Lifestyle', 'Books', 'Home', 'Food & Drink', 'Electronics', 'Stationery', 'Fashion', 'Experiences'];

export function Wishlist({ eventId = '' }) {
  const [items, setItems] = useState([
    { title: 'Insulated travel mug', url: '', price: '799', category: 'Lifestyle', tier: 'must-have' },
    { title: 'Paperback mystery novel', url: '', price: '499', category: 'Books', tier: 'would-love' },
    { title: 'Strong floral perfumes', url: '', price: '', category: 'Lifestyle', tier: 'please-avoid' }
  ]);
  const [draft, setDraft] = useState({
    title: '',
    url: '',
    price: '',
    category: 'Lifestyle',
    tier: 'would-love'
  });
  const [interests, setInterests] = useState('Books, travel, cozy evenings');
  const [dislikes, setDislikes] = useState('Already own a Bluetooth speaker');
  const [surpriseMe, setSurpriseMe] = useState(true);
  const [preferredCategories, setPreferredCategories] = useState(['Books', 'Lifestyle', 'Home']);
  const [budgetPreference, setBudgetPreference] = useState('1800');
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState('');

  function addItem(e) {
    e?.preventDefault();
    if (!draft.title.trim()) return;
    setItems([...items, { ...draft, title: draft.title.trim() }]);
    setDraft({ ...draft, title: '', url: '', price: '' });
    setSaved(false);
  }

  function toggleCategory(cat) {
    setPreferredCategories(prev =>
      prev.includes(cat) ? prev.filter(c => c !== cat) : [...prev, cat]
    );
    setSaved(false);
  }

  async function save() {
    setSaving(true);
    setSaved(false);
    setError('');
    try {
      if (import.meta.env.VITE_API_BASE_URL && eventId) {
        await api(`/events/${eventId}/wishlist`, {
          method: 'POST',
          body: JSON.stringify({
            eventId,
            items,
            interests,
            dislikes,
            surpriseMe,
            preferredCategories,
            ...(budgetPreference ? { budgetPreference: Number(budgetPreference) } : {})
          })
        });
      }
      setSaved(true);
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <>
      <PageIntro
        eyebrow="SMART WISHLIST"
        title="Share what makes you smile."
        description="Organise your wishes privately. Only your assigned Secret Santa receives your authorised gift preferences."
      />
      <div className="wishlist-layout">
        <div>
          <Panel title="Add a preference" subtitle="Pick Must-have, Would-love, or Please-avoid">
            <form className="smart-wishlist-form" onSubmit={addItem}>
              <input
                value={draft.title}
                onChange={e => setDraft({ ...draft, title: e.target.value })}
                placeholder="Gift idea or item to avoid"
              />
              <select
                value={draft.tier}
                onChange={e => setDraft({ ...draft, tier: e.target.value })}
                aria-label="Preference type"
              >
                {TIERS.map(t => (
                  <option key={t.id} value={t.id}>{t.label}</option>
                ))}
              </select>
              <select
                value={draft.category}
                onChange={e => setDraft({ ...draft, category: e.target.value })}
                aria-label="Category"
              >
                {CATEGORIES.map(c => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
              <input
                value={draft.price}
                onChange={e => setDraft({ ...draft, price: e.target.value })}
                placeholder="Est. ₹"
                type="number"
                min="0"
              />
              <input
                className="span-all"
                value={draft.url}
                onChange={e => setDraft({ ...draft, url: e.target.value })}
                placeholder="Optional product link (https://...)"
              />
              <button className="btn secondary" type="submit">
                <Plus size={16} /> Add
              </button>
            </form>
          </Panel>

          {TIERS.map(({ id, label, hint, Icon }) => {
            const tierItems = items
              .map((item, idx) => ({ item, idx }))
              .filter(({ item }) => (item.tier || 'would-love') === id);
            return (
              <Panel key={id} title={`${label} (${tierItems.length})`} subtitle={hint}>
                {tierItems.length === 0 ? (
                  <p className="muted">Nothing added under {label} yet.</p>
                ) : (
                  <div className="wishlist-list">
                    {tierItems.map(({ item, idx }) => (
                      <div className="wishlist-item" key={idx}>
                        <span className={`heart ${id === 'please-avoid' ? 'is-avoid-icon' : ''}`}>
                          <Icon size={17} />
                        </span>
                        <div>
                          <b>{item.title}</b>
                          <small>
                            {item.category || 'General'}
                            {item.price ? ` · Est. ₹${item.price}` : ''}
                            {item.url ? (
                              <> · <LinkIcon size={11} /> Link attached</>
                            ) : null}
                          </small>
                        </div>
                        <button
                          type="button"
                          aria-label={`Remove ${item.title}`}
                          onClick={() => {
                            setItems(items.filter((_, j) => j !== idx));
                            setSaved(false);
                          }}
                        >
                          <Trash2 size={15} />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </Panel>
            );
          })}
        </div>

        <aside>
          <Panel title="Preferences & privacy" subtitle="Visible only to your assigned Santa">
            <label className="surprise-toggle">
              <input
                type="checkbox"
                checked={surpriseMe}
                onChange={e => { setSurpriseMe(e.target.checked); setSaved(false); }}
              />
              <div>
                <b><Sparkles size={13} /> Surprise me</b>
                <small>Happy to receive something unexpected within budget.</small>
              </div>
            </label>

            <label>
              Interests &amp; hobbies
              <textarea
                rows="3"
                value={interests}
                onChange={e => { setInterests(e.target.value); setSaved(false); }}
              />
            </label>

            <label>
              Already own / extra notes
              <textarea
                rows="2"
                value={dislikes}
                onChange={e => { setDislikes(e.target.value); setSaved(false); }}
              />
            </label>

            <label>
              Optional budget comfort (₹)
              <input
                type="number"
                min="0"
                value={budgetPreference}
                onChange={e => { setBudgetPreference(e.target.value); setSaved(false); }}
              />
            </label>

            <div className="category-chips-block">
              <small className="chips-label">Preferred categories</small>
              <div className="category-chips">
                {CATEGORIES.map(cat => (
                  <button
                    key={cat}
                    type="button"
                    className={`cat-chip ${preferredCategories.includes(cat) ? 'is-selected' : ''}`}
                    onClick={() => toggleCategory(cat)}
                  >
                    {cat}
                  </button>
                ))}
              </div>
            </div>

            <div className="notice">
              <ShieldCheck size={14} style={{ verticalAlign: '-2px', marginRight: 6 }} />
              Stored privately in DynamoDB. Unrelated account info is never shared with your Santa.
            </div>

            {error && <div className="error-banner">{error}</div>}
            <button className="btn primary full" type="button" onClick={save} disabled={saving}>
              {saving ? (
                <><LoaderCircle className="spin" size={16} /> Saving...</>
              ) : saved ? (
                'Wishlist saved privately ✓'
              ) : (
                'Save wishlist'
              )}
            </button>
          </Panel>
        </aside>
      </div>
    </>
  );
}
