import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { HEROES, HERO_IDS } from '../js/heroes.js';

const catalog = JSON.parse(readFileSync(new URL('../data/mcu.json', import.meta.url), 'utf8'));

// Pourquoi : une série ou un film sans personnage restait introuvable dans le filtre « Personnage ou équipe » ; chaque catégorie
// doit aussi avoir au moins un titre, sinon le filtre proposerait une entrée vide.
test('personnages : les titres à héros unique sont rattachés à leur catégorie', () => {
  const attendu = {
    'shang-chi-et-la-legende-des-dix-anneaux': 'shang-chi', 'moon-knight': 'moon-knight', 'miss-marvel': 'ms-marvel',
    'she-hulk-avocate': 'she-hulk', echo: 'echo', ironheart: 'ironheart', 'wonder-man': 'wonder-man',
    'agatha-all-along': 'agatha', 'the-punisher-one-last-kill': 'punisher', 'werewolf-by-night': 'werewolf',
    'les-quatre-fantastiques-premiers-pas': 'fantastic-four', 'les-eternels': 'eternals',
  };
  for (const [id, hero] of Object.entries(attendu)) {
    assert.deepEqual(catalog.find((t) => t.id === id)?.heroes, [hero], id);
  }
});

test('personnages : aucune catégorie vide, identifiants uniques, équipes marquées', () => {
  assert.equal(new Set(HERO_IDS).size, HERO_IDS.length);
  for (const hero of HEROES) assert.ok(catalog.some((t) => (t.heroes ?? []).includes(hero.id)), `${hero.id} sans titre`);
  assert.ok(HEROES.find((h) => h.id === 'fantastic-four').team && HEROES.find((h) => h.id === 'eternals').team);
});
