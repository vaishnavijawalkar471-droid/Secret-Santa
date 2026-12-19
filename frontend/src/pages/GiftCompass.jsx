import { useState } from 'react';
import {
  Compass,
  ExternalLink,
  LoaderCircle,
  Heart,
  Sparkles,
  Tag,
  Wallet
} from 'lucide-react';
import { PageIntro, Panel } from '../components/Panel.jsx';
import { api } from '../services/api.js';

const DEMO_CATALOG = [
  {
    id: 'g1',
    title: 'Insulated travel mug',
    category: 'Lifestyle',
    price: 799,
    priceRange: '₹650 – ₹950',
    tags: ['mug', 'coffee', 'tea', 'travel', 'commute', 'practical', 'lifestyle'],
    description: 'Double-walled stainless steel tumbler that keeps morning brews hot on long commutes or trips.',
    personalisation: 'Add their initials or pick a matte color matching their daily bag.',
    budgetAlternative: 'Hand-thrown ceramic mug with a cork coaster (~₹349)',
    url: 'https://www.amazon.in/s?k=insulated+travel+mug'
  },
  {
    id: 'g2',
    title: 'Curated mystery paperback',
    category: 'Books',
    price: 499,
    priceRange: '₹350 – ₹599',
    tags: ['book', 'books', 'reading', 'mystery', 'cozy', 'novel', 'fiction', 'winter'],
    description: 'A page-turning winter read ideal for slow Sunday afternoons with a blanket and warm drink.',
    personalisation: 'Tuck in a handwritten bookmark note explaining why you picked it.',
    budgetAlternative: 'Compact pocket classic + handmade brass bookmark (~₹299)',
    url: 'https://www.amazon.in/s?k=mystery+novel+paperback'
  },
  {
    id: 'g3',
    title: 'Warm desk reading lamp',
    category: 'Home',
    price: 1499,
    priceRange: '₹1,100 – ₹1,650',
    tags: ['lamp', 'reading', 'desk', 'home', 'study', 'cozy', 'lighting', 'decor'],
    description: 'Compact adjustable lamp casting a warm amber glow without cluttering a nightstand or desk.',
    personalisation: 'Pair with a soft-amber bulb or a small note for late-night reading.',
    budgetAlternative: 'Clip-on rechargeable book reading light (~₹499)',
    url: 'https://www.amazon.in/s?k=desk+reading+lamp'
  },
  {
    id: 'g5',
    title: 'Hardcover dotted journal',
    category: 'Stationery',
    price: 899,
    priceRange: '₹599 – ₹999',
    tags: ['journal', 'writing', 'stationery', 'sketch', 'planning', 'creative', 'art'],
    description: 'Lay-flat stitched notebook with thick cream paper built for travel notes, sketches, or planning.',
    personalisation: 'Inscribe the first page with a New Year wish or tuck in a fine-tip pen.',
    budgetAlternative: 'Softcover pocket notebook twin-pack + gel pen (~₹399)',
    url: 'https://www.amazon.in/s?k=hardcover+journal'
  },
  {
    id: 'g6',
    title: 'Artisanal coffee & cocoa set',
    category: 'Food & Drink',
    price: 1299,
    priceRange: '₹899 – ₹1,450',
    tags: ['coffee', 'cocoa', 'chocolate', 'snacks', 'sweet', 'cozy', 'home', 'winter'],
    description: 'Small-batch roast sampler paired with dark hot chocolate mix for chilly December mornings.',
    personalisation: 'Include your favourite brewing tip or a spiced cookie recipe card.',
    budgetAlternative: 'Single-origin pour-over drip bag sampler (~₹450)',
    url: 'https://www.amazon.in/s?k=ceramic+coffee+set'
  },
  {
    id: 'g8',
    title: 'Gourmet savoury snack box',
    category: 'Food & Drink',
    price: 999,
    priceRange: '₹699 – ₹1,199',
    tags: ['snacks', 'savoury', 'food', 'spicy', 'roasted', 'practical'],
    description: 'Curated mix of roasted nuts, herb crackers, and artisan dips for movie nights or work breaks.',
    personalisation: 'Wrap in kraft paper with a festive tasting card listing each treat.',
    budgetAlternative: 'Spiced roasted almond & trail mix jar (~₹399)',
    url: 'https://www.amazon.in/s?k=gourmet+snack+box'
  }
];

