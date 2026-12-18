import { test } from 'node:test';
import assert from 'node:assert/strict';
import { listDate, metaLine } from '../js/ui/detail.js';
import { validate } from '../scripts/validate-data.mjs';

const film = (over = {}) => ({ id: 'f', title: 'F', type: 'film', phase: 1, releaseDate: '2008-05-02', runtimeMin: 126, ...over });

test('liste : sortie en salle en France, ou Disney+ pour un film sorti seulement là', () => {
  assert.equal(listDate(film({ releaseDateFr: '2008-04-30' })), '30/04/2008');
  assert.equal(listDate(film({ releaseDateFr: '2008-04-30', disneyPlusDateFr: '2019-11-12' })), '30/04/2008');
  assert.equal(listDate(film({ releaseDate: '2022-10-07', disneyPlusDateFr: '2022-10-07' })), 'Disney+ 07/10/2022');
});

test('fiche : cinéma et Disney+ quand on connaît les deux, une seule date sinon', () => {
  assert.ok(metaLine(film({ releaseDateFr: '2008-04-30', disneyPlusDateFr: '2019-11-12' })).includes('Cinéma 30/04/2008 · Disney+ 12/11/2019'));
  assert.ok(metaLine(film({ releaseDateFr: '2008-04-30' })).startsWith('Film · 30/04/2008 ·'));
  assert.ok(metaLine(film({ releaseDate: '2022-10-07', disneyPlusDateFr: '2022-10-07' })).startsWith('Film · Disney+ 07/10/2022 ·'));
});

test('validation : disneyPlusDateFr est une date de film, jamais avant la sortie en salle', () => {
  assert.ok(validate([film({ disneyPlusDateFr: '2019-11-12' })]).every((e) => !e.includes('disneyPlusDateFr')));
  assert.ok(validate([film({ disneyPlusDateFr: '2019-02-31' })]).some((e) => e.includes('disneyPlusDateFr')));
  assert.ok(validate([film({ releaseDateFr: '2008-04-30', disneyPlusDateFr: '2008-04-01' })]).some((e) => e.includes('disneyPlusDateFr')));
  assert.ok(validate([{ ...film(), type: 'serie', disneyPlusDateFr: '2019-11-12', episodes: [] }]).some((e) => e.includes('disneyPlusDateFr')));
});
