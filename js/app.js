import { FILTER_DEFAULTS, countedTitles, releasedView, sortTitles, stepId, withVersions } from './logic.js?v=__BUILD__';
import { clearCorruptCopy, corruptCopy, exportState, importState, isTitleSeen, loadStateWithReport, markUntil, pendingUntil, saveState, setPhaseSeen, setSkip, setTitleIgnored, setTitleVersion, setTitleSeen, toggleUnit } from './store.js?v=__BUILD__';
import { exportPrefs, importedPrefs, loadView, saveView } from './prefs.js?v=__BUILD__';
import { dispatchSync, isDone, latestRun, loadToken, runLabel, saveToken } from './github.js?v=__BUILD__';
import { addDays, SNOOZE_DAYS } from './backup.js?v=__BUILD__';
import { categoryLabel, effectiveIgnored } from './categories.js?v=__BUILD__';
import { $, h, icon, today } from './ui/dom.js?v=__BUILD__';
import { renderDetail, renderDetailEmpty } from './ui/detail.js?v=__BUILD__';
import { backdropImg } from './ui/parts.js?v=__BUILD__';
import { closeSheet, openSheet, refreshSheet, setupSheet, sheetKind } from './ui/sheet.js?v=__BUILD__';
import { attachPageSwipe } from './ui/swipe.js?v=__BUILD__';
import { renderWelcomeSheet } from './ui/welcome.js?v=__BUILD__';
import { achievementInput, renderAchievementSheet, renderProgression, showAchievementsTab } from './ui/progression.js?v=__BUILD__';
import { evaluate, LEVEL_LABELS, mergeUnlocked } from './achievements.js?v=__BUILD__';
import { renderBackupSheet, renderEraseSheet, renderReglages, renderResetAchievementsSheet } from './ui/reglages.js?v=__BUILD__';
import { renderFiltersSheet, renderItemMenu, renderVoir, setupVoir } from './ui/voir.js?v=__BUILD__';
import { versionTexte } from './mention.js?v=__BUILD__';

// Remplacé par l'identifiant du commit au déploiement (contourne le cache de 10 min de GitHub Pages): voir .github/workflows/pages.yml
const BUILD = '__BUILD__';
// Heure du build, écrite par le déploiement comme __BUILD__ : la date de Réglages › À propos.
const BUILD_DATE = '__BUILD_DATE__';

const storage = (() => {
  try {
    return window.localStorage;
  } catch {
    return null;
  }
})();

const ROUTES = ['voir', 'progression', 'reglages'];
const ROUTE_TITLES = { voir: 'À voir', progression: 'Progression', reglages: 'Réglages' };
const expandedQuery = window.matchMedia('(min-width: 840px)');
const isExpanded = () => expandedQuery.matches;

const loaded = loadStateWithReport(storage);
const ctx = {
  rawTitles: [], // catalogue tel que dans data/mcu.json
  sagas: [], // data/sagas.json : { id, name }
  allTitles: [], // catalogue complet (fiches, épisodes à venir), versions choisies appliquées
  titles: [], // catalogue « sorti » à la date du jour : tout ce qui se compte (voir releasedView)
  ignoredMap: {}, // titres ignorés (explicitement ou par catégorie) : { id: true }
  counted: [],
  byId: new Map(), // titres complets
  availById: new Map(), // titres sortis
  state: loaded.state,
  recovery: loaded.report, // null, ou { kind, saved, dropped? } si les données enregistrées n'ont pas pu être lues telles quelles
  view: loadView(storage),
  filters: { tab: 'all', query: '', phase: null, ...FILTER_DEFAULTS },
  selectedId: null,
  sheetDetailId: null,
  route: 'voir',
  pendingImport: null,
  pendingPrefs: null, // réglages du fichier à importer, appliqués avec la progression
  backupError: '',
  persisted: null,
  versionSignature: versionTexte(BUILD.startsWith('__') ? 'locale' : BUILD, BUILD_DATE.startsWith('__') ? '' : BUILD_DATE),
};

