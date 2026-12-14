export const artworks = [
  { id: 'ART-000001', slug: 'a-little-wild', title: 'A little wild', kind: 'Botanical', category: 'Wall art', material: 'Art paper', base: 150000, design: 50000, asset: 'botanical-study.svg', caption: 'Botanical study', colors: 'Cobalt, cream & leaf green', description: 'A bold blue botanical composition for your favourite corner. A small celebration of growing your own way.' },
  { id: 'ART-000002', slug: 'always-in-bloom', title: 'Always in bloom', kind: 'Floral', category: 'Personalized gifts', material: 'Art paper', base: 180000, design: 60000, asset: 'petal-study.svg', caption: 'Something personal', colors: 'Coral, ochre & cobalt', description: 'Warm petals, a little sunshine, and space for a message that means something to you. For the people who make life brighter.' },
  { id: 'ART-000003', slug: 'somewhere-slow', title: 'Somewhere slow', kind: 'Abstract', category: 'Wall art', material: 'Art paper', base: 220000, design: 70000, asset: 'sun-study.svg', caption: 'Colour for your space', colors: 'Ochre, coral & blue', description: 'A playful landscape in warm ochre, coral and blue. A little reminder to take the scenic route, wherever you call home.' },
] as const;
export type Artwork = (typeof artworks)[number];
export const sizes = [{ id: 'small', label: '20 × 25 cm', price: 0 }, { id: 'large', label: '25 × 30 cm', price: 40000 }] as const;
export const frames = [{ id: 'natural', label: 'Natural wood', price: 0 }, { id: 'dark', label: 'Dark wood', price: 20000 }] as const;
export type Configuration = { size: string; frame: string; note: string };
export type CartLine = { key: string; artId: string; config: Configuration; quantity: number };
export const defaultConfig: Configuration = { size: 'small', frame: 'natural', note: '' };
export const money = (paise: number) => new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', minimumFractionDigits: 0, maximumFractionDigits: 2 }).format(paise / 100);
export function validQuantity(value: number) { return Number.isInteger(value) && value >= 1 && value <= 10; }
export function estimate(art: Artwork, config: Configuration, quantity: number) {
  const size = sizes.find(x => x.id === config.size);
  const frame = frames.find(x => x.id === config.frame);
  if (!size || !frame || !validQuantity(quantity) || config.note.length > 120) throw new Error('Choose valid options and a whole quantity from 1 to 10.');
  const material = art.base - art.design;
  const unit = material + art.design + size.price + frame.price;
  return { material, design: art.design, size: size.price, frame: frame.price, unit, total: unit * quantity };
}
export function addLine(lines: CartLine[], art: Artwork, config: Configuration, quantity: number): CartLine[] {
  const normalized = { ...config, note: config.note.trim() };
  estimate(art, normalized, quantity);
  const key = JSON.stringify([art.id, normalized.size, normalized.frame, normalized.note]);
  const existing = lines.find(line => line.key === key);
  if (existing && !validQuantity(existing.quantity + quantity)) throw new Error('This demo allows up to 10 of each configuration. Reduce the cart quantity first.');
  return existing ? lines.map(line => line.key === key ? { ...line, quantity: line.quantity + quantity } : line) : [...lines, { key, artId: art.id, config: normalized, quantity }];
}
export type Filters = { q: string; category: string; price: string; sort: string };
export function filterArtwork(filters: Filters) {
  const query = filters.q.trim().toLowerCase();
  const result = artworks.filter(art => (filters.category === 'all' || art.category === filters.category) && (filters.price === 'all' || art.base <= Number(filters.price)) && `${art.id} ${art.title} ${art.kind} ${art.category} ${art.colors}`.toLowerCase().includes(query));
  return [...result].sort((a, b) => (filters.sort === 'low' ? a.base - b.base : filters.sort === 'high' ? b.base - a.base : 0) || a.id.localeCompare(b.id));
}
export function safeGalleryHref(value: string | null) {
  if (!value) return '/gallery';
  try { const url = new URL(value, 'http://local'); return url.origin === 'http://local' && url.pathname === '/gallery' ? url.pathname + url.search : '/gallery'; } catch { return '/gallery'; }
}
