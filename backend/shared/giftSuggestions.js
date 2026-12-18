// Demo catalogue. Replace with a licensed product feed/API for live prices and stock.
export const SAMPLE_CATALOG = [
  { id:'g1', title:'Insulated travel mug', category:'Lifestyle', price:799, tags:['mug','coffee','travel'], url:'https://www.amazon.in/s?k=insulated+travel+mug' },
  { id:'g2', title:'Paperback mystery book', category:'Books', price:499, tags:['book','reading','mystery'], url:'https://www.amazon.in/s?k=mystery+novel+paperback' },
  { id:'g3', title:'Desk reading lamp', category:'Home', price:1499, tags:['lamp','reading','desk'], url:'https://www.amazon.in/s?k=desk+reading+lamp' },
  { id:'g4', title:'Wireless earbuds', category:'Electronics', price:1799, tags:['audio','music','earbuds'], url:'https://www.amazon.in/s?k=wireless+earbuds' },
  { id:'g5', title:'Premium hardcover journal', category:'Stationery', price:899, tags:['journal','writing','stationery'], url:'https://www.amazon.in/s?k=hardcover+journal' },
  { id:'g6', title:'Ceramic coffee set', category:'Lifestyle', price:1299, tags:['coffee','mug','home'], url:'https://www.amazon.in/s?k=ceramic+coffee+set' }
];
export function suggestGifts({ budget, wishlist = [], category, catalog = SAMPLE_CATALOG }) {
  const cap = Number(budget);
  if (!Number.isFinite(cap) || cap <= 0) throw new Error('A valid positive budget is required.');
  const terms = wishlist.map(x => typeof x === 'string' ? x : `${x.title || ''} ${x.description || ''} ${x.category || ''}`).join(' ').toLowerCase().split(/[^a-z0-9]+/).filter(x => x.length > 2);
  return catalog.filter(item => item.price <= cap && (!category || item.category.toLowerCase() === category.toLowerCase()))
    .map(item => ({ ...item, matchScore: item.tags.reduce((n, tag) => n + (terms.includes(tag.toLowerCase()) ? 1 : 0), 0) }))
    .sort((a,b) => b.matchScore - a.matchScore || a.price - b.price);
}