let storageFailed = false;
let persistAsked = false;
// Historique des actions annulables (en mémoire, jusqu'au rechargement) : { before: état d'avant, label }
const HISTORY_MAX = 20;
const history = [];
let snackTimer = null;
let snackPaused = false;

/* ---------- Thème ---------- */
function applyTheme() {
  const root = document.documentElement;
  const { theme, oled } = ctx.view;
  delete root.dataset.theme;
  delete root.dataset.oled;
  if (theme === 'light') root.dataset.theme = 'light';
  else if (theme === 'dark') root.dataset.theme = oled ? 'oled' : 'dark';
  else if (oled) root.dataset.oled = ''; // Auto : le CSS applique le noir OLED seulement quand le système est sombre
  const bg = getComputedStyle(root).getPropertyValue('--bg').trim();
  if (bg) document.querySelector('meta[name="theme-color"]')?.setAttribute('content', bg);
}

// Bouton du bandeau : Auto, puis Clair, puis Sombre, puis retour à Auto. L'icône montre le mode actuel.
const THEME_CYCLE = ['auto', 'light', 'dark'];
const THEME_INFO = { auto: ['contrast', 'Auto'], light: ['light-mode', 'Clair'], dark: ['dark-mode', 'Sombre'] };
function renderThemeToggle() {
  const [iconName, label] = THEME_INFO[ctx.view.theme] ?? THEME_INFO.auto;
  const next = THEME_INFO[THEME_CYCLE[(THEME_CYCLE.indexOf(ctx.view.theme) + 1) % THEME_CYCLE.length]][1];
  const btn = $('theme-toggle');
  btn.setAttribute('aria-label', `Thème : ${label}. Passer à ${next}`);
  btn.title = `Thème : ${label}`;
  btn.firstElementChild.replaceChildren(icon(iconName));
}

/* ---------- Stockage durable ---------- */
// Demande au navigateur de ne pas effacer les données du site (une fois par session, dès la première coche)
function requestPersistence() {
  if (persistAsked || !navigator.storage?.persist || !Object.keys(ctx.state.seen).length) return;
  persistAsked = true;
  navigator.storage.persist().then((ok) => {
    ctx.persisted = ok;
    if (ctx.route === 'reglages') render({ detail: false });
  }).catch(() => {});
}

// Toute écriture passe ici. Le message reste tant que l'écriture échoue et part dès qu'elle repasse : dit une seule fois par session, il
// pouvait être recouvert par un autre et les pertes suivantes ne se voyaient plus.
function reportStorage(ok) {
  if (!ok) showMessage('Stockage inaccessible, rien n\'est conservé : exporte ta progression dans Réglages.', true);
  else if (storageFailed) showMessage('');
  storageFailed = !ok;
}

/* ---------- Message d'erreur global et snackbar ---------- */
function showMessage(text, isError = false) {
  const el = $('message');
  el.textContent = text;
  el.className = isError ? 'error' : '';
  el.hidden = !text;
}

function hideSnackbar() {
  clearTimeout(snackTimer);
  $('snackbar').hidden = true;
}

function armSnackbar() {
  clearTimeout(snackTimer);
  snackTimer = setTimeout(() => {
    if (snackPaused) armSnackbar();
    else hideSnackbar();
  }, 10000);
}

function showSnackbar(text, action) {
  $('snackbar-text').textContent = text;
  $('snackbar-action').hidden = !action;
  $('snackbar').hidden = false;
  armSnackbar();
}

