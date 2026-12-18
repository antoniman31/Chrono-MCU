import { test } from 'node:test';
import assert from 'node:assert/strict';
import { metaLine, monthLabel } from '../js/ui/detail.js';
import { renderReport, staleEstimates } from '../scripts/sync-catalog.mjs';
import { validate } from '../scripts/validate-data.mjs';

const film = (over = {}) => ({ id: 'f', title: 'F', type: 'film', phase: 6, saga: 'multiverse', releaseDate: '2026-12-18', releaseDateFr: '2026-12-16', chronoOrder: 1, runtimeMin: 151, verified: true, ...over });

test('estimation Disney+ : « vers sept. 2027 » dans la fiche, jamais présentée comme une date', () => {
  assert.equal(monthLabel('2027-09'), 'sept. 2027');
  assert.equal(monthLabel('2028-01'), 'janv. 2028');
  const line = metaLine(film({ disneyPlusEstimateFr: '2027-09' }));
  assert.ok(line.startsWith('Film · Cinéma 16/12/2026 · Disney+ vers sept. 2027 ·'), line);
  assert.ok(!metaLine(film()).includes('Disney+'), 'sans estimation, rien n\'est affiché');
  assert.ok(metaLine(film({ disneyPlusEstimateFr: '2027-09', disneyPlusDateFr: '2027-09-20' })).includes('Disney+ 20/09/2027'), 'la vraie date l\'emporte');
  assert.ok(metaLine(film({ upcoming: true, releaseDate: '2027-12-17', releaseDateFr: '2027-12-15', disneyPlusEstimateFr: '2028-09' })).includes('sortie prévue le 15/12/2027 · Disney+ vers sept. 2028'));
});

test('validation : mois valide, films seulement, jamais avec la vraie date', () => {
  assert.deepEqual(validate([film({ disneyPlusEstimateFr: '2027-09' })]), []);
  assert.ok(validate([film({ disneyPlusEstimateFr: '2027-13' })]).some((e) => e.includes('disneyPlusEstimateFr')));
  assert.ok(validate([film({ disneyPlusEstimateFr: '2027-09', disneyPlusDateFr: '2027-09-20' })]).some((e) => e.includes('doit disparaître')));
});

test('robot : estimation dont le mois est passé signalée, rien d\'autre', () => {
  const cat = [film({ id: 'a', title: 'A', disneyPlusEstimateFr: '2026-11' }), film({ id: 'b', title: 'B', disneyPlusEstimateFr: '2026-12' }), film({ id: 'c', title: 'C', disneyPlusEstimateFr: '2026-01', disneyPlusDateFr: '2026-12-17' })];
  assert.deepEqual(staleEstimates(cat, '2026-12-18').map((t) => t.id), ['a'], 'mois en cours pas encore passé, vraie date connue ignorée');
  const text = renderReport({ promoted: [], pending: [], drafts: [], seasons: [], skipped: [], stale: [cat[0]] });
  assert.match(text, /A : estimé 2026-11/);
});
