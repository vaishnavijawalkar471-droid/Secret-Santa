import { useState } from 'react';
import { Heart, Plus, Trash2, Link as LinkIcon, LoaderCircle } from 'lucide-react';
import { PageIntro, Panel } from '../components/Panel.jsx';
import { api } from '../services/api.js';

export function Wishlist({ eventId = '' }) {
  const [items, setItems] = useState([
    { title: 'Insulated travel mug', url: '', price: '', category: 'Lifestyle' }
  ]);
  const [draft, setDraft] = useState({ title: '', url: '', price: '' });
  const [interests, setInterests] = useState('Books, travel, cozy evenings');
  const [dislikes, setDislikes] = useState('Strong perfumes');
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState('');

  function addItem() {
    if (!draft.title.trim()) return;
    setItems([...items, { ...draft, title: draft.title.trim() }]);
    setDraft({ title: '', url: '', price: '' });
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
          body: JSON.stringify({ eventId, items, interests, dislikes })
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
        eyebrow="MAKE IT PERSONAL"
        title="Build your wishlist."
        description="Shared privately in DynamoDB and revealed only to the friend who draws your name."
      />
      <div className="wishlist-layout">
        <div>
          <Panel title="Wishlist items" subtitle="Add ideas, optional links and price estimates">
            <div className="wishlist-form">
              <input
                value={draft.title}
                onChange={e => setDraft({ ...draft, title: e.target.value })}
                placeholder="Gift idea"
              />
              <input
                value={draft.url}
                onChange={e => setDraft({ ...draft, url: e.target.value })}
                placeholder="Product link (optional)"
              />
              <input
                value={draft.price}
                onChange={e => setDraft({ ...draft, price: e.target.value })}
                placeholder="Estimated price"
                type="number"
              />
              <button className="btn secondary" type="button" onClick={addItem}>
                <Plus size={16} />Add
              </button>
            </div>
            <div className="wishlist-list">
              {items.map((item, i) => (
                <div className="wishlist-item" key={i}>
                  <span className="heart"><Heart size={18} /></span>
                  <div>
                    <b>{item.title}</b>
                    {item.url && <small><LinkIcon size={12} />{item.url}</small>}
                    {item.price && <small>Est. ₹{item.price}</small>}
                  </div>
                  <button
                    aria-label={`Remove ${item.title}`}
                    onClick={() => {
                      setItems(items.filter((_, j) => j !== i));
                      setSaved(false);
                    }}
                  >
                    <Trash2 size={15} />
                  </button>
                </div>
              ))}
            </div>
          </Panel>
        </div>
        <aside>
          <Panel title="Gift preferences" subtitle="Visible only to your Secret Santa">
            <label>
              Interests
              <textarea
                rows="4"
                value={interests}
                onChange={e => { setInterests(e.target.value); setSaved(false); }}
              />
            </label>
            <label>
              Dislikes
              <textarea
                rows="3"
                value={dislikes}
                onChange={e => { setDislikes(e.target.value); setSaved(false); }}
              />
            </label>
            {error && <div className="error-banner">{error}</div>}
            <button className="btn primary full" type="button" onClick={save} disabled={saving}>
              {saving ? (
                <><LoaderCircle className="spin" size={16} />Saving...</>
              ) : saved ? (
                'Wishlist saved privately'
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