/* ---------- Synchronisation du catalogue ---------- */
let syncPolling = 0;
const setSyncStatus = (text, url = null) => {
  const el = $('sync-status');
  if (!el) return;
  el.replaceChildren(text, ...(url ? [' ', h('a', { href: url, target: '_blank', rel: 'noopener', text: 'Voir le journal' })] : []));
};
ctx.hasGithubToken = () => loadToken(storage) !== null;
// Une écriture du stockage peut échouer (navigation privée, quota) : on le dit au lieu de faire comme si (audit n° 23).
ctx.saveGithubToken = (token) => {
  const ok = saveToken(storage, token);
  if (ok) render({ detail: false });
  return ok;
};
ctx.forgetGithubToken = () => {
  if (!saveToken(storage, null)) return showSnackbar('Jeton non retiré : stockage de l\'appareil inaccessible.', false);
  syncPolling += 1;
  render({ detail: false });
};
ctx.runSync = async () => {
  const token = loadToken(storage);
  if (!token) return;
  const since = Date.now();
  const mine = (syncPolling += 1);
  setSyncStatus('Envoi de la demande à GitHub…');
  const sent = await dispatchSync(token);
  if (!sent.ok) return setSyncStatus(sent.message);
  setSyncStatus(runLabel(null));
  // GitHub met quelques secondes à créer le lancement : on interroge toutes les 6 s, pendant 5 minutes au plus
  for (let i = 0; i < 50 && syncPolling === mine; i += 1) {
    await new Promise((r) => setTimeout(r, ctx.syncPollMs ?? 6000));
    if (syncPolling !== mine) return;
    const run = await latestRun(token, since);
    if (run) setSyncStatus(runLabel(run), isDone(run) ? run.url : null);
    if (isDone(run)) return;
  }
};

/* ---------- Succès ---------- */
let achvTimer = null;
function hideAchievementToast() {
  clearTimeout(achvTimer);
  $('achv-toast').hidden = true;
}

// Recalcule les succès après un changement d'état ou de réglage ; annonce les nouveaux paliers (rien au tout premier calcul)
function checkAchievements() {
  if (!ctx.counted.length) return;
  const { next, unlocked, changed } = mergeUnlocked(ctx.view.achv, evaluate(achievementInput(ctx)), today());
  if (changed) {
    ctx.view.achv = next;
    reportStorage(saveView(storage, ctx.view));
  }
  if (!unlocked.length) return;
  // Un grand succès (palier or, saga, objectif…) mérite une feuille, sauf si une autre feuille est déjà ouverte : alors le bandeau
  if (!sheetKind() && unlocked.some((u) => u.big)) showAchievementSheet(unlocked);
  else showAchievementToast(unlocked);
}

function showAchievementToast(unlocked) {
  const best = unlocked.reduce((top, u) => (u.level > top.level ? u : top), unlocked[0]);
  const label = (u) => (u.single ? u.name : `${u.name} (${LEVEL_LABELS[u.level].toLowerCase()})`);
  const medal = $('achv-medal');
  medal.className = `medal l${best.single ? 3 : best.level}`;
  medal.replaceChildren(best.single ? icon('check') : String(best.level));
  if (unlocked.length === 1) {
    $('achv-kicker').textContent = best.single ? 'Succès débloqué' : `Succès débloqué · ${LEVEL_LABELS[best.level]}`;
    $('achv-name').textContent = best.name;
  } else {
    $('achv-kicker').textContent = `${unlocked.length} succès débloqués`;
    $('achv-name').textContent = `${unlocked.slice(0, 2).map(label).join(', ')}${unlocked.length > 2 ? '…' : ''}`;
  }
  const toast = $('achv-toast');
  toast.hidden = false;
  toast.classList.remove('run');
  void toast.offsetWidth; // relance le filet qui montre le temps restant
  toast.classList.add('run');
  clearTimeout(achvTimer);
  achvTimer = setTimeout(hideAchievementToast, 9000);
}

function showAchievementSheet(unlocked) {
  hideAchievementToast();
  openSheet({ title: 'Succès débloqué', kind: 'achv', render: (body) => renderAchievementSheet(body, ctx, unlocked) });
}

// Ouvre l'onglet Succès (bouton « Voir » du bandeau ou de la feuille)
ctx.openAchievements = () => {
  hideAchievementToast();
  closeSheet();
  showAchievementsTab();
  if (ctx.route === 'progression') render({ detail: false });
  else location.hash = '#progression';
};

