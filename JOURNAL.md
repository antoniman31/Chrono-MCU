# Chrono-MCU — Journal

L'histoire du projet. L'état actuel est dans `README.md` (et le détail dans `SPEC.md`), ce qui reste dans
`RESTE-A-FAIRE.md` (l'audit du 28/10/2026, avec le statut de chaque point). Chaque lot s'ajoute en fin de fichier, sous
`### Titre — jj/mm/aaaa`.

## Ancien tasks/plan.md (plan de départ, retiré le 16/11/2026)

### Plan d'implémentation: Chrono-MCU

Référence: `SPEC.md`. Tranches verticales, chacune livrable et vérifiable. Aucune dépendance runtime.

#### Graphe de dépendances
```
data (schéma + validation) ──> logic.js ──> store.js ──> UI (app.js, html, css)
                                   │            │
                                   └─> stats    └─> export/import, notes, reprise
```
Ordre: schéma de données -> logique pure -> persistance -> UI cœur -> v1.5 -> déploiement. La donnée MCU complète avance en parallèle (hors chemin critique du code).

#### Phases et points de contrôle
1. **Fondations**: structure du repo, schéma `mcu.json`, `validate-data.mjs`, jeu de données de départ (6 titres dont 1 série) pour tester. Checkpoint: `node scripts/validate-data.mjs` passe.
2. **Logique pure (`logic.js`)**: dépliage en unités (film/épisode), tri chrono/sortie, progression globale/par phase, filtres, prochain à voir. Checkpoint: `node --test` vert.
3. **Persistance (`store.js`)**: état, localStorage robuste, cocher film/épisode/série entière, export/import validé. Checkpoint: tests du store verts, import invalide sans écrasement.
4. **UI cœur (v1)**: liste, bascule d'ordre, cases à cocher, repli des séries, barres de progression, filtres, bandeau prochain, boutons export/import. Checkpoint: vérification manuelle mobile (360 px) + desktop.
5. **v1.5**: notes + étoiles, « je reprends », statistiques. Checkpoint: critères 7 à 9 de la spec.
6. **Données et livraison**: catalogue Infinity + séries connues, puis reste (`verified:false` pour l'incertain), README, GitHub Pages. Checkpoint: relecture de `mcu.json` par Antoni.

#### Risques
- **Donnée MCU (principal)**: volume (centaines d'épisodes) et fiabilité de ma mémoire. Mitigation: `verified:false`, relecture par Antoni, livraison par paliers.
- **Ordre Disney+**: peut différer de ma mémoire. Mitigation: `chronoOrder` modifiable dans le JSON, validation d'unicité.
- **Schéma d'état**: toute évolution casse les sauvegardes. Mitigation: champ `version` et test de migration dès la phase 3.
- **localStorage indisponible**: app en mémoire seule avec avertissement.

#### Parallélisable
Saisie des données (phase 6) en parallèle des phases 2 à 5. Tout le reste est séquentiel.

## Ancien tasks/todo.md (tâches de départ, toutes faites, retiré le 16/11/2026)

> **Archive** : le plan de départ, terminé. Ce qui reste à faire vit dans `docs/AUDIT.md`.

### Tâches

Format: Acceptation / Vérif / Fichiers. Chaque tâche touche au plus ~5 fichiers.

#### Phase 1: Fondations
- [x] T1 Structure du repo et script de lancement
  - Acceptation: dossiers `css/ js/ data/ scripts/ tests/`, `index.html` minimal qui charge `js/app.js` en module
  - Vérif: `python3 -m http.server 8000` sert la page sans erreur console
  - Fichiers: index.html, css/style.css, js/app.js
- [x] T2 Schéma de données et jeu de départ
  - Acceptation: `data/mcu.json` avec 6 titres (5 films, 1 série à 3 épisodes) conformes à la spec
  - Vérif: relecture manuelle
  - Fichiers: data/mcu.json
- [x] T3 Script de validation des données
  - Acceptation: contrôle ids uniques, chronoOrder unique, films avec runtimeMin, séries avec episodes non vide et `n` continus, dates valides
  - Vérif: `node scripts/validate-data.mjs` passe sur T2 et échoue sur un fichier cassé (test)
  - Fichiers: scripts/validate-data.mjs, tests/validate-data.test.js

#### Phase 2: Logique pure
- [x] T4 Dépliage en unités et tri
  - Acceptation: `toUnits(titles)` produit films + épisodes; `sortTitles(titles, order)` pour chrono et sortie
  - Vérif: `node --test`
  - Fichiers: js/logic.js, tests/logic.test.js
- [x] T5 Progression et filtres
  - Acceptation: `progress(titles, seen)` global et par phase; `filterTitles` par phase/type combinables; progression globale inchangée par les filtres
  - Vérif: tests dont cas limites (tout vu, rien vu, série partielle)
  - Fichiers: js/logic.js, tests/logic.test.js
- [x] T6 Prochain à voir
  - Acceptation: première unité non vue dans l'ordre actif; `null` si tout est vu; épisodes dans l'ordre `n`
  - Vérif: tests chrono et sortie
  - Fichiers: js/logic.js, tests/logic.test.js

#### Phase 3: Persistance
- [x] T7 Store et localStorage robuste
  - Acceptation: état par défaut, chargement/sauvegarde clé `chrono-mcu:v1`; storage indisponible ou corrompu = démarrage à vide sans crash
  - Vérif: tests avec storage factice (absent, JSON invalide)
  - Fichiers: js/store.js, tests/store.test.js
- [x] T8 Cocher film, épisode, série entière
  - Acceptation: cocher/décocher met à jour `seen` et `lastSeenKey`; cocher une série coche tous ses épisodes et inversement
  - Vérif: tests
  - Fichiers: js/store.js, tests/store.test.js
- [x] T9 Export/import
  - Acceptation: export JSON; import d'un export valide restitue l'état; import invalide rejeté avec message, état existant intact; champ `version` vérifié
  - Vérif: tests aller-retour et cas invalides
  - Fichiers: js/store.js, tests/store.test.js

#### Phase 4: UI cœur
- [x] T10 Liste et cases à cocher
  - Acceptation: affichage de la liste dans l'ordre actif, cocher films/épisodes, séries repliables avec « n/total »
  - Vérif: manuel, rechargement conserve l'état
  - Fichiers: js/app.js, index.html, css/style.css
- [x] T11 Bascule d'ordre et filtres
  - Acceptation: bascule chrono/sortie sans changer la progression; filtres phase/type
  - Vérif: manuel
  - Fichiers: js/app.js, index.html, css/style.css
- [x] T12 Progression et prochain à voir
  - Acceptation: barre globale et par phase; bandeau « prochain à voir » cliquable
  - Vérif: manuel + valeurs égales aux tests de logique
  - Fichiers: js/app.js, css/style.css
- [x] T13 Export/import dans l'UI
  - Acceptation: boutons export (téléchargement) et import (fichier) avec message d'erreur lisible
  - Vérif: aller-retour manuel
  - Fichiers: js/app.js, index.html
- [x] T14 Responsive et thème sombre
  - Acceptation: pas de scroll horizontal dès 360 px; thème sombre lisible
  - Vérif: Playwright (viewports 360 et 1280) captures
  - Fichiers: css/style.css

#### Phase 5: v1.5
- [x] T15 Notes et étoiles (retirées ensuite)
  - Acceptation: texte + note 1 à 5 par titre, persistés, inclus dans l'export
  - Vérif: tests store + manuel
  - Fichiers: js/store.js, js/app.js, css/style.css, tests/store.test.js
- [x] T16 Je reprends
  - Acceptation: bandeau de reprise basé sur `lastSeenKey`, indépendant de l'ordre
  - Vérif: tests logique + manuel
  - Fichiers: js/logic.js, js/app.js, tests/logic.test.js
- [x] T17 Statistiques
  - Acceptation: heures vues/restantes, rythme, date de fin estimée; « n/a » sous 2 jours de données
  - Vérif: tests avec dates fixes
  - Fichiers: js/logic.js, js/app.js, tests/logic.test.js, css/style.css

#### Phase 6: Données et livraison
- [x] T18 Catalogue Infinity + séries connues
  - Acceptation: titres et épisodes saisis, incertains en `verified:false`
  - Vérif: `node scripts/validate-data.mjs`; relecture Antoni
  - Fichiers: data/mcu.json
- [x] T19 Catalogue restant
  - Acceptation: tout ce qui est sorti à ce jour, incertains marqués
  - Vérif: validation + relecture Antoni
  - Fichiers: data/mcu.json
- [x] T20 README et GitHub Pages
  - Acceptation: README (usage, commandes, comment corriger les données), déploiement Pages
  - Vérif: site accessible, parcours complet manuel
  - Fichiers: README.md, workflow Pages

## Lots

### Règles communes et suivi unifié — 16/11/2026

Bloc commun des 8 dépôts en tête de `CLAUDE.md` (décisions d'Antoni : fusion sur « go » seulement, noms de modèle
autorisés, zones tactiles de 48 px). `docs/AUDIT.md` devient `RESTE-A-FAIRE.md` ; `tasks/plan.md` et `tasks/todo.md`
entrent ici en entier.

### CI, trois niveaux ; test e2e instable — 16/11/2026

- Bloc commun : règle « CI, trois niveaux ». Ici, `e2e` dépend d'un job `changements` et se saute sur une PR qui ne touche
  que des `.md` ; un job sauté compte comme réussi pour le ruleset, qui exige toujours `test` et `e2e`. Sur `main`, tout tourne.
- Le 16/11, juste après la fusion de la #87 (documentation seule), `e2e` a échoué sur `main` : l'onglet Phase 4 est resté
  invisible 30 s après le clic sur « Sortie ». La relance est passée. 108 essais locaux de la même séquence (normal,
  processeur ralenti 8 fois, police Bebas Neue retardée de 0 à 800 ms) n'ont rien reproduit. Le délai dépassé arrêtait toute la
  suite sans rien dire : `openPhase4` (dans `e2e/run.mjs`) attend l'onglet 5 s, puis note l'ordre affiché, l'état de la barre
  des phases et les dialogues ouverts, et la suite continue. Vu échouer : avec le bouton d'ordre rendu inopérant, les
  14 passages (12 combinaisons et 2 reflows) le signalent et la suite va jusqu'au bout (code restauré ensuite).
- Qualité : 211 tests, 284 contrôles d'accessibilité, 50 scénarios de comportement.

### Mises à jour Dependabot — 21/11/2026

- #89 : oxlint 1.93 et Playwright 1.65.1 (outils de développement seulement, rien ne change dans le site).
- Qualité : lint, 211 tests, validation des données ; e2e : 284 contrôles d'accessibilité et 50 scénarios, rejoués en
  local après fusion.

### Règles communes : trois changements — 21/11/2026

Bloc commun de `CLAUDE.md` mis à jour (décision d'Antoni) : deux règles en plus et une règle précisée, « Versions et API » (vérifier les
versions dans la doc officielle, signaler tout code déprécié) et « Contradiction » (signaler une demande qui contredit une
règle avant de l'appliquer) ; « Proposer d'abord » demande désormais un plan détaillé et des suggestions avant tout code, et un visuel (maquette HTML ou schéma ASCII) pour une fonctionnalité ou un design ; « les 8 dépôts » devient « tous les dépôts d'Antoni, existants et futurs », avec l'arrivée de game_timer.

### Règles communes : « Proposer d'abord » reformulée — 21/11/2026

Formulation d'Antoni : un plan détaillé (étapes, fichiers touchés, approche) et des suggestions d'amélioration avant tout changement, puis l'« ok » ; pour une fonctionnalité ou un design, proposer sans coder, avec questions et visuel (maquette HTML sans canvas ou schéma ASCII). Le bloc est identique dans tous les dépôts et dans le skill `regles-communes-depots`.

### Règles communes mises à jour — 21/11/2026

Bloc commun de `CLAUDE.md` aligné sur `regles-communes` (BLOC.md, commit 98885d3), par la propagation automatique.

### Règles communes mises à jour — 21/11/2026

Bloc commun de `CLAUDE.md` aligné sur `regles-communes` (BLOC.md, commit 400626b), par la propagation automatique.

### Règles communes mises à jour — 21/11/2026

Bloc commun de `CLAUDE.md` aligné sur `regles-communes` (BLOC.md, commit 2005adb), par la propagation automatique.

### CI : deux runs rouges sur `main` — 21/11/2026

Aucune PR ouverte ; les deux échecs sont des exécutions sur `main` après des fusions de documentation seule. Déploiement de #91 : `deploy-pages` a répondu « No artifacts named "github-pages" were found » alors que l'envoi venait de réussir (panne passagère de GitHub, tous les tests verts) ; le déploiement suivant a réussi. E2e de #93 : le clic sur « Sortie » n'a pas changé l'ordre dans le test « reflow 320 px, texte à 200 % » (même symptôme que le 16/11, point 26 de `RESTE-A-FAIRE.md`).

Correctifs : `pages.yml` relance `deploy-pages` une fois après 20 s, la seconde tentative fait échouer le job si elle échoue aussi (`tests/workflows.test.js`, vu échouer avant le changement) ; `e2e/run.mjs` relève les clics reçus, reclique une fois si l'ordre n'a pas changé et l'écrit dans le journal du job. Vérifié en avalant le premier clic sur « Sortie » dans chaque page : l'ancien test échoue comme en CI, le nouveau passe en listant 14 clics relancés. Cause du clic perdu toujours inconnue (132 essais locaux sans échec).

### Heure de Paris — 24/11/2026

Règle commune « Heure de Paris » appliquée : `js/paris.js` (`parisToday`, via `Intl` en `Europe/Paris`) remplace l'heure de l'appareil dans `today()` (`js/ui/dom.js`), dans `scripts/sync-catalog.mjs` (jour UTC avant) et dans les captures d'écran. Les jours déjà enregistrés sont des chaînes `AAAA-MM-JJ` et ne changent pas. `tests/paris.test.js` : minuit passé à Paris mais pas en UTC, et les deux changements d'heure (28/03/2027, journée de 23 h, et 31/10/2027, journée de 25 h) ; l'ancien `today()` donnait le jour de l'appareil (vu échouer). Les jours des états préparés par `e2e/behavior.mjs` et `e2e/run.mjs` suivent la même règle : sinon, entre 22 h et minuit (UTC), la CI aurait calculé un jour d'écart avec l'appli. Ce dernier point est raisonné, pas vu échouer. À vérifier sur le S26 : le jour d'une coche juste après minuit.

### Zones tactiles de 48 px — 24/11/2026

Règle commune « Interface » : 48 px au minimum. Passés de 44 à 48 px dans `css/style.css` : logo, barre du bas compacte, choix des feuilles (`.segopt`), onglets de phase, onglets Progression, résumé du jeton GitHub, boutons du pied de fiche. Exception décidée par Antoni : sous 360 px de large, les ronds de phase restent à 44 px (six ronds de 48 px ne tiennent pas dans 320 px : le 6 était coupé, vu en capture). `e2e/run.mjs` exige 48 px (44 px pour `.ptab` sous 360 px) : sur l'ancien CSS, 1 210 cibles étaient signalées (liens de la barre du bas, case des feuilles, logo, onglets Progression) ; le contrôle des six ronds à 320 px a échoué sans la règle des 44 px (vu échouer). Après : 284 audits et 50 scénarios sans problème. À vérifier sur le S26 : la barre du bas, la frise des phases et le choix de l'ordre.

Correction après la CI : à 320 px, la pastille « Phase 1 » est plus large dans la CI que chez moi (94 px, la sixième rond finissait à 330 px pour 321 permis). Sous 360 px, le mot « Phase » de la pastille choisie est donc masqué (le numéro reste) ; le contrôle des six ronds à 320 px est inchangé.

### Couleurs en jetons — 24/11/2026

Audit de la règle commune « Design » : 11 couleurs étaient écrites dans les règles de `css/style.css` au lieu d'un jeton.
Le blanc posé sur le rouge (3 endroits) utilise `--on-color`, qui existait déjà ; les médailles bronze, argent et or
(fond, bord, texte, halo) ont leurs jetons `--medaille-*`, mêmes valeurs, rien ne change à l'écran. Contraste mesuré :
blanc sur rouge 4,98:1, texte des médailles 7,94 à 12,35:1. Nouveau `tests/couleurs.test.js` : aucune couleur hors d'une
définition de jeton (vu en échec sur l'ancien code, 21 trouvailles). Le champ de recherche, relevé à l'audit, n'était pas
un écart : la barre entière garde un contour au focus (`:focus-within`). E2e non joué en local (le conteneur a le
Chromium 1243, Playwright 1.65.1 attend le 1255) : la CI le joue.

### Messages d'erreur de l'import : dire quoi faire — 24/11/2026

Revue de la règle commune « Design » (un message d'erreur dit ce qui s'est passé et comment corriger). L'import d'une
sauvegarde refusée affichait « Fichier invalide: seen invalide », jargon interne sans action. Il dit maintenant le constat,
le détail entre parenthèses, puis l'action : « choisis une sauvegarde exportée par Chrono-MCU, sans la modifier. » ; une
sauvegarde plus récente que l'appli garde son action propre (mettre l'appli à jour). Le test des imports refusés de
`store.test.js` exige la forme « constat : action » (vu échouer sur l'ancien texte). Qualité : lint OK, 218 tests, `validate` OK.

### Règles communes mises à jour — 25/11/2026

Bloc commun de `CLAUDE.md` aligné sur `regles-communes` (BLOC.md, commit 864f26d), par la propagation automatique.

### Mention « Fait par AntoniMan31/Claude Code » et version — 25/11/2026

Règle commune « Interface » écrite le même jour (choix d'Antoni). La dernière ligne d'À propos, qui disait « Version a1b2c3d »,
devient « Fait par AntoniMan31/Claude Code · version a1b2c3d du 25/11/2026 » (« version locale » hors déploiement). Le
déploiement (`pages.yml`) remplace `__BUILD_DATE__` par l'heure du build en UTC, avant `__BUILD__`, et refuse de publier s'il
en reste un ; la date s'affiche en heure de Paris. Nouveau module `js/mention.js` (dans `VERSIONED` et les `modulepreload`).
Contrôles vus échouer sur le code d'avant : `tests/mention.test.js` (module absent), le nouveau test de `workflows.test.js`
(aucune date écrite), le parcours « accueil » d'`e2e/behavior.mjs` (« mention d'À propos fausse : absente »). Remplacement
des deux marqueurs rejoué à la main sur une copie de `_site`.

### Signature : logo AM.31 aux couleurs de l'appli — 25/11/2026

Suite de la mention du même jour (choix d'Antoni : variante C d'une maquette, texte centré). Le bas d'À propos porte le logo AM.31
(34 px de haut), « Fait par AntoniMan31/Claude Code » (le nom en rouge) et « version a1b2c3d · jj/mm/aaaa » en petit (« version locale »
hors déploiement). Le logo vient de trois calques PNG (`icons/am31-masque-*.png`, 16 Ko : contour, remplissage, reflets, préchargés par
`sw.js`) que le CSS colore avec `--red` mêlé de noir ou de blanc : il suit le thème. Un double appui (vrai bouton de 48 px, `signature()`
dans `js/ui/reglages.js`) alterne le rouge et le bleu d'origine (jetons `--logo-contour` et `--logo-remplissage`) ; rien n'est mémorisé,
pas de lien GitHub (choix d'Antoni). Le double appui se compte à la main (`estDoubleClic`, 350 ms) : `dblclick` n'existe pas au clavier.
`ligneVersion` devient `versionTexte`. Contrôles vus échouer sur le code d'avant : `tests/mention.test.js` et le parcours « accueil »
d'`e2e/behavior.mjs` (« mention d'À propos fausse : absente »).
- Le sous-titre « Version d2f227b » de l'accordéon « À propos » est retiré (choix d'Antoni : la signature donne la version) ; `ctx.versionLabel`
  disparaît, `accordion()` n'écrit plus de sous-titre vide. Le contrôle de l'entête (`e2e/behavior.mjs`) est vu échouer avant le retrait.
- Le nom d'auteur de la signature prend `--red-texte` : le rouge d'aplat (`--red`) ne tient pas 4,5:1 sur les fonds sombres (axe l'a mesuré,
  9 écarts), il est éclairci dans les thèmes sombres et OLED. Qualité : lint OK, 223 tests, `e2e` : 284 contrôles d'accessibilité et 50 scénarios.
- La CI (`e2e`) a vu un défaut que le passage local n'avait pas montré : « reflow 320 px et texte à 200 % : Réglages › À propos défile
  horizontalement (345 px pour 320 px) », le nom « AntoniMan31/Claude Code » ne se coupant pas. `overflow-wrap: anywhere` sur les lignes de la
  signature.

### Règles communes mises à jour — 25/11/2026

Bloc commun de `CLAUDE.md` aligné sur `regles-communes` (BLOC.md, commit 8e4cde6), par la propagation automatique.

### Règles communes mises à jour — 03/12/2026

Bloc commun de `CLAUDE.md` aligné sur `regles-communes` (BLOC.md, commit 456a10f), par la propagation automatique.

### Règles communes mises à jour — 03/12/2026

Bloc commun de `CLAUDE.md` aligné sur `regles-communes` (BLOC.md, commit 563dd74), par la propagation automatique.

### Règles communes mises à jour — 03/12/2026

Bloc commun de `CLAUDE.md` aligné sur `regles-communes` (BLOC.md, commit 3b64bd5), par la propagation automatique.

### Règles communes mises à jour — 03/12/2026

Bloc commun de `CLAUDE.md` aligné sur `regles-communes` (BLOC.md, commit 654227d), par la propagation automatique.

### Horloge figée dans les scénarios e2e — 18/12/2026

La CI de toutes les PR est passée au rouge le 18/12/2026 : jour de sortie de Doomsday et date d'objectif par défaut, donc plus de titre « à venir » à cette date ni de semaines restantes (scénarios « titre à venir » et « objectif »). Cause : les scénarios de `e2e/behavior.mjs` lisaient la vraie date. Chaque contexte tourne maintenant au 28/10/2026 (midi, Paris) et les jeux de départ s'en déduisent ; `tests/e2e-clock.test.js` refuse tout `Date.now()` ou `new Date()` nu dans ce fichier (vu échouer avant le correctif). Non traité ici : le comportement réel de l'appli le jour J (objectif échu).

### Dates de sortie en France pour l'ordre de sortie — 18/12/2026

Constat avant de coder : l'appli affichait déjà la date française des films (`releaseDateFr`, présente sur 40 des 43 films sortis ; les 3 autres sont des spéciaux Disney+ dont la date du catalogue est celle de Disney+), mais l'ordre de sortie triait encore sur la date du catalogue. `sortTitles` utilise maintenant `releaseDay` (`releaseDateFr ?? releaseDate`, dans `js/logic.js`, repris par `filmDate`). Non touché : les dates d'épisodes (TVmaze, aucune source française par épisode) et les dates « sortie prévue » des titres à venir (annonces).

### Scénario « titre à venir » indépendant du titre — 18/12/2026

Après #115, la PR du robot de catalogue (#114) restait rouge : elle passe Doomsday de « à venir » à sorti (exact, il sort le 18/12/2026), et le scénario e2e « titre à venir » nommait `avengers-doomsday`. Il prend maintenant le premier film encore à venir dans `data/mcu.json` (aujourd'hui Secret Wars). Vu échouer avec les données de #114 et l'ancien id, puis passer avec le nouveau.

### Passage quotidien du robot, date de sortie en France — 18/12/2026

Doomsday est sorti en France le 16/12 mais n'est passé en « sorti » que le 18 (lancement manuel) : le robot ne tournait que le 1er du mois et comparait la date du catalogue (18/12, annonce américaine). `dueUpcoming` accepte maintenant les dates de France de TMDB (lues pour chaque film à venir avec un `tmdbId`) et retient la plus tôt ; le workflow ajoute un cron quotidien `--due-only` qui ne fait que promouvoir les sorties (ni annonces, ni affiches, ni TVmaze) et ne crée pas de PR tant qu'une PR du robot est ouverte. Le test sur `dueUpcoming` a été vu échouer avant le correctif. Non vérifié ici : le workflow n'a pas tourné pour de vrai (clé TMDB absente de cette session), premier essai au prochain cron ou à la main.

### Fiche de Doomsday complétée — 18/12/2026

Après la promotion par le robot (#114) : `postCredits` `["mid", "end"]` (deux scènes ; celle de fin n'est visible qu'en séances Infinity Vision, annonce de Disney du 15/12/2026), durée 151 min au lieu des 165 min de TMDB (le classement britannique donne 151 min ; Marvel et Joe Russo parlent d'environ 2 h 30 ; les sources se contredisent, à confirmer à ta séance), `heroes` : avengers, thor, captain-america (les Quatre Fantastiques et les X-Men n'ont pas de catégorie dans le catalogue). Reste `verified: false` jusqu'à une vérification sur place ; `chronoOrder` 68 inchangé.

Correction après la CI de la fiche de Doomsday : avec ses trois badges (« à vérifier », mi-générique, post-générique) et une police plus large que Roboto, la carte de la liste montait à 146 px au lieu de 144 (texte : titre sur 2 lignes + 3 rangées de badges + marges de 8 px). Reproduit en local avec DejaVu Sans à la place de Roboto (146 px), puis 144 px après avoir ramené la marge verticale du texte de 8 à 4 px (`.item-text`, `css/style.css`).

### Dates cinéma et Disney+ France des films : champ et affichage — 18/12/2026

Nouveau champ `disneyPlusDateFr` (films, validé : date valide, jamais avant `releaseDateFr`). La fiche affiche « Cinéma jj/mm/aaaa · Disney+ jj/mm/aaaa » quand on connaît les deux ; la liste garde la seule date de salle (la carte reste à 144 px) ; un film sorti seulement sur Disney+ n'affiche que « Disney+ … » (Werewolf by Night, Punisher, spécial Gardiens, renseignés ici avec leur date du catalogue). Les dates Disney+ des autres films viennent dans une PR à part, après recherche et relecture.

### Dates Disney+ France de 16 films — 18/12/2026

`disneyPlusDateFr` renseigné quand au moins deux sources concordent, sauf trois choisis par Antoni avec une seule source : 12 films du lancement du service, le 07/04/2020 (reporté de quinze jours par rapport au 24/03 annoncé ; listes de lancement de Superpouvoir et Watchama, Gardiens et Monde des ténèbres seulement dans la première), Infinity War le 30/04/2021 (Ayther, une seule source), Deadpool & Wolverine le 25/04/2025, Brave New World le 14/11/2025, Thunderbolts* le 30/01/2026. Les 24 autres films sortis restent vides faute de date publiée ; à remplir à la main (« environ 3 mois après » ou « 36 mois » ne sont pas des dates).

### Le robot trouve la date Disney+ France — 18/12/2026

Chaque passage (donc chaque jour) interroge TMDB (`/movie/{id}/watch/providers`, entrée FR en abonnement, Disney+ = 337) pour les films sortis sans `disneyPlusDateFr` : si Disney+ apparaît et que le film est sorti en France depuis 456 jours au plus (15 mois), la date du passage est écrite (précision d'un jour) ; sinon le film est listé dans le rapport « Déjà sur Disney+ France, arrivée trop ancienne » sans date devinée. Antoni voulait tous les films sans date : refusé pour les anciens, une date de passage serait fausse (les 24 films déjà en ligne avant aujourd'hui). Mention JustWatch (source des données de plateformes, exigée par TMDB) ajoutée à Réglages › À propos. Non testé en réel : la clé TMDB est absente de cette session, le format de la réponse est testé avec des réponses fictives.

### Objectif échu — 18/12/2026
- L'objectif par défaut (Doomsday) est tombé le jour de sa sortie : la carte disait « La date est passée depuis 0 jour » sans rien proposer. Elle dit maintenant « Date atteinte : aujourd'hui » (ou « hier », « il y a N jours »), garde l'objectif enregistré et propose un bouton « Choisir une nouvelle date » qui ouvre Réglages › Objectif.
- Nouveau défaut et raccourci : Secret Wars (17/12/2027). Effet de bord assumé par Antoni : les installations sans date choisie passent d'elles-mêmes de Doomsday à Secret Wars.
- Tests : `daysAgo` (vu échouer avant, 5 échecs sans le code), valeur par défaut, scénario e2e de la carte échue et du bouton. Rien vérifié sur l'appareil réel.

### Personnages manquants — 18/12/2026
- 12 titres n'avaient aucun personnage, donc restaient introuvables dans le filtre « Personnage ou équipe » : Shang-Chi, Moon Knight, Miss Marvel, She-Hulk, Echo, Ironheart, Wonder Man, Agatha, Punisher, Werewolf by Night, plus les équipes Quatre Fantastiques et Éternels. Le filtre passe de 18 à 30 entrées.
- Chaque catégorie crée aussi son succès « Tout sur X » (choix d'Antoni : « 1 et 2 », lu comme filtre + succès pour tous). Avec un seul titre, les trois paliers 50, 75 et 100 % tombent d'un coup à la première coche : médailles faciles, signalé à Antoni.
- Laissés sans personnage, par choix : What If, Secret Invasion, VisionQuest, Eyes of Wakanda, Marvel Zombies (anthologie ou rôles partagés).
- Tests : `tests/heroes.test.js` (vu échouer avant : 2 échecs sans le code), scénario e2e du filtre Moon Knight. Titres d'épisodes : rien à écrire (Marvel Zombies n'a pas de titres officiels, ceux d'Echo sont en choctaw).

### Dates Disney+ France de 11 films — 18/12/2026
- Recherche film par film des dates de mise en ligne sur Disney+ France, par les fiches TMDB (ligne « Digital · Disney+ » de la France) et la presse. Écrites : Spider-Man : Homecoming 17/06/2022 (Disney France + TMDB), Les Quatre Fantastiques 23/04/2026 (Sortiraparis + Dexerto, « environ »), Deadpool 23/02/2021, Gardiens Vol. 3 04/10/2024 et Quantumania 19/07/2024 (TMDB, cohérents avec les estimations de presse), puis TMDB seul : Captain Marvel 04/03/2022, L'Incroyable Hulk 13/05/2022, Doctor Strange 2 08/03/2024, Thor : Love and Thunder 15/12/2023, Deadpool 2 21/05/2021.
- Avengers : Endgame 27/04/2022 : AlloCiné (article du 22/04/2022) contre 08/04/2022 sur TMDB ; arbitrage d'Antoni sur AlloCiné.
- Laissés vides : Wakanda Forever (TMDB 12/04/2024 contre Sortiraparis 01/06/2025), Iron Man (promesse du 10/05/2024, droits temporaires), Black Widow (article au jour de semaine incohérent), et sans aucune source : Gardiens Vol. 2, Black Panther, Thor : Ragnarok, Ant-Man et la Guêpe, Shang-Chi, Les Éternels, Far From Home, No Way Home, The Marvels. Brand New Day et Doomsday reviennent au robot.
- TMDB est une base de contributeurs : ses dates seules sont des pistes, d'où la mention ci-dessus. Rien vérifié sur l'appareil réel.

### Icônes en Material Symbols arrondis — 18/12/2026
- Audit des règles du 03/12 : les 22 symboles du sprite d'`index.html` étaient les Material Icons de base (angles droits), alors que la règle « Design » impose la variante arrondie des Material Symbols.
- Remplacés par les tracés de `google/material-design-icons` (dossier `materialsymbolsrounded`, Apache 2.0, poids 400, sans remplissage), recopiés tels quels : aucune dépendance ajoutée, aucune requête réseau. Le `viewBox` passe de `0 0 24 24` à `0 -960 960 960`, la CSS ne change pas.
- Test `tests/icons.test.js` (vu échouer avant) : tout le sprite est en `0 -960 960 960`, tout identifiant utilisé par l'appli existe. Contrôle visuel de l'accueil et de Réglages en local ; rien vérifié sur l'appareil réel.

### Manifeste PWA : raccourcis et captures — 18/12/2026
- Audit des règles du 03/12 (mode autonome d'une PWA) : le manifeste n'avait ni raccourcis ni captures. Ajoutés : appui long sur l'icône → Progression ou Réglages ; trois captures étroites (À voir sombre, fiche, Progression) pour l'aperçu d'installation d'Android.
- Les captures sont celles du README (`npm run screenshots`, 780 × 1688, mesurées), copiées au déploiement sous `captures/` par `pages.yml` : pas de doublon dans le dépôt. Pas d'`orientation` (portrait et paysage servent), pas de capture large (aucune n'existe).
- Test `tests/pwa.test.js` (vu échouer avant) : raccourcis dans la portée, captures présentes avec leur vraie taille, copie au déploiement. Rien vérifié sur l'appareil réel.

### The Marvels sur Disney+ France — 18/12/2026
- `disneyPlusDateFr` de The Marvels : 11/04/2025. Source unique : Dexerto (« disponible à partir du 11 avril 2025 », page mise à jour le 09/04/2025, ce qui est antérieur à la date annoncée). Cohérent avec les 17 mois de la chronologie des médias après la sortie du 08/11/2023, mais non recoupé : Antoni a accepté de l'écrire avec cette mention. Rien vérifié sur l'appareil réel.

### Classification d'âge française — 18/12/2026
- Champ `ageRating` (`TP`, `10`, `12`, `16`, `18`) : la plus stricte des classifications du bloc France de TMDB (`release_dates` pour les films, `content_ratings` pour les séries), pour ne jamais afficher plus permissif que la plus sévère. Affichée dans la ligne de méta de la fiche (« 12+ », « tout public »), pas dans la liste, sans filtre.
- 65 titres renseignés ; sans classification chez TMDB, donc sans champ : I Am Groot (saisons 1 et 2), Miss Marvel, VisionQuest, Avengers : Secret Wars.
- Le robot enregistre la classification d'un film qu'il promeut ; elle reste `verified: false` comme le reste de la fiche. Valeur inconnue refusée par `npm run validate`.
- Test `tests/age-rating.test.js` (vu échouer avant : l'export `ageLabel` n'existait pas).

### Alerte du robot sur les scènes de générique — 18/12/2026
- Au passage complet (pas au passage quotidien), le robot lit les mots-clés TMDB de chaque film sorti (`duringcreditsstinger` = milieu, `aftercreditsstinger` = fin) et liste dans son rapport les films dont les scènes diffèrent de `postCredits`. Il n'écrit rien : les mots-clés sont des données de contributeurs.
- Écarts connus au 18/12/2026 (lecture manuelle, pas relancée par le robot) : Les Éternels, The Marvels, les deux Deadpool et Deadpool & Wolverine ; Doomsday n'a aucun mot-clé chez TMDB.
- Test dans `tests/sync-catalog.test.js` (vu échouer avant : exports absents).

### Cinq dates Disney+ France de plus — 18/12/2026
- Les Éternels 08/11/2024 (Sortiraparis, PureBreak), Ant-Man et la Guêpe 23/07/2021 (AlloCiné, article daté du 23/07/2021), Thor : Ragnarok 30/10/2020 (Films Tous Publics, calendrier d'octobre 2020 de Journal du Geek et AVCesar).
- Moins sûres : Les Gardiens de la Galaxie Vol. 2 26/04/2020 (Geekslands, une seule source, année déduite du lancement du 07/04/2020) ; Black Panther 19/02/2021 (bulletin de février 2021 de Disney France, « semaine du 19 », jour non confirmé).
- Restent vides faute de source ou à cause de sources qui se contredisent : Iron Man, Black Widow, Shang-Chi, Far From Home, No Way Home, Wakanda Forever (01/06/2025 chez Sortiraparis, 12/04/2024 chez TMDB).

### Quatre dates Disney+ France et la sortie française de Secret Wars — 18/12/2026
- Black Widow 12/07/2024 : AlloCiné (article du 12/07/2024, « vient de rejoindre son catalogue ») et Hypnoweb (communiqué Disney+). Solide.
- Black Panther : Wakanda Forever 12/04/2024 : première arrivée. Gameblog (18/05/2025) dit que le film, « après avoir quitté le catalogue », est « de retour le 1er juin 2025 » (confirmé par Chronique Disney) : le 01/06/2025 n'est donc qu'un retour. Le mois vient de là, le jour de TMDB seul.
- Shang-Chi 06/09/2024 : Hypnoweb du 31/08/2024 (page illisible depuis le robot, vue par la recherche), cohérent avec les 36 mois. Source unique.
- Iron Man 10/05/2024 : date annoncée par Journal.re le 30/04/2024 ; l'arrivée n'a pas été constatée, et des sources de 2026 se contredisent sur sa présence au catalogue.
- Far From Home et No Way Home restent vides : aucune source ne donne de date Disney+ (AlloCiné ne donne que des dates VOD).
- Avengers : Secret Wars : `releaseDateFr` 15/12/2027 (Sortiraparis, source unique, sortie française repoussée) ; le robot la recontrôlera auprès de TMDB.

### Estimations de l'arrivée sur Disney+ France — 18/12/2026
- Champ `disneyPlusEstimateFr` (mois `AAAA-MM`, films) affiché « Disney+ vers sept. 2027 » dans la fiche quand `disneyPlusDateFr` est inconnue ; la vraie date l'emporte, la validation refuse les deux ensemble. Rien dans la liste.
- Valeurs : Doomsday 2027-09 (sortie française 16/12/2026 + 9 mois, accord Disney+ de 2025, plancher théorique), Avengers : Secret Wars 2028-09 (15/12/2027 + 9 mois). Aucune annonce officielle de Disney+ : ce sont des calculs. Spider-Man : Brand New Day n'a pas d'estimation : film Sony hors accord Disney, une seule estimation trouvée (fin avril 2027).
- Le robot retire l'estimation quand il écrit la vraie date et signale dans son rapport les estimations dont le mois est passé sans arrivée constatée. Cette suppression n'a pas de test unitaire (code du `main`).
- Au passage : la ligne de méta d'un film à venir affiche désormais sa date française (`releaseDateFr`) quand elle existe, pas la date américaine.

### Écritures ratées visibles, zones sûres en paysage, messages en une phrase — 21/12/2026
- Audit du 21/12/2026. `saveView` avalait l'échec d'écriture alors que la vue porte aussi les succès et la date de la dernière sauvegarde. `reportStorage` (`js/app.js`) affiche le message tant que l'écriture échoue et le retire quand elle repasse ; avant, il ne sortait qu'une fois par session.
- Zones sûres : `viewport-fit=cover` était posé mais seul le bas s'en écartait. En paysage, la barre latérale, le contenu et le volet de détail s'écartent maintenant de l'encoche (simulée par le protocole de Chrome dans `e2e/behavior.mjs`, pas vue sur le S26).
- Deux messages d'erreur ramenés à une phrase ; `formatDay` lit le jour à Paris (aucun décalage constaté avant, c'est pour la règle) ; l'exception des ronds de phase à 44 px est écrite dans `CLAUDE.md`.
- Laissé de côté : l'échelle de jetons d'espacement (155 lignes en px, mesure de l'audit).

### Espacements en jetons — 21/12/2026
- Marges, espacements intérieurs et écarts de `css/style.css` passent par 16 jetons `--esp-N` (229 valeurs). Au-delà de 32 px, trois réserves propres à un endroit restent écrites sur place.
- Rendu : styles calculés comparés avant et après sur les 3 écrans, un volet ouvert et 5 tailles, affiches bloquées. Une passe complète de 23 184 éléments sans écart ; à la seconde, une vue avait deux éléments de plus (capture prise à un autre moment), les autres sans écart. Avec les affiches, un quart de pixel varie d'une passe à l'autre selon leur chargement.
- `tests/couleurs.test.js` refuse un espacement en dur et un jeton absent ou mal nommé ; vu échouer sur l'ancien code.

### Liste « À faire par Antoni » — 21/12/2026

Demandée par Antoni : ses actions étaient éparpillées dans `RESTE-A-FAIRE.md`. Elles sont en tête du fichier, les plus utiles d'abord.

### Règles communes mises à jour — 27/12/2026

Bloc commun de `CLAUDE.md` aligné sur `regles-communes` (BLOC.md, commit ee8accc), par la propagation automatique.

### Règles communes mises à jour — 31/12/2026

Bloc commun de `CLAUDE.md` aligné sur `regles-communes` (BLOC.md, commit 8e29dc6), par la propagation automatique.

### Règles communes mises à jour — 31/12/2026

Bloc commun de `CLAUDE.md` aligné sur `regles-communes` (BLOC.md, commit 6b69281), par la propagation automatique.

### Règles communes mises à jour — 31/12/2026

Bloc commun de `CLAUDE.md` aligné sur `regles-communes` (BLOC.md, commit f2010d7), par la propagation automatique.

### Règles communes mises à jour — 31/12/2026

Bloc commun de `CLAUDE.md` aligné sur `regles-communes` (BLOC.md, commit 38eb022), par la propagation automatique.

### Règles communes mises à jour — 31/12/2026

Bloc commun de `CLAUDE.md` aligné sur `regles-communes` (BLOC.md, commit a8da7ca), par la propagation automatique.

### Règles communes mises à jour — 31/12/2026

Bloc commun de `CLAUDE.md` aligné sur `regles-communes` (BLOC.md, commit aa58eae), par la propagation automatique.

### Règles communes mises à jour — 31/12/2026

Bloc commun de `CLAUDE.md` aligné sur `regles-communes` (BLOC.md, commit 53cb549), par la propagation automatique.

### Règles communes mises à jour — 01/01/2027

Bloc commun de `CLAUDE.md` aligné sur `regles-communes` (BLOC.md, commit 34a7f45), par la propagation automatique.
