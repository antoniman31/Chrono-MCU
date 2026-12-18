import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';

const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const sprite = [...html.matchAll(/<symbol id="i-([a-z-]+)" viewBox="([^"]+)">/g)].map((m) => ({ id: m[1], viewBox: m[2] }));

// Pourquoi : la règle « Design » impose les Material Symbols arrondis embarqués. Leurs tracés se dessinent dans une boîte
// 960 × 960 décalée de -960 en ordonnée ; un symbole resté en 24 × 24 (ancien jeu Material Icons) s'afficherait écrasé.
test('icônes : tout le sprite est en Material Symbols (viewBox 0 -960 960 960)', () => {
  assert.ok(sprite.length >= 22, `sprite attendu complet, ${sprite.length} symboles`);
  for (const s of sprite) assert.equal(s.viewBox, '0 -960 960 960', `symbole i-${s.id}`);
});

test('icônes : tout identifiant utilisé par l\'appli existe dans le sprite', () => {
  const ids = new Set(sprite.map((s) => s.id));
  const jsDir = new URL('../js/', import.meta.url);
  const files = [...readdirSync(jsDir).filter((f) => f.endsWith('.js')).map((f) => new URL(f, jsDir)),
    ...readdirSync(new URL('ui/', jsDir)).filter((f) => f.endsWith('.js')).map((f) => new URL(`ui/${f}`, jsDir))];
  const used = new Set([...html.matchAll(/href="#i-([a-z-]+)"/g)].map((m) => m[1]));
  for (const f of files) for (const m of readFileSync(f, 'utf8').matchAll(/\bicon\('([a-z-]+)'/g)) used.add(m[1]);
  for (const id of used) assert.ok(ids.has(id), `icône « ${id} » absente du sprite`);
});