/* ---------- Rendu ---------- */
function renderDetailPane() {
  const pane = $('detail-pane');
  if (!isExpanded()) {
    pane.replaceChildren();
    return;
  }
  if (ctx.selectedId) renderDetail(pane, ctx, ctx.selectedId, { showTitle: true });
  else renderDetailEmpty(pane);
}

function render({ detail = true } = {}) {
  ctx.allTitles = withVersions(ctx.rawTitles, ctx.state.versions);
  ctx.byId = new Map(ctx.allTitles.map((t) => [t.id, t]));
  ctx.titles = releasedView(ctx.allTitles, today());
  ctx.availById = new Map(ctx.titles.map((t) => [t.id, t]));
  ctx.ignoredMap = effectiveIgnored(ctx.state, ctx.allTitles);
  ctx.counted = countedTitles(ctx.titles, ctx.ignoredMap);
  document.querySelectorAll('.nav-item').forEach((a) => {
    if (a.dataset.route === ctx.route) a.setAttribute('aria-current', 'page');
    else a.removeAttribute('aria-current');
  });
  ROUTES.forEach((r) => { $(`screen-${r}`).hidden = r !== ctx.route; });
  renderThemeToggle();
  document.title = `${ROUTE_TITLES[ctx.route]} · Chrono-MCU`;
  if (ctx.route === 'voir') renderVoir(ctx);
  else if (ctx.route === 'progression') renderProgression(ctx);
  else renderReglages(ctx);
  if (detail) renderDetailPane();
}
ctx.render = render;

/* ---------- Mises à jour de l'état ---------- */
function update(next, label = null, { detail = true } = {}) {
  const before = ctx.state;
  ctx.state = next;
  reportStorage(saveState(storage, ctx.state));
  if (label && next !== before) {
    history.push({ before, label });
    if (history.length > HISTORY_MAX) history.shift();
    showSnackbar(label, true);
  } else if (!label) hideSnackbar();
  render({ detail });
  checkAchievements();
  if (detail) refreshSheet();
  requestPersistence();
}
ctx.update = update;

// Annule la dernière action de l'historique (la même que le bouton de la snackbar, ou celle de Réglages)
ctx.undoLast = () => {
  const entry = history.pop();
  if (!entry) return;
  hideSnackbar();
  update(entry.before);
};
ctx.historyInfo = () => ({ count: history.length, last: history.at(-1)?.label ?? null });

// Retour tactile à la coche : petite vibration (si l'appareil la permet) et animation du rond, sauf réglage coupé
ctx.feedback = (key) => {
  if (!ctx.view.feedback) return;
  navigator.vibrate?.(12);
  const el = document.querySelector(`[data-fk="${CSS.escape(key)}"]`)?.closest('.cb');
  if (!el) return;
  el.classList.remove('pop');
  void el.offsetWidth;
  el.classList.add('pop');
};

ctx.toggleTitle = (full) => {
  const t = ctx.availById.get(full.id) ?? full; // seuls les épisodes sortis se cochent
  const seen = isTitleSeen(ctx.state, t);
  update(setTitleSeen(ctx.state, t, !seen, today()), `${seen ? 'Décoché' : 'Coché'} : ${t.title}`);
  if (!seen) ctx.feedback(`cb:${t.id}`);
};
ctx.toggleEpisode = (t, e, seen) => {
  update(toggleUnit(ctx.state, `${t.id}/${e.n}`, today()), `${seen ? 'Décoché' : 'Coché'} : ${t.title} ép. ${e.n}`);
  if (!seen) ctx.feedback(`ep:${t.id}/${e.n}`);
};
ctx.toggleUnit = (unit, label) => update(toggleUnit(ctx.state, unit.key, today()), `Vu : ${label}`);
ctx.togglePhase = (phase, all) =>
  update(setPhaseSeen(ctx.state, sortTitles(ctx.counted, ctx.state.order), phase, !all, today()), `${all ? 'Décoché' : 'Coché'} : phase ${phase}`);
