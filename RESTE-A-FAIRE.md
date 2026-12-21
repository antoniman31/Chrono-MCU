# Ce qui reste à faire (audit de Chrono-MCU)

> Anciennement `docs/AUDIT.md` (renommé le 16/11/2026, règle commune des dépôts). L'histoire est dans `JOURNAL.md`.

Audit complet du 28/10/2026 (tests, couverture, données comparées à TVmaze, relecture du code et de la CI, scénarios reproduits dans un navigateur). Classé par priorité : gravité × probabilité. Effort : S = moins d'une heure, M = une PR moyenne, L = plusieurs PR.

Statuts : **à faire**, **en cours**, **fait** (avec la PR).

## À faire par Antoni (liste du 21/12/2026)

L'essentiel d'abord ; le détail et les points plus anciens restent dans les sections suivantes. Dis à Claude ce qui est vu : la ligne part.

- [ ] **S26, paysage** : rien ne passe sous la caméra.
- [ ] **S26, fiches** : dates « Cinéma · Disney+ » et classification d'âge sans débordement (The Marvels, Doomsday, Deadpool &
      Wolverine).
- [ ] **S26, Progression** : la carte « date atteinte », et « Secret Wars » dans Réglages › Objectif.
- [ ] **S26, texte à 200 %** : le filtre des personnages et la liste des succès.
- [ ] **S26, après réinstallation** : l'appui long sur l'icône propose Progression et Réglages.
- [ ] **S26 ou PC, aspect général** : icônes arrondies lisibles, espacements inchangés (#135).
- [ ] **AI Scan** : vérifier que les cinq options sont sur Off dans les réglages de sécurité du dépôt.
- [ ] **Branches mortes** : supprimer les anciennes branches `bot/catalog-sync-…` et Dependabot sans PR ouverte (point 19).

## Hyper urgent

| # | Sujet | Effort | Statut |
|---|---|---|---|
| 1 | **Perte silencieuse de la progression** (corrigé) si l'état enregistré est invalide : l'application repartait de zéro sans prévenir et la 1re coche écrasait tout, sans copie. À faire : réparer ce qui peut l'être, garder une copie brute, prévenir et permettre de la télécharger ; idem pour des données d'une version plus récente. | M | fait (#63) |

## Urgent

| # | Sujet | Effort | Statut |
|---|---|---|---|
| 2 | **Aucun filet d'erreur global** : pas de `onerror` ni `unhandledrejection`, pas de `<noscript>` ; un module qui plante donne une page blanche. | S | fait (#64) |
| 3 | **Message d'erreur du catalogue** mêlant français et anglais (« Failed to fetch »). | S | fait (#64) |
| 4 | **Clé TMDB** collée en clair dans une conversation : à régénérer par précaution (action de Antoni). Elle n'est pas dans le dépôt. | S | fait (Antoni, 28/10/2026) |
| 5 | **PR du robot de synchronisation** : la CI ne se lance pas, donc avec la protection de `main` elles sont bloquées (contournement : fermer puis rouvrir la PR). À automatiser dans le workflow. | S | fait (#65) |

## Important

| # | Sujet | Effort | Statut |
|---|---|---|---|
| 6 | **Sagas** : `sync-catalog.mjs` met `saga: 'multiverse'` en dur sur les brouillons ; succès et catégories de saga codés pour deux sagas. À faire avant la phase 7. | M | fait (#66) |
| 7 | **Les audits ne couvrent pas tous les états** (le contraste raté de « Dans les temps » n'a été vu que par hasard) : objectif en bonne voie, import en erreur, synchronisation, bandeaux, états vides. | M | fait (#67) |
| 8 | **Tests e2e instables** : 2 échecs en une journée (clics forcés dépendant du défilement). Surveiller et fiabiliser. Fiabilisé : attentes sur l'état, plus de clics forcés ; un vrai défaut de resynchronisation de l'onglet de phase corrigé. | S–M | fait (#69) |
| 9 | **Sauvegarde incomplète** : l'export oublie l'objectif de date, le thème, les dates de déblocage des succès (le jeton GitHub en est exclu volontairement). | M | fait (#69) |
| 10 | **Accessibilité** : rien pour le mode contraste élevé de Windows (`forced-colors`, `prefers-contrast`), états sélectionnés uniquement par la couleur ; cibles tactiles de 44 px alors que le README annonce 48 px. | M | fait (#69) |
| 11 | **Données** : 27 titres sur 67 sans personnages ; 26 épisodes sans titre français ; The Punisher sans info sur les scènes post-générique ; VisionQuest à vérifier (tâche planifiée le 11/11). Résultat : les 27 titres sans personnage sont presque tous normaux (la liste de `heroes.js` ne couvre que 13 personnages et 2 équipes) ; seul Captain America : Brave New World recevait un personnage. Titres français d'épisodes : aucune source fiable trouvée, ils restent affichés en anglais. The Punisher : One Last Kill n'a aucune scène post-générique (3 sources concordantes). | M | fait (#69) |

## Moyen

| # | Sujet | Effort | Statut |
|---|---|---|---|
| 12 | **Couverture** : l'interface (`app.js`, `ui/*`) n'est vérifiée que par les e2e, non mesurés ; scripts réseau à 33–59 %. | M | à faire |
| 13 | **CSP** : `style-src-attr 'unsafe-inline'` ne sert qu'à 3 attributs `style`, remplaçables. | S | fait (#71) |
| 14 | **Vie privée** : affiches TMDB chargées par défaut (l'IP part chez TMDB) ; un réglage permet de les couper. | S | à faire |
| 15 | **Performance de 1re visite** : chaîne d'imports de 7 niveaux, sans `modulepreload` (le total est petit : 82 Ko gzip). | S | fait (modulepreload des 22 modules, gardé par `tests/preload.test.js`) |
| 16 | **Mise à jour du service worker silencieuse** : pas d'annonce « nouvelle version ». | S | fait (#71) |
| 17 | **Jeton GitHub** en `localStorage` : limité au dépôt et protégé par la CSP stricte, acceptable ; à documenter. | S | fait (`SECURITY.md`) |

## Faible

| # | Sujet | Effort | Statut |
|---|---|---|---|
| 18 | **PWA** : manifest minimal (pas d'`id`, `categories`, `shortcuts`, `screenshots`) ; icône maskable identique à l'icône normale. | S | fait en partie (`id` et `categories` ; icône maskable identique voulue : le monogramme tient dans la zone sûre) |
| 19 | **Dépôt** : pas de `LICENSE` ni `SECURITY.md` ; `tasks/todo.md` périmé ; branches mortes (`bot/catalog-sync-20261028-1117`, une branche Dependabot). | S | fait en partie (`LICENSE` MIT, `SECURITY.md`, `tasks/` archivé dans `JOURNAL.md` ; branches mortes à supprimer par Antoni) |
| 20 | **Docs** : le `SPEC.md` liste encore affiches et scènes post-générique en « hors périmètre » ; 180 lignes de journal difficiles à maintenir. | M | fait en partie (`SPEC.md` corrigé) |
| 21 | **Code mort** : `heroLabel`, classes CSS `backup-actions`, `card-tonal`, `chips`, `t-label-lg`, `t-label-md`, `t-title-lg`, `t-title-md`, `settings-section` ; pas de linter. | S | fait (code et CSS morts retirés, oxlint dans la CI, aucun avertissement) |
| 22 | **CSS** : jetons de couleur de thème dupliqués sur 6 blocs, risque d'oubli. | M | à faire |
| 23 | **Petits détails** : suivi du défilement actif sur les écrans Progression et Réglages ; `latestRun` compare l'horloge du navigateur à celle de GitHub ; `saveToken` échoue sans le dire ; dépôt écrit en dur dans `github.js`. | S | fait en partie (`saveToken` : l'échec se voit)  |
| 26 | **Test e2e instable** : le 16/11/2026, en CI sur `main`, l'onglet Phase 4 est resté invisible 30 s après le clic sur « Sortie » (relance verte ; 108 essais locaux sans échec : normal, processeur ralenti 8 fois, police retardée). Deuxième occurrence le 21/11/2026 sur `main` : après le clic, `chrono:true release:false`, donc le clic n'a pas changé l'ordre (132 essais locaux sans échec). Cause toujours inconnue : le test relève maintenant les clics reçus par la page, reclique **une fois** si l'ordre n'a pas changé et l'écrit dans le journal du job (« clic(s) sur « Sortie » relancé(s) »). À chaque ligne de ce genre, lire les clics reçus : si le bouton n'a rien reçu, chercher ce qui a pu recouvrir ou déplacer le bouton ; s'il l'a reçu, chercher pourquoi `setOrder` n'a pas suffi. Si la ligne revient souvent, c'est un vrai défaut de l'appli, pas du test. | S | en cours |
| 27 | **Zones tactiles de 48 px** (règle commune du 21/11/2026) : barre du bas, logo, onglets Progression, choix des feuilles, pied de fiche et réglages passent de 44 à 48 px ; les ronds de phase restent à 44 px sous 360 px de large (six ronds de 48 px n'y tiennent pas), exception voulue par Antoni le 24/11/2026 et contrôlée par `e2e/run.mjs`. Reste à vérifier sur le S26. | S | fait |

## Fait

| # | Sujet | Statut |
|---|---|---|
| 24 | **Protection de `main`** : ruleset actif (PR obligatoire, `test` et `e2e` requis, pas de force push, personne n'est exempté). | fait |
| 25 | **Corrigés en cours de route** : contraste de « Dans les temps », test du mode sans spoiler instable, tests recopiant les noms de sagas. | fait |
| 26 | **Couleurs en jetons** (audit « Design » du 24/11/2026) : blanc sur le rouge et médailles passés en jetons, `tests/couleurs.test.js` refuse une couleur en dur. À vérifier sur le S26 : médailles et pastilles rouges identiques à avant. | fait |
| 27 | **Messages d'erreur de l'import** (revue « Design » du 24/11/2026) : forme « constat : action » ; `store.test.js` l'exige. À vérifier sur le S26 : importer un fichier qui n'est pas une sauvegarde. | fait |
| 28 | **Signature AM.31** (règle commune « Interface », 25/11/2026) : À propos se termine par le logo AM.31 (rouge de l'appli), « Fait par AntoniMan31/Claude Code » et « version … · jj/mm/aaaa » ; le déploiement écrit le commit et la date du build. Double appui sur le logo : bleu d'origine, puis retour. À vérifier sur le S26 après la mise en ligne : le bas d'À propos, les trois thèmes. | fait |

## Non audité

Vrais iPhone et Android, lecteurs d'écran, Lighthouse, exactitude des dates et durées des films contre TMDB (seules les séries ont été comparées à TVmaze).

## Ordre retenu

1, puis 2 et 3 ensemble, puis 5, 6 et 7 ; terminé (PR #63 à #68), puis 8 à 11 (PR #69). Puis 13 et 16 (PR #71) et les personnages (PR #70). Restent les points 12, 14, 15, 17 à 23.
