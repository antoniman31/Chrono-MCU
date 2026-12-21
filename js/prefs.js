export const VIEW_KEY = 'chrono-mcu:view';
export const THEMES = ['auto', 'light', 'dark'];
export const NUDGE_CHOICES = [7, 14, 30, 0]; // jours avant le rappel de sauvegarde ; 0 = jamais
export const DEFAULT_GOAL = '2027-12-17'; // sortie annoncée d'Avengers : Secret Wars (Doomsday, sorti le 18/12/2026, est échu)

const isDay = (s) => typeof s === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(s) && !Number.isNaN(Date.parse(`${s}T00:00:00Z`));

function normalizeAchv(saved) {
  if (saved == null || typeof saved !== 'object' || Array.isArray(saved)) return undefined;
  const out = {};
  for (const [id, v] of Object.entries(saved)) {
    if (Number.isInteger(v?.level) && v.level >= 1 && v.level <= 3) out[id] = { level: v.level, date: isDay(v.date) ? v.date : null };
  }
  return out;
}

export function normalizeView(saved) {
  const view = {
    groupByPhase: saved?.groupByPhase !== false,
    showPosters: saved?.showPosters !== false,
    collapsedPhases: Array.isArray(saved?.collapsedPhases) ? saved.collapsedPhases.filter(Number.isInteger) : [],
    // Anciennes sauvegardes : le thème « oled » est devenu « sombre » + noir OLED
    theme: saved?.theme === 'oled' ? 'dark' : THEMES.includes(saved?.theme) ? saved.theme : 'auto',
    oled: saved?.oled === true || saved?.theme === 'oled',
    // Dernière sauvegarde (export ou import) et report du rappel : propres à cet appareil, jamais exportés
    lastBackup: isDay(saved?.lastBackup?.day) && Number.isInteger(saved.lastBackup.seenCount) && saved.lastBackup.seenCount >= 0
      ? { day: saved.lastBackup.day, seenCount: saved.lastBackup.seenCount }
      : null,
    nudgeUntil: isDay(saved?.nudgeUntil) ? saved.nudgeUntil : null,
    nudgeDays: NUDGE_CHOICES.includes(saved?.nudgeDays) ? saved.nudgeDays : 30,
    // Mode sans spoiler : masque résumé, image paysage et titres d'épisodes de ce qui n'est pas encore commencé
    spoilerFree: saved?.spoilerFree === true,
    // Succès cachés : masqués (nom et description) tant qu'ils ne sont pas obtenus ; un bouton les montre le temps de la visite
    hideSecrets: saved?.hideSecrets !== false,
    // Retour tactile à la coche (vibration + petite animation) ; accueil déjà vu ou ignoré
    feedback: saved?.feedback !== false,
    welcomed: saved?.welcomed === true,
    // Date cible de l'objectif : Secret Wars tant que rien n'est enregistré ; null = objectif retiré par l'utilisateur
    goalDate: saved && 'goalDate' in saved ? (isDay(saved.goalDate) ? saved.goalDate : null) : DEFAULT_GOAL,
  };
  // Succès débloqués : { id: { level 1 à 3, date } } ; absent = jamais calculé (le premier calcul est silencieux), propre à cet appareil
  const achv = normalizeAchv(saved?.achv);
  if (achv) view.achv = achv;
  return view;
}

// Réglages qui voyagent avec la sauvegarde ; le reste (dernière sauvegarde, report du rappel, accueil vu, phases repliées) est propre à l'appareil
const PORTABLE = ['groupByPhase', 'showPosters', 'theme', 'oled', 'spoilerFree', 'hideSecrets', 'feedback', 'nudgeDays', 'goalDate'];

export function exportPrefs(view) {
  const out = Object.fromEntries(PORTABLE.map((k) => [k, view[k]]));
  if (view.achv) out.achv = view.achv;
  return out;
}

// Réglages d'un fichier de sauvegarde, validés comme ceux du stockage ; un palier de succès déjà obtenu ici n'est jamais perdu
export function importedPrefs(view, saved) {
  if (saved == null || typeof saved !== 'object' || Array.isArray(saved)) return {};
  const clean = normalizeView(Object.fromEntries(PORTABLE.filter((k) => k in saved).map((k) => [k, saved[k]])));
  const patch = Object.fromEntries(PORTABLE.filter((k) => k in saved).map((k) => [k, clean[k]]));
  const incoming = normalizeAchv(saved.achv);
  if (incoming) {
    const merged = { ...view.achv };
    for (const [id, v] of Object.entries(incoming)) if (v.level > (merged[id]?.level ?? 0)) merged[id] = v;
    patch.achv = merged;
  }
  return patch;
}

export function loadView(storage) {
  try {
    return normalizeView(JSON.parse(storage?.getItem(VIEW_KEY)));
  } catch {
    return normalizeView(null);
  }
}

// Dit si l'écriture a réussi : la vue porte aussi les succès obtenus et la date de la dernière sauvegarde, dont la perte doit se voir.
export function saveView(storage, view) {
  try {
    storage.setItem(VIEW_KEY, JSON.stringify(view));
    return true;
  } catch {
    return false;
  }
}