// Rattrapage : tout marquer comme vu jusqu'à ce titre (inclus), dans l'ordre actif
ctx.pendingUntilCount = (t) => new Set(pendingUntil(ctx.state, ctx.titles, t.id).map((u) => u.titleId)).size;
ctx.markUntil = (t) => {
  const count = ctx.pendingUntilCount(t);
  update(markUntil(ctx.state, ctx.titles, t.id, today()), `${count} titre${count > 1 ? 's' : ''} marqué${count > 1 ? 's' : ''} comme vu${count > 1 ? 's' : ''}`);
};
ctx.toggleIgnore = (t) => {
  const ignored = Boolean(ctx.ignoredMap[t.id]);
  update(setTitleIgnored(ctx.state, t, !ignored), `${ignored ? 'Réintégré' : 'Ignoré'} : ${t.title}`);
};
ctx.setVersion = (title, versionId) => {
  const v = title.versions?.find((x) => x.id === versionId);
  update(setTitleVersion(ctx.state, title.id, versionId), `${title.title} : version ${v ? v.label : 'd\'origine'}`);
};
ctx.setSkip = (id, skipped) => update(setSkip(ctx.state, id, skipped, ctx.allTitles), `${categoryLabel(id, ctx.sagas, ctx.allTitles)} : ${skipped ? 'non suivi' : 'suivi'}`);
ctx.setFilter = (patch) => {
  Object.assign(ctx.filters, patch);
  render();
  refreshSheet();
};
ctx.setView = (patch) => {
  Object.assign(ctx.view, patch);
  reportStorage(saveView(storage, ctx.view));
  if ('theme' in patch || 'oled' in patch) applyTheme();
  render();
  if ('spoilerFree' in patch || 'goalDate' in patch) checkAchievements();
  refreshSheet();
};
ctx.markBackedUp = () => ctx.setView({ lastBackup: { day: today(), seenCount: Object.keys(ctx.state.seen).length }, nudgeUntil: null });
ctx.snoozeNudge = () => ctx.setView({ nudgeUntil: addDays(today(), SNOOZE_DAYS) });
ctx.toggleCollapse = (phase) => {
  const set = new Set(ctx.view.collapsedPhases);
  if (!set.delete(phase)) set.add(phase);
  ctx.setView({ collapsedPhases: [...set] });
};

/* ---------- Feuilles et fiche ---------- */
ctx.closeSheet = closeSheet;

ctx.openDetail = (id, opener = null) => {
  const t = ctx.byId.get(id);
  if (!t) return;
  if (isExpanded()) {
    ctx.selectedId = id;
    ctx.sheetDetailId = null;
    closeSheet();
    render();
    return;
  }
  ctx.sheetDetailId = id;
  openSheet({
    title: t.title, kind: 'detail', opener: opener ?? document.activeElement,
    hero: backdropImg(t, ctx.view), // mode sans spoiler : renderDetail la floute tant qu'elle n'est pas révélée
    render: (body) => renderDetail(body, ctx, id, { showTitle: false, showPoster: false }),
    onClose: () => {
      ctx.sheetDetailId = null;
      // Venu de « Prochain à voir » : la ligne se met en évidence quand la fiche se referme
      if (ctx.flashOnClose) {
        const id2 = ctx.flashOnClose;
        ctx.flashOnClose = null;
        const row2 = document.querySelector(`#list [data-fk="open:${id2}"]`)?.closest('li');
        row2?.scrollIntoView({ block: 'nearest' });
        flashRow(row2);
      }
    },
  });
};

/* ---------- « Prochain à voir » : aller à la ligne, ouvrir la fiche ---------- */
const reducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

// Mise en évidence brève (halo qui s'éteint ; anneau fixe si l'animation est réduite)
function flashRow(li) {
  if (!li) return;
  li.classList.add('flash');
  setTimeout(() => li.classList.remove('flash'), 1600);
}

