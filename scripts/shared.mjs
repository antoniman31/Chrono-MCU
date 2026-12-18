// Ordre des clés de data/mcu.json, partagé par les scripts qui réécrivent le fichier (un seul endroit à modifier quand un champ apparaît).
export const KEY_ORDER = [
  'id', 'title', 'type', 'phase', 'saga', 'releaseDate', 'releaseDateFr', 'disneyPlusDateFr', 'disneyPlusEstimateFr', 'chronoOrder', 'runtimeMin', 'ageRating', 'postCredits', 'versions',
  'upcoming', 'altUniverse', 'heroes', 'tmdbId', 'tvmazeId', 'poster', 'backdrop', 'overview', 'verified', 'episodes',
];
export const EPISODE_KEY_ORDER = ['n', 'title', 'titleFr', 'airDate', 'runtimeMin'];

const pick = (obj, order) => Object.fromEntries(order.filter((k) => k in obj).map((k) => [k, obj[k]]));

export function orderTitle(t) {
  const ordered = pick(t, KEY_ORDER);
  if (t.episodes) ordered.episodes = t.episodes.map((e) => pick(e, EPISODE_KEY_ORDER));
  return ordered;
}

// Classifications françaises connues, de la plus clémente à la plus stricte
export const AGE_RATINGS = ['TP', '10', '12', '16', '18'];

// TMDB peut donner plusieurs classifications pour un même titre (« 12 » et « TP » : ressortie, plateforme) : on garde la plus stricte
export const strictestAge = (ratings) => (ratings ?? []).filter((r) => AGE_RATINGS.includes(r)).sort((a, b) => AGE_RATINGS.indexOf(b) - AGE_RATINGS.indexOf(a))[0] ?? null;
