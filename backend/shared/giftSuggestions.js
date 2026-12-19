// Curated starter catalogue for deterministic rule-based Gift Compass fallback.
// Live deployments can swap in Amazon Bedrock + a licensed product feed without changing API shape.
export const SAMPLE_CATALOG = [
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
    id: 'g4',
    title: 'Wireless earbuds',
    category: 'Electronics',
    price: 1799,
    priceRange: '₹1,299 – ₹1,999',
    tags: ['audio', 'music', 'earbuds', 'tech', 'gadgets', 'travel', 'fitness', 'podcast'],
    description: 'Everyday Bluetooth earbuds with crisp sound and a pocketable charging case for podcasts and walks.',
    personalisation: 'Slip in a colorful silicone case tag or write a custom playlist QR note.',
    budgetAlternative: 'Compact braided phone stand + cable organiser pouch (~₹549)',
    url: 'https://www.amazon.in/s?k=wireless+earbuds'
  },
  {
    id: 'g5',
    title: 'Hardcover dotted journal',
    category: 'Stationery',
    price: 899,
    priceRange: '₹599 – ₹999',
    tags: ['journal', 'writing', 'stationery', 'sketch', 'planning', 'creative', 'art', 'desk'],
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
    id: 'g7',
    title: 'Knit throw blanket',
    category: 'Home',
    price: 1599,
    priceRange: '₹1,199 – ₹1,799',
    tags: ['cozy', 'blanket', 'winter', 'home', 'comfort', 'reading', 'sentimental'],
    description: 'Soft breathable cotton-knit throw that adds instant warmth to a couch or reading chair.',
    personalisation: 'Tie with crimson ribbon and a cedarwood sachet tag.',
    budgetAlternative: 'Plush merino-blend winter socks pair (~₹499)',
    url: 'https://www.amazon.in/s?k=knit+throw+blanket'
  },
  {
    id: 'g8',
    title: 'Gourmet savoury snack box',
    category: 'Food & Drink',
    price: 999,
    priceRange: '₹699 – ₹1,199',
    tags: ['snacks', 'savoury', 'food', 'spicy', 'roasted', 'party', 'practical'],
    description: 'Curated mix of roasted nuts, herb crackers, and artisan dips for movie nights or work breaks.',
    personalisation: 'Wrap in kraft paper with a festive tasting card listing each treat.',
    budgetAlternative: 'Spiced roasted almond & trail mix jar (~₹399)',
    url: 'https://www.amazon.in/s?k=gourmet+snack+box'
  }
];

function tokenize(input) {
  return String(input || '')
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter(token => token.length > 2);
}

export function suggestGifts({
  budget,
  wishlist = [],
  category,
  interests = '',
  hobbies = '',
  favourites = '',
  dislikes = '',
  existingPossessions = '',
  categories = [],
  catalog = SAMPLE_CATALOG
}) {
  const cap = Number(budget);
  if (!Number.isFinite(cap) || cap <= 0) throw new Error('A valid positive budget is required.');

  const positiveTerms = [
    ...wishlist
      .filter(x => !(typeof x === 'object' && x?.tier === 'please-avoid'))
      .map(x => (typeof x === 'string' ? x : `${x.title || ''} ${x.description || ''} ${x.category || ''}`)),
    interests,
    hobbies,
    favourites,
    ...(Array.isArray(categories) ? categories : [])
  ]
    .join(' ')
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter(x => x.length > 2);

  const avoidTerms = new Set([
    ...wishlist
      .filter(x => typeof x === 'object' && x?.tier === 'please-avoid')
      .flatMap(x => tokenize(`${x.title || ''} ${x.category || ''}`)),
    ...tokenize(dislikes),
    ...tokenize(existingPossessions)
  ]);

  const wantedCats = new Set(
    [...(category ? [category] : []), ...(Array.isArray(categories) ? categories : [])]
      .filter(Boolean)
      .map(c => c.toLowerCase())
  );

  return catalog
    .filter(item => {
      if (item.price > cap) return false;
      const itemWords = tokenize(`${item.title} ${item.category} ${item.tags.join(' ')}`);
      if (itemWords.some(w => avoidTerms.has(w))) return false;
      return true;
    })
    .map(item => {
      const matchedTags = item.tags.filter(tag => positiveTerms.includes(tag.toLowerCase()));
      const catBoost = wantedCats.size > 0 && wantedCats.has(item.category.toLowerCase()) ? 2 : 0;
      const matchScore = matchedTags.length + catBoost;
      const reason = matchedTags.length > 0
        ? `Matches their interest in ${matchedTags.slice(0, 3).join(', ')} while respecting dislikes and budget.`
        : catBoost > 0
          ? `Fits the ${item.category} category and stays comfortably within your budget.`
          : 'A crowd-pleasing winter pick that stays within budget and avoids listed dislikes.';
      return {
        ...item,
        matchScore,
        reason,
        source: 'rule-based'
      };
    })
    .sort((a, b) => b.matchScore - a.matchScore || a.price - b.price);
}