ctx.goToNext = (unit, opener) => {
  const id = unit.titleId;
  const t = ctx.byId.get(id);
  if (!t) return;
  // On retire ce qui cacherait la ligne : recherche et onglet Films / Séries ; un groupe de phase replié est déplié
  ctx.filters.query = '';
  $('search').value = '';
  ctx.filters.tab = 'all';
  if (ctx.view.collapsedPhases.includes(t.phase) && ctx.view.groupByPhase && ctx.state.order !== 'chrono') ctx.toggleCollapse(t.phase);
  render();
  const row = () => document.querySelector(`#list [data-fk="open:${id}"]`)?.closest('li');
  row()?.scrollIntoView({ block: 'center', behavior: isExpanded() && !reducedMotion() ? 'smooth' : 'auto' });
  ctx.openDetail(id, row()?.querySelector('[data-fk^="open:"]') ?? opener);
  if (isExpanded()) flashRow(row());
  else ctx.flashOnClose = id;
  // Épisode : la fiche défile jusqu'à lui et le met en évidence
  if (unit.kind === 'episode') {
    const ep = document.querySelector(`[data-fk="ep:${id}/${unit.n}"]`)?.closest('li');
    ep?.scrollIntoView({ block: 'center' });
    flashRow(ep);
  }
};
// Fiche suivante (+1) ou précédente (-1) dans la liste affichée ; au bout de la liste, un petit rebond
ctx.stepDetail = (dir, focusKey = null) => {
  const current = isExpanded() ? ctx.selectedId : ctx.sheetDetailId;
  const target = stepId(ctx.navIds ?? [], current, dir);
  const zone = () => (isExpanded() ? $('detail-pane') : $('sheet-body'));
  const animate = (cls) => {
    const el = zone().querySelector('.detail');
    if (!el) return;
    el.classList.add(cls);
    setTimeout(() => el.classList.remove(cls), 400);
  };
  if (!target) return animate(dir > 0 ? 'bounce-next' : 'bounce-prev');
  if (isExpanded()) {
    ctx.selectedId = target;
    render();
    document.querySelector(`#list [data-fk="open:${target}"]`)?.closest('li')?.scrollIntoView({ block: 'nearest' });
  } else {
    ctx.flashOnClose = target;
    ctx.openDetail(target);
  }
  zone().scrollTop = 0;
  animate(dir > 0 ? 'slide-next' : 'slide-prev');
  if (focusKey) document.querySelector(`[data-fk="${focusKey}"]:not(:disabled)`)?.focus({ preventScroll: true });
};
ctx.openItemMenu = (id, opener) => openSheet({ title: ctx.byId.get(id).title, kind: 'menu', opener, render: (body) => renderItemMenu(body, ctx, id) });
ctx.openFilters = (opener) => openSheet({ title: 'Filtres', kind: 'filters', opener, render: (body) => renderFiltersSheet(body, ctx) });
ctx.openBackup = (opener) => {
  ctx.backupError = '';
  ctx.pendingImport = null;
  openSheet({ title: 'Sauvegarde et restauration', kind: 'backup', opener, render: (body) => renderBackupSheet(body, ctx), onClose: () => { ctx.pendingImport = null; ctx.backupError = ''; } });
};