const CATEGORIES = ['Lifestyle', 'Books', 'Home', 'Food & Drink', 'Stationery', 'Electronics'];

function localRank({ budget, interests, hobbies, favourites, dislikes, existingPossessions, categories }) {
  const cap = Number(budget) || 1800;
  const tokenize = s => String(s || '').toLowerCase().split(/[^a-z0-9]+/).filter(w => w.length > 2);
  const positives = tokenize(`${interests} ${hobbies} ${favourites} ${categories.join(' ')}`);
  const avoids = new Set(tokenize(`${dislikes} ${existingPossessions}`));
  const wantedCats = new Set(categories.map(c => c.toLowerCase()));

  return DEMO_CATALOG
    .filter(item => {
      if (item.price > cap) return false;
      const words = tokenize(`${item.title} ${item.category} ${item.tags.join(' ')}`);
      return !words.some(w => avoids.has(w));
    })
    .map(item => {
      const matched = item.tags.filter(t => positives.includes(t));
      const boost = wantedCats.has(item.category.toLowerCase()) ? 2 : 0;
      const matchScore = matched.length + boost;
      return {
        ...item,
        matchScore,
        reason: matched.length
          ? `Fits their interest in ${matched.slice(0, 3).join(', ')} while avoiding listed dislikes.`
          : `Stays comfortably under ₹${cap.toLocaleString()} and matches preferred categories.`,
        source: 'rule-based'
      };
    })
    .sort((a, b) => b.matchScore - a.matchScore || a.price - b.price)
    .slice(0, 3);
}

