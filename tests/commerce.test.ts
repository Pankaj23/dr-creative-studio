import test from 'node:test';
import assert from 'node:assert/strict';
import { artworks, defaultConfig, estimate, addLine, filterArtwork, safeGalleryHref, money } from '../src/lib/catalog.ts';

test('paise remain visible in monetary displays', () => { assert.equal(money(371001), '₹3,710.01'); assert.equal(money(150000), '₹1,500'); });

test('changed size, frame and quantity use integer paise and preserve selling components', () => {
  const result = estimate(artworks[2], { size: 'large', frame: 'dark', note: 'For you' }, 2);
  assert.equal(result.unit, 280000);
  assert.equal(result.total, 560000);
  assert.equal(result.material + result.design, artworks[2].base);
});
test('invalid or missing options and fractional/out-of-range quantities cannot enter cart', () => {
  for (const quantity of [0, -1, 1.5, NaN, 11]) assert.throws(() => addLine([], artworks[0], defaultConfig, quantity));
  assert.throws(() => estimate(artworks[0], { ...defaultConfig, size: 'invented' }, 1));
  assert.throws(() => estimate(artworks[0], { ...defaultConfig, note: 'x'.repeat(121) }, 1));
});
test('cart merges identical configurations, keeps distinct options and prevents exceeding limit', () => {
  const first = addLine([], artworks[0], defaultConfig, 2);
  const second = addLine(first, artworks[0], defaultConfig, 3);
  assert.equal(second[0].quantity, 5);
  assert.equal(first[0].quantity, 2);
  assert.throws(() => addLine(second, artworks[0], defaultConfig, 6));
  assert.equal(addLine(second, artworks[0], { ...defaultConfig, frame: 'dark' }, 1).length, 2);
});
test('search, category and starting-price filters combine; price sort is deterministic', () => {
  assert.deepEqual(filterArtwork({ q: 'slow', category: 'Wall art', price: '200000', sort: 'high' }), []);
  assert.equal(filterArtwork({ q: 'ART-000002', category: 'all', price: 'all', sort: 'low' })[0].title, 'Always in bloom');
  assert.deepEqual(filterArtwork({ q: '', category: 'all', price: 'all', sort: 'high' }).map(x => x.base), [220000, 180000, 150000]);
});
test('gallery return link retains filters and rejects external or unrelated destinations', () => {
  assert.equal(safeGalleryHref('/gallery?q=slow&sort=high'), '/gallery?q=slow&sort=high');
  for (const url of ['https://evil.test/gallery', '//evil.test', '/cart', 'javascript:alert(1)']) assert.equal(safeGalleryHref(url), '/gallery');
});
