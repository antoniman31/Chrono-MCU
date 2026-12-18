import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

// Pourquoi : le 18/12/2026 (sortie de Doomsday, objectif par défaut) deux scénarios e2e ont cassé la CI de toutes les PR, parce qu'ils lisaient la vraie date.
// Les scénarios de comportement tournent donc à un jour figé (NOW) ; ce test refuse toute lecture de l'heure réelle dans e2e/behavior.mjs.
test('e2e/behavior.mjs ne lit jamais l\'heure réelle', () => {
  const src = readFileSync(new URL('../e2e/behavior.mjs', import.meta.url), 'utf8');
  assert.ok(/context\.clock\.setFixedTime\(NOW\)/.test(src), 'chaque contexte de scénario doit figer l\'horloge sur NOW');
  const lines = src.split('\n').flatMap((l, i) => (/Date\.now\(\)|new Date\(\)/.test(l) ? [`ligne ${i + 1} : ${l.trim().slice(0, 80)}`] : []));
  assert.deepEqual(lines, [], 'utiliser NOW (jour figé) au lieu de Date.now() / new Date()');
});