/* ---------- Export / import ---------- */
ctx.hasCorruptCopy = () => corruptCopy(storage) !== null;
ctx.downloadCorruptCopy = () => {
  const raw = corruptCopy(storage);
  if (raw === null) return;
  const url = URL.createObjectURL(new Blob([raw], { type: 'application/json' }));
  const a = h('a', { href: url, download: `chrono-mcu-donnees-illisibles-${today()}.json` });
  document.body.append(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
};
ctx.deleteCorruptCopy = () => {
  clearCorruptCopy(storage);
  ctx.recovery = null;
  render({ detail: false });
  showSnackbar('Copie supprimée', false);
};
ctx.dismissRecovery = () => {
  ctx.recovery = null;
  render({ detail: false });
};
ctx.exportProgress = () => {
  const url = URL.createObjectURL(new Blob([exportState(ctx.state, exportPrefs(ctx.view))], { type: 'application/json' }));
  const a = h('a', { href: url, download: `chrono-mcu-${today()}.json` });
  document.body.append(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
  ctx.markBackedUp();
  closeSheet();
  showSnackbar('Progression exportée', false);
};
ctx.openWelcome = (opener) => openSheet({
  title: 'Bienvenue', kind: 'welcome', opener, render: (body) => renderWelcomeSheet(body, ctx),
  onClose: () => { if (!ctx.view.welcomed) ctx.setView({ welcomed: true }); },
});
ctx.openResetAchievements = (opener) => openSheet({ title: 'Réinitialiser les succès', kind: 'reset-achv', opener, render: (body) => renderResetAchievementsSheet(body, ctx) });
// Repart de zéro : les médailles enregistrées sont effacées puis recalculées d'après la progression actuelle (et annoncées de nouveau)
ctx.resetAchievements = () => {
  closeSheet();
  ctx.view.achv = {};
  reportStorage(saveView(storage, ctx.view));
  render({ detail: false });
  checkAchievements();
};
ctx.openErase = (opener) => openSheet({ title: 'Effacer ma progression', kind: 'erase', opener, render: (body) => renderEraseSheet(body, ctx) });
ctx.eraseProgress = () => {
  const before = ctx.state;
  ctx.exportProgress(); // télécharge la sauvegarde, ferme la feuille
  // On n'efface que l'avancement : coches, rattrapage, dernière coche et versions regardées (le reste est un choix de suivi)
  update({ ...before, seen: {}, catchUp: {}, lastSeenKey: null, versions: {} }, 'Progression effacée');
};
ctx.chooseImportFile = () => $('import-file').click();
ctx.cancelImport = () => {
  ctx.pendingImport = null;
  refreshSheet();
};
ctx.confirmImport = () => {
  const next = ctx.pendingImport;
  const prefs = importedPrefs(ctx.view, ctx.pendingPrefs);
  ctx.pendingImport = null;
  ctx.pendingPrefs = null;
  closeSheet();
  update(next, 'Progression importée');
  if (Object.keys(prefs).length) ctx.setView(prefs);
  ctx.markBackedUp();
};

/* ---------- Navigation ---------- */
function routeFromHash() {
  const r = location.hash.replace('#', '');
  return ROUTES.includes(r) ? r : 'voir';
}

function onRouteChange() {
  ctx.route = routeFromHash();
  closeSheet();
  render();
  window.scrollTo(0, 0);
  $(`h-${ctx.route}`).focus({ preventScroll: true });
}

/* ---------- Démarrage ---------- */
async function main() {
  setupSheet();
  try {
    const [res, sagasRes] = await Promise.all([fetch('data/mcu.json?v=__BUILD__'), fetch('data/sagas.json?v=__BUILD__')]);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    if (!sagasRes.ok) throw new Error(`HTTP ${sagasRes.status} (sagas)`);
    ctx.rawTitles = await res.json();
    ctx.sagas = await sagasRes.json();
    ctx.allTitles = withVersions(ctx.rawTitles, ctx.state.versions);
    ctx.titles = ctx.allTitles;
  } catch (e) {
    console.error('Catalogue indisponible :', e);
    $('theme-toggle').hidden = true; // sans catalogue, le bouton n'est pas branché : on ne montre pas une commande muette
    showMessage('Catalogue non chargé : vérifie ta connexion, puis recharge la page.', true);
    return;
  }
  ctx.byId = new Map(ctx.allTitles.map((t) => [t.id, t]));
  ctx.route = routeFromHash();

  setupVoir(ctx);
  // Le logo ramène en haut de la liste : depuis un autre écran, on y revient d'abord ; la recherche et les filtres restent tels quels
  $('logo-btn').addEventListener('click', () => {
    if (ctx.route !== 'voir') location.hash = '#voir';
    else window.scrollTo({ top: 0, behavior: reducedMotion() ? 'auto' : 'smooth' });
  });
  $('theme-toggle').addEventListener('click', () => {
    const next = THEME_CYCLE[(THEME_CYCLE.indexOf(ctx.view.theme) + 1) % THEME_CYCLE.length];
    ctx.setView({ theme: next });
    $('theme-status').textContent = `Thème : ${THEME_INFO[next][1]}`;
  });
  attachPageSwipe($('sheet-hero'), (dir) => { if (sheetKind() === 'detail') ctx.stepDetail(dir); });
  // Flèches gauche / droite : fiche précédente / suivante (sauf dans un champ, un onglet ou un choix où elles ont déjà un rôle)
  document.addEventListener('keydown', (e) => {
    if (e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey || e.shiftKey || (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight')) return;
    if (e.target instanceof Element && e.target.closest('input, textarea, select, [role="tab"], [role="tablist"]')) return;
    const open = sheetKind() === 'detail' || (isExpanded() && ctx.selectedId && ctx.route === 'voir' && !sheetKind());
    if (!open) return;
    e.preventDefault();
    ctx.stepDetail(e.key === 'ArrowRight' ? 1 : -1);
  });
  $('achv-view').addEventListener('click', () => ctx.openAchievements());
  $('snackbar-action').addEventListener('click', () => ctx.undoLast());
  const snack = $('snackbar');
  snack.addEventListener('pointerenter', () => { snackPaused = true; });
  snack.addEventListener('pointerleave', () => { snackPaused = false; });
  snack.addEventListener('focusin', () => { snackPaused = true; });
  snack.addEventListener('focusout', () => { snackPaused = false; });

  $('import-file').addEventListener('change', async (e) => {
    const file = e.target.files[0];
    e.target.value = '';
    if (!file) return;
    const result = importState(await file.text());
    ctx.backupError = result.ok ? '' : result.error;
    ctx.pendingImport = result.ok ? result.state : null;
    ctx.pendingPrefs = result.ok ? result.prefs : null;
    refreshSheet();
  });

  window.addEventListener('hashchange', onRouteChange);
  // Onglet resté ouvert d'un jour à l'autre : les sorties du jour doivent apparaître au retour
  let renderedDay = today();
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible' && today() !== renderedDay) {
      renderedDay = today();
      render();
    }
  });
  expandedQuery.addEventListener?.('change', () => {
    if (isExpanded() && sheetKind() === 'detail') {
      ctx.selectedId = ctx.sheetDetailId;
      closeSheet();
    }
    if (!isExpanded()) ctx.selectedId = null;
    render();
  });
  window.matchMedia?.('(prefers-color-scheme: light)').addEventListener?.('change', () => ctx.view.theme === 'auto' && applyTheme());

  navigator.storage?.persisted?.().then((ok) => { ctx.persisted = ok; }).catch(() => {});
  applyTheme();
  render();
  checkAchievements();
  // Accueil : une seule fois, et seulement si rien n'est encore coché (sinon on le considère comme déjà vu)
  if (!ctx.view.welcomed) {
    if (Object.keys(ctx.state.seen).length) ctx.setView({ welcomed: true });
    else ctx.openWelcome(null);
  }
  // Hors-ligne : seulement sur un build déployé (sw.js porte alors un identifiant de version)
  if ('serviceWorker' in navigator && !BUILD.startsWith('__')) {
    // Un nouveau worker prend la main dès qu'il est prêt, mais cette page garde son ancien code : on propose de la recharger.
    // Pas d'annonce à la toute première installation (aucun worker ne contrôlait la page).
    const hadController = Boolean(navigator.serviceWorker.controller);
    navigator.serviceWorker.addEventListener('controllerchange', () => { if (hadController) $('update-toast').hidden = false; });
    navigator.serviceWorker.register('sw.js').catch(() => {});
  }
  $('update-reload').addEventListener('click', () => location.reload());
  $('update-later').addEventListener('click', () => { $('update-toast').hidden = true; });
  document.getElementById('app')?.setAttribute('data-ready', 'true');
  document.body.dataset.ready = 'true';
}

main();
