import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ageLabel } from '../js/logic.js';
import { metaLine } from '../js/ui/detail.js';
import { strictestAge } from '../scripts/shared.mjs';
import { frenchAgeRating } from '../scripts/fetch-posters.mjs';
import { promoteFilm } from '../scripts/sync-catalog.mjs';
import { validate } from '../scripts/validate-data.mjs';

const film = (over = {}) => ({ id: 'f', title: 'F', type: 'film', phase: 1, saga: 'infinity', releaseDate: '2008-05-02', chronoOrder: 1, runtimeMin: 126, verified: true, ...over });

test('strictestAge : la plus stricte des classifications connues, rien sinon', () => {
  assert.equal(strictestAge(['TP', '12']), '12');
  assert.equal(strictestAge(['12', '16', 'TP']), '16');
  assert.equal(strictestAge(['', 'NR', undefined]), null, 'valeur inconnue ignorée');
  assert.equal(strictestAge(undefined), null);
});

test('frenchAgeRating : lit le bloc France de TMDB, ignore les autres pays', () => {
  const res = [
    { iso_3166_1: 'US', release_dates: [{ certification: 'R' }] },
    { iso_3166_1: 'FR', release_dates: [{ certification: '' }, { certification: 'TP' }, { certification: '12' }] },
  ];
  assert.equal(frenchAgeRating(res), '12');
  assert.equal(frenchAgeRating([res[0]]), null);
});

test('ageLabel et fiche : « 12+ » dans la ligne de méta, « tout public » pour TP, rien sans classification', () => {
  assert.equal(ageLabel('12'), '12+');
  assert.equal(ageLabel('TP'), 'tout public');
  assert.equal(ageLabel(undefined), null);
  assert.ok(metaLine(film({ ageRating: '16' })).includes(' · 16+ · '));
  assert.ok(!metaLine(film()).includes('+ ·'));
});

test('film promu par le robot : classification enregistrée si TMDB la donne, valeur validée', () => {
  const t = film({ id: 'x', upcoming: true });
  assert.equal(promoteFilm(t, { runtime: 120 }, '2026-10-02', '12').ageRating, '12');
  assert.equal('ageRating' in promoteFilm(t, { runtime: 120 }, '2026-10-02'), false);
  assert.ok(validate([film({ ageRating: '99' })]).some((e) => e.includes('ageRating')));
  assert.deepEqual(validate([film({ ageRating: '12' })]), []);
});