export function GiftCompass({ eventName, eventId = '' }) {
  const [form, setForm] = useState({
    budget: '1800',
    interests: 'Books, travel, cozy evenings',
    hobbies: 'Reading, journaling, coffee walks',
    favourites: 'Warm lighting, dark cocoa',
    dislikes: 'Strong perfumes',
    existingPossessions: 'Wireless earbuds',
    categories: ['Books', 'Lifestyle', 'Home']
  });
  const [suggestions, setSuggestions] = useState(() => localRank(form));
  const [sourceMode, setSourceMode] = useState('rule-based');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  function toggleCategory(cat) {
    setForm(prev => ({
      ...prev,
      categories: prev.categories.includes(cat)
        ? prev.categories.filter(c => c !== cat)
        : [...prev.categories, cat]
    }));
  }

  async function findIdeas(e) {
    e?.preventDefault();
    setLoading(true);
    setError('');
    try {
      if (import.meta.env.VITE_API_BASE_URL && eventId) {
        const data = await api(`/events/${eventId}/gift-suggestions`, {
          method: 'POST',
          body: JSON.stringify({
            eventId,
            budget: Number(form.budget),
            interests: form.interests,
            hobbies: form.hobbies,
            favourites: form.favourites,
            dislikes: form.dislikes,
            existingPossessions: form.existingPossessions,
            categories: form.categories
          })
        });
        setSuggestions((data.suggestions || []).slice(0, 3));
        setSourceMode(data.source || 'rule-based');
      } else {
        setSuggestions(localRank(form));
        setSourceMode('rule-based');
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <>
      <PageIntro
        eyebrow="GIFT COMPASS"
        title="Find something they'll keep."
        description={`A thoughtful gifting assistant for ${eventName} — tuned to interests, dislikes, existing items, and your budget.`}
      />

      <div className="compass-source-banner">
        <span className="source-pill">
          <Sparkles size={13} />
          {sourceMode === 'bedrock'
            ? 'AI-generated via Amazon Bedrock'
            : 'Rule-based recommendations (Amazon Bedrock not configured)'}
        </span>
        <small>
          Suggestions remain strictly private to you. No fake AI labels — live Bedrock ranking switches on automatically when configured by the backend team.
        </small>
      </div>

      <Panel title="Tell us about your recipient" subtitle="Pre-filled from their authorised preferences when connected">
        <form className="form-grid" onSubmit={findIdeas}>
          <label>
            Interests
            <input
              value={form.interests}
              onChange={e => setForm({ ...form, interests: e.target.value })}
              placeholder="e.g. Books, travel, plants"
            />
          </label>
          <label>
            Hobbies
            <input
              value={form.hobbies}
              onChange={e => setForm({ ...form, hobbies: e.target.value })}
              placeholder="e.g. Coffee brewing, sketching"
            />
          </label>
          <label>
            Favourite things
            <input
              value={form.favourites}
              onChange={e => setForm({ ...form, favourites: e.target.value })}
              placeholder="e.g. Warm lighting, dark chocolate"
            />
          </label>
          <label>
            Gift budget (₹)
            <input
              type="number"
              min="1"
              required
              value={form.budget}
              onChange={e => setForm({ ...form, budget: e.target.value })}
            />
          </label>
          <label>
            Dislikes (filtered out)
            <input
              value={form.dislikes}
              onChange={e => setForm({ ...form, dislikes: e.target.value })}
              placeholder="e.g. Strong perfumes"
            />
          </label>
          <label>
            Already owns (filtered out)
            <input
              value={form.existingPossessions}
              onChange={e => setForm({ ...form, existingPossessions: e.target.value })}
              placeholder="e.g. Wireless earbuds"
            />
          </label>
          <div className="span-2">
            <small className="chips-label">Preferred gift categories</small>
            <div className="category-chips">
              {CATEGORIES.map(cat => (
                <button
                  key={cat}
                  type="button"
                  className={`cat-chip ${form.categories.includes(cat) ? 'is-selected' : ''}`}
                  onClick={() => toggleCategory(cat)}
                >
                  {cat}
                </button>
              ))}
            </div>
          </div>
          <div className="span-2 form-actions">
            <button className="btn primary" type="submit" disabled={loading}>
              {loading ? (
                <><LoaderCircle className="spin" size={16} /> Finding 3 ideas...</>
              ) : (
                <><Compass size={16} /> Get 3 personalised ideas</>
              )}
            </button>
          </div>
        </form>
      </Panel>

      {error && <div className="error-banner">{error}</div>}

      <div className="recommendation-grid">
        {suggestions.map((item, i) => (
          <article className="gift-card" key={item.id || item.title}>
            <div className="gift-card-art">
              <span>0{i + 1}</span>
              <div className="gift-card-icon">{(item.category || 'G').charAt(0)}</div>
              {item.matchScore > 0 && (
                <b className="match-badge">
                  <Heart size={12} /> {item.matchScore} match{item.matchScore === 1 ? '' : 'es'}
                </b>
              )}
            </div>
            <div className="gift-card-body">
              <small>{item.category || 'Gift idea'}</small>
              <h2>{item.title}</h2>
              <div className="gift-price">{item.priceRange || `₹${item.price}`}</div>
              <p className="gift-desc">{item.description || item.reason}</p>

              <div className="gift-detail-box">
                <div>
                  <Heart size={13} />
                  <span><b>Why it suits them:</b> {item.reason}</span>
                </div>
                {item.personalisation && (
                  <div>
                    <Tag size={13} />
                    <span><b>Make it personal:</b> {item.personalisation}</span>
                  </div>
                )}
                {item.budgetAlternative && (
                  <div>
                    <Wallet size={13} />
                    <span><b>Budget alternative:</b> {item.budgetAlternative}</span>
                  </div>
                )}
              </div>

              {item.url && (
                <a className="btn secondary full" href={item.url} target="_blank" rel="noreferrer">
                  Explore product <ExternalLink size={14} />
                </a>
              )}
            </div>
          </article>
        ))}
      </div>

      {!suggestions.length && (
        <Panel title="No ideas at this budget" subtitle="Try increasing the budget or relaxing dislike filters">
          <p className="muted">No items in the curated catalogue fit under ₹{form.budget} after filtering dislikes and existing items.</p>
        </Panel>
      )}
    </>
  );
}
