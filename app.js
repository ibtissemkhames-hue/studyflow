(function () {
'use strict';
/* ================= données ================= */
var KEY = 'sf2_state_v1';
var TYPES = ['lesson', 'qcm', 'annales', 'revision', 'other'];
var OFF = [1, 3, 7, 14, 30, 60], GAP = [1, 2, 4, 7, 14, 28], OFF_FLAG = [1, 2, 4, 7, 14, 30, 60], GAP_FLAG = [1, 1, 2, 3, 7, 14, 28], CAP = Infinity, REST_CAP = Infinity;  /* pas de plafond : chaque révision reste à sa date idéale */
var D = { lang: 'fr', q: 0, cur: '', programs: {}, tasks: [], acts: [], goals: [], off: [], bk: '', since: '', snooze: '' };
var U = { tab: 'home', pm: 'w', pw: '', pmo: '', sel: '' };
var T = {
  fr: { tag: 'Planifier · Réviser · Réussir', sample: '', menuNote: 'Menu', new: 'Nouveau', days: 'jours', before: 'avant l’examen', global: 'Progression globale', lessons: 'Leçons étudiées', qcmLbl: 'QCM résolus', todayCap: 'Aujourd\u2019hui', revLbl: 'Révisions faites', addTimeBtn: 'Temps d’étude', studyToday: 'Temps d\u2019étude', addMin: '+ Ajouter',
    lateSub: 'Voir le plan de rattrapage', today: 'Vos tâches d’aujourd’hui', newCourses: 'Nouveaux cours', reviews: 'Révisions du jour', qcmLate: 'QCM à faire (leçons étudiées)', heavy: 'Jour chargé', fullPlan: 'Voir le plan complet',
    nHome: 'Accueil', nPlan: 'Plan', nRev: 'Révisions', nAct: 'Progrès', nPlus: 'Réglages', qaTitle: 'Accès rapide', aimLbl: 'Mon objectif', seeAll: 'Voir tout', qaPomo: 'Pomodoro', qaPomoS: 'Concentrez-vous', qaCours: 'Mes cours', qaCoursS: 'Étudiez vos leçons', qaQcm: 'QCM', qaQcmS: 'Testez vos acquis', qaStats: 'Mes tâches', qaStatsS: 'Aujourd’hui', again: 'Une autre pensée', addTime: 'Ajouter du temps d’étude' },
  ar: { tag: 'خطّط · راجع · انجح', sample: '', menuNote: 'القائمة', new: 'جديد', days: 'يومًا', before: 'قبل الامتحان', global: 'التقدم العام', lessons: 'الدروس المدروسة', qcmLbl: 'QCM محلولة', todayCap: 'اليوم', revLbl: 'المراجعات المنجزة', addTimeBtn: 'وقت الدراسة', studyToday: 'وقت الدراسة', addMin: '+ إضافة',
    lateSub: 'عرض خطة التعويض', today: 'مهام اليوم', newCourses: 'دروس جديدة', reviews: 'مراجعات اليوم', qcmLate: 'QCM متأخرة (دروس مدروسة)', heavy: 'يوم مزدحم', fullPlan: 'عرض الخطة كاملة',
    nHome: 'الرئيسية', nPlan: 'الخطة', nRev: 'المراجعات', nAct: 'التقدّم', nPlus: 'الإعدادات', qaTitle: 'وصول سريع', aimLbl: 'هدفي', seeAll: 'عرض الكل', qaPomo: 'بومودورو', qaPomoS: 'ركّزي', qaCours: 'دروسي', qaCoursS: 'ادرسي دروسك', qaQcm: 'QCM', qaQcmS: 'اختبري نفسك', qaStats: 'مهامي', qaStatsS: 'اليوم', again: 'عبارة أخرى', addTime: 'إضافة وقت دراسة' }
};
var QUOTES = [
  { fr: 'Chaque petit effort vous rapproche de votre objectif.', ar: 'كل جهد صغير يقرّبك من هدفك.' },
  { fr: 'Un jour à la fois, une leçon à la fois.', ar: 'يومًا بيوم، ودرسًا بدرس.' },
  { fr: 'La régularité vaut mieux que l’intensité.', ar: 'الاستمرارية أهم من الشدّة.' },
  { fr: 'Aujourd’hui, fais simplement ce qui est prévu.', ar: 'اليوم، أنجزي ما هو مخطّط له فقط.' }
];

/* ================= utilitaires ================= */
var ASSET = (function () { try { var l = document.querySelector('.logo'); var u = l ? l.getAttribute('src') : 'assets/logo.webp'; return u.replace(/logo\.webp.*$/, ''); } catch (e) { return 'assets/'; } })();
/* illustration facultative ic-<nom>.webp ; sinon un emoji de remplacement */
function icHtml(name, em) { return '<img class="ic" src="' + ASSET + 'ic-' + name + '.webp" alt="" onerror="this.outerHTML=\'<span class=emj>' + em + '</span>\'">'; }
function fillIcons() { document.querySelectorAll('[data-ic]').forEach(function (e) { if (!e.getAttribute('data-ok')) { e.innerHTML = icHtml(e.getAttribute('data-ic'), e.getAttribute('data-em') || '⭐'); e.setAttribute('data-ok', '1'); } }); }
function $(id) { return document.getElementById(id); }
function ar() { return D.lang === 'ar'; }
function tt(f, a) { return ar() ? a : f; }
function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
function uid() { return Math.random().toString(36).slice(2, 8) + Date.now().toString(36).slice(-4); }
function pad(n) { return String(n).padStart(2, '0'); }
function dstr(x) { return x.getFullYear() + '-' + pad(x.getMonth() + 1) + '-' + pad(x.getDate()); }
function today() { return dstr(new Date()); }
function addDays(d, k) { var x = new Date(d + 'T12:00:00'); x.setDate(x.getDate() + k); return dstr(x); }
function mondayOf(d) { var x = new Date(d + 'T12:00:00'), k = (x.getDay() + 6) % 7; return addDays(d, -k); }
function daysBetween(a, b) { return Math.round((new Date(b + 'T12:00:00') - new Date(a + 'T12:00:00')) / 864e5); }
function loc() { return ar() ? 'ar-DZ-u-nu-latn' : 'fr-FR'; }
function fmt(d, o) { try { return new Date(d + 'T12:00:00').toLocaleDateString(loc(), o); } catch (e) { return d; } }
function fdate(d) { return fmt(d, { day: 'numeric', month: 'short', year: 'numeric' }); }
function fshort(d) { return fmt(d, { day: 'numeric', month: 'short' }); }
function isDate(s) { return /^\d{4}-\d{2}-\d{2}$/.test(String(s || '')); }
function cur() { return D.cur && D.programs[D.cur] ? D.programs[D.cur] : null; }
function allLessons(p) { var a = []; if (p) p.blocs.forEach(function (b) { b.subjects.forEach(function (s) { s.lessons.forEach(function (l) { a.push(l); }); }); }); return a; }
var IDX = { p: null, m: null };
function findLesson(p, id) {
  if (!p) return null;
  if (IDX.p !== p || !IDX.m) {
    var m = {}; for (var i = 0; i < p.blocs.length; i++) for (var j = 0; j < p.blocs[i].subjects.length; j++) { var ls = p.blocs[i].subjects[j].lessons; for (var k = 0; k < ls.length; k++) m[ls[k].id] = { l: ls[k], s: p.blocs[i].subjects[j], b: p.blocs[i], bi: i }; }
    IDX.p = p; IDX.m = m;
  }
  var r = IDX.m[id]; return r || null;
}
function lname(p, id) { var f = findLesson(p, id); return f ? f.l.t : ''; }

/* ================= sauvegarde locale ================= */
var saveWarned = false, noStamp = false;
function save() {
  IDX.m = null;
  try { localStorage.setItem(KEY, JSON.stringify(D)); if (!noStamp) { try { localStorage.setItem(KEY + '_ts', String(Date.now())); } catch (e2) { } } cloudQueue(); return true; }
  catch (e) { if (!saveWarned) { saveWarned = true; toast(tt('Stockage indisponible : exportez régulièrement une sauvegarde.', 'التخزين غير متاح: صدّري نسخة احتياطية باستمرار.')); } return false; }
}
function load() {
  try { var r = localStorage.getItem(KEY); if (r) { var o = JSON.parse(r); if (o && typeof o === 'object') { ['lang', 'q', 'cur', 'programs', 'tasks', 'acts', 'goals', 'off', 'bk', 'since', 'snooze', 'hi', 'hiOff', 'aim', 'aimR', 'aimOff', 'qtOff'].forEach(function (k) { if (o[k] != null) D[k] = o[k]; }); } } } catch (e) { }
  if (D.lang !== 'ar') D.lang = 'fr';
  if (!Array.isArray(D.off)) D.off = [];
  if (!D.since) { D.since = today(); }
  if (typeof D.hi !== 'string') D.hi = ''; D.hiOff = D.hiOff ? 1 : 0;
  if (typeof D.aim !== 'string') D.aim = ''; if (typeof D.aimR !== 'string') D.aimR = ''; D.aimOff = D.aimOff ? 1 : 0; D.qtOff = D.qtOff ? 1 : 0;
}


/* ================= sauvegarde automatique en ligne (db) ================= */
var CL = { lf: {}, meta: null, db: null, uid: '', st: 'off', timer: 0, busy: false, dirty: false, last: '', ok: false };
var CHUNK = 90000, FIELDS = ['lang', 'q', 'cur', 'programs', 'tasks', 'acts', 'goals', 'off', 'bk', 'since', 'snooze', 'hi', 'hiOff', 'aim', 'aimR', 'aimOff', 'qtOff'];
function localTs() { try { return Number(localStorage.getItem(KEY + '_ts')) || 0; } catch (e) { return 0; } }
function cloudNote() {
  var m = { off: tt('Sauvegarde en ligne : non disponible (sauvegarde locale seulement)', 'الحفظ السحابي غير متاح (الحفظ على هذا الجهاز فقط)'), on: tt('Sauvegarde en ligne : activée ☁', 'الحفظ التلقائي مفعّل ☁'), sync: tt('Synchronisation…', 'جارٍ المزامنة…'), err: tt('Sauvegarde en ligne : erreur, nouvel essai plus tard', 'خطأ في الحفظ السحابي، سأعيد المحاولة') };
  return m[CL.st] || '';
}
function cloudQueue() {
  if (!CL.ok) return; CL.dirty = true; clearTimeout(CL.timer); CL.timer = setTimeout(cloudPush, 10000);
}
function cloudCol() { return CL.db.collection('data/users/' + CL.uid); }
async function cloudPush() {
  if (!CL.ok || CL.busy) { if (CL.busy) CL.timer = setTimeout(cloudPush, 3000); return; }
  CL.busy = true; CL.dirty = false; CL.st = 'sync';
  try {
    var meta = CL.meta ? JSON.parse(JSON.stringify(CL.meta)) : { f: {} }, changed = false;
    for (var fi = 0; fi < FIELDS.length; fi++) {
      var f = FIELDS[fi], str = JSON.stringify(D[f] === undefined ? null : D[f]);
      if (CL.lf[f] === str) continue;
      var n = Math.ceil(str.length / CHUNK) || 1;
      for (var i = 0; i < n; i++) await cloudCol().doc('sf_' + f + '_' + i).set({ s: str.slice(i * CHUNK, (i + 1) * CHUNK) });
      meta.f[f] = { n: n, len: str.length }; CL.lf[f] = str; changed = true;
    }
    if (changed || !CL.meta) { meta.ts = localTs() || Date.now(); meta.at = new Date().toISOString(); await cloudCol().doc('sf_meta2').set(meta); CL.meta = meta; }
    CL.st = 'on';
  } catch (e) { CL.st = 'err'; CL.timer = setTimeout(cloudPush, 60000); }
  CL.busy = false; if (CL.dirty) CL.timer = setTimeout(cloudPush, 10000);
}
async function cloudPull() {
  var m = await cloudCol().doc('sf_meta2').get(); if (!m.exists) return null;
  var md = m.data(), o = {}, lf = {};
  for (var fi = 0; fi < FIELDS.length; fi++) {
    var f = FIELDS[fi], fm = md.f && md.f[f]; if (!fm) continue; var parts = [];
    for (var i = 0; i < fm.n; i++) { var d = await cloudCol().doc('sf_' + f + '_' + i).get(); if (!d.exists) return null; parts.push(d.data().s); }
    var str = parts.join(''); if (str.length !== fm.len) return null;
    o[f] = JSON.parse(str); lf[f] = str;
  }
  return { o: o, ts: md.ts, lf: lf, meta: md };
}
function hasLocalData() { return Object.keys(D.programs || {}).length > 0; }
async function cloudInit() {
  try {
    if (!window.claude || !claude.use) return;
    var db = await claude.use('db'), user = await claude.use('user'); if (!db || !user) return;
    var id = await user.id(); if (!id) return;
    CL.db = db; CL.uid = String(id); CL.st = 'on';
    var r = await cloudPull(), lts = localTs();
    if (r && r.o && r.o.programs && (!hasLocalData() || r.ts > lts)) {
      FIELDS.forEach(function (k) { if (r.o[k] != null) D[k] = r.o[k]; });
      if (D.lang !== 'ar') D.lang = 'fr'; if (!Array.isArray(D.off)) D.off = [];
      noStamp = true; try { localStorage.setItem(KEY, JSON.stringify(D)); localStorage.setItem(KEY + '_ts', String(r.ts)); } catch (e) { } noStamp = false;
      CL.lf = r.lf; CL.meta = r.meta; CL.ok = true; render(); toast(tt('Données récupérées depuis la sauvegarde en ligne ☁', 'تم استرجاع بياناتك من الحفظ السحابي ☁'));
    } else { CL.ok = true; if (hasLocalData()) { if (r) { CL.lf = r.lf; CL.meta = r.meta; } cloudQueue(); } }
  } catch (e) { CL.ok = false; CL.st = 'off'; }
}

/* ================= révisions espacées (calculées, aucune écriture automatique) ================= */
function offs(l) { return l && l.rv ? OFF_FLAG : OFF; }
function gaps(l) { return l && l.rv ? GAP_FLAG : GAP; }
function scaleOf(l) { return !(l.m >= 1) ? 1 : l.m <= 1 ? 0.6 : l.m >= 4 ? 1.5 : 1; }  /* m=0 : maîtrise non renseignée → rythme normal J+1/3/7/14/30/60 */
function buildTL(p) {
  var idx = {}, m = {};
  D.acts.forEach(function (a) { if (a.les && (a.ty === 'lesson' || a.ty === 'revision')) { var o = idx[a.les] || (idx[a.les] = { last: '', first: '', n: 0 }); if (a.d > o.last) o.last = a.d; if (!o.first || a.d < o.first) o.first = a.d; if (a.ty === 'revision') o.n++; } });
  allLessons(p).forEach(function (l) {
    if (l.s !== 'done') return;
    var o = idx[l.id] || { last: '', first: '', n: 0 }, S = l.d || o.first; if (!S) return; if (o.first && o.first < S) S = o.first;
    var last = o.last > S ? o.last : S; if (l.d && l.d > last) last = l.d;
    m[l.id] = { S: S, last: last, n: o.n, sc: scaleOf(l), l: l };
  });
  return m;
}
function dueOf(tl) {
  var OF = offs(tl.l), GP = gaps(tl.l), k = Math.min(tl.n, OF.length - 1);
  var d1 = addDays(tl.S, Math.max(1, Math.round(OF[k] * tl.sc))), d2 = addDays(tl.last, Math.max(1, Math.round(GP[k] * tl.sc)));
  return d1 > d2 ? d1 : d2;
}
function revChain(tl) {
  var td = today(), first = (tl.l && isDate(tl.l.rvAt)) ? tl.l.rvAt : dueOf(tl), out = [first];
  var OF = offs(tl.l), GP = gaps(tl.l);
  if (tl.n >= OF.length - 1) return out;
  var prev = first > td ? first : td;
  for (var k = tl.n + 1; k < OF.length; k++) {
    var d1 = addDays(tl.S, Math.max(1, Math.round(OF[k] * tl.sc))), d2 = addDays(prev, Math.max(1, Math.round(GP[k] * tl.sc)));
    var d = d1 > d2 ? d1 : d2; out.push(d); prev = d;
  }
  return out;
}
/* ---- file de révisions avec plafond quotidien (CAP) : rien n'est supprimé, l'excédent est reporté aux jours suivants ---- */
function revPrio(a, b) {
  return (b.l.rv ? 1 : 0) - (a.l.rv ? 1 : 0) || (a.d < b.d ? -1 : a.d > b.d ? 1 : 0) || a.l.p - b.l.p || b.l.m - a.l.m;
}
function revPool(p) {
  var tl = buildTL(p), out = [];
  Object.keys(tl).forEach(function (id) { var o = tl[id]; if (o.n >= offs(o.l).length) return; out.push({ o: o, l: o.l, chain: revChain(o), i: 0, avail: '' }); });
  return out;
}
function restDow(p) { return p && p.plan && p.plan.off != null ? +p.plan.off : 5; }
function isRestDay(p, d) { var r = restDow(p); return r >= 0 && new Date(d + 'T12:00:00').getDay() === r; }
function capFor(p, d) { if (isRestDay(p, d)) return REST_CAP; if (d !== today() && isOffDay(d)) return 0; return CAP; }
function capToday(p) { return Math.max(0, capFor(p, today()) - reviewedToday(p).length); }
function nextRest(p, from) { if (restDow(p) < 0) return from; for (var k = 0; k < 7; k++) { var d = addDays(from, k); if (isRestDay(p, d)) return d; } return from; }
function allDueNow(p) {
  var td = today(), arr = [];
  revPool(p).forEach(function (x) { if (x.chain[0] <= td) arr.push({ l: x.l, d: x.chain[0], o: x.o }); });
  arr.sort(revPrio); return arr;
}
/* révisions du jour : celles prévues aujourd'hui ; les révisions en retard sont reprises le prochain jour de repos (ou aujourd'hui si c'est un jour de repos) */
function reviewsDue(p) {
  var td = today(), rest = nextRest(p, td) === td;
  return allDueNow(p).filter(function (x) { return rest || x.d >= td; }).slice(0, capToday(p)).map(function (x) { return { l: x.l, due: x.d, iv: Math.max(1, daysBetween(x.o.last, x.d)), n: x.o.n + 1, tl: x.o }; });
}
function lateReviews(p) {
  var td = today(); if (nextRest(p, td) === td) return [];
  return allDueNow(p).filter(function (x) { return x.d < td; }).map(function (x) { return { l: x.l, due: x.d, iv: Math.max(1, daysBetween(x.o.last, x.d)), n: x.o.n + 1, tl: x.o }; });
}
function revBacklog(p) { return lateReviews(p).length; }
/* simulation jour par jour : date -> [leçons] (aujourd'hui = la liste réelle plafonnée) */
function revByDay(p) {
  var td = today(), pool = revPool(p), res = {}, day = td, guard = 0, left = pool.length;
  var rd0 = nextRest(p, td); pool.forEach(function (x) { x.avail = x.chain[0] < td ? rd0 : x.chain[0]; });
  while (left > 0 && guard++ < 500) {
    var cands = pool.filter(function (x) { return x.i < x.chain.length && x.avail <= day; }).map(function (x) { return { x: x, l: x.l, d: x.chain[x.i] }; });
    cands.sort(revPrio);
    var cap = day === td ? capToday(p) : capFor(p, day);
    cands.slice(0, cap).forEach(function (c) {
      (res[day] || (res[day] = [])).push(c.l); var x = c.x; x.i++;
      if (x.i >= x.chain.length) left--; else { var nx = x.chain[x.i], mn = addDays(day, 1); x.avail = nx > mn ? nx : mn; }
    });
    day = addDays(day, 1);
  }
  return res;
}
function revForecast(p) { var l = revByDay(p), c = {}; Object.keys(l).forEach(function (d) { c[d] = l[d].length; }); return c; }
function reviewedToday(p) {
  var td = today(), seen = {}, out = [];
  D.acts.forEach(function (a) { if (a.ty === 'revision' && a.d === td && a.les && !seen[a.les]) { var f = findLesson(p, a.les); if (f) { seen[a.les] = 1; out.push(f.l); } } });
  return out;
}

/* ================= plan : ordre, retard, génération, replanification ================= */
function orderedTasks() {
  return D.tasks.map(function (x, i) { return { x: x, i: i }; }).filter(function (o) { return o.x.st && o.x.les && o.x.d; })
    .sort(function (a, b) { return a.x.d < b.x.d ? -1 : a.x.d > b.x.d ? 1 : a.i - b.i; });
}
function lateLessons(p) {
  var td = today(), seen = {}, out = [];
  orderedTasks().forEach(function (o) { var x = o.x; if (x.x || seen[x.les] || x.d >= td) return; var f = findLesson(p, x.les); if (!f || f.l.s !== 'todo') return; seen[x.les] = 1; out.push({ l: f.l, d: x.d }); });
  return out;
}
/* leçons non faites, dans l'ordre ACTUEL du plan (date prévue puis rang dans le jour), puis les jamais planifiées dans l'ordre du programme */
function remaining(p) {
  var seen = {}, out = [];
  orderedTasks().forEach(function (o) { var x = o.x; if (x.x || seen[x.les]) return; var f = findLesson(p, x.les); if (!f || f.l.s !== 'todo') return; seen[x.les] = 1; out.push({ l: f.l, sid: f.s.id, bi: f.bi }); });
  p.blocs.forEach(function (b, bi) { b.subjects.forEach(function (sj) { sj.lessons.forEach(function (l) { if (l.s === 'todo' && !seen[l.id]) { seen[l.id] = 1; out.push({ l: l, sid: sj.id, bi: bi }); } }); }); });
  return out;
}
function initialOrder(p, order) {
  var ent = []; p.blocs.forEach(function (b, bi) { b.subjects.forEach(function (sj) { sj.lessons.forEach(function (l) { if (l.s === 'todo') ent.push({ l: l, sid: sj.id, bi: bi }); }); }); });
  ent.forEach(function (e, i) { e.i = i; });
  if (order === 'prio') ent.sort(function (a, b) { return a.l.p - b.l.p || a.i - b.i; });
  else if (order === 'pack') {
    var rk = p.blocs.map(function (b, bi) { var m = /\d+/.exec(b.name || ''); return { bi: bi, num: m ? parseInt(m[0], 10) : 1e9 }; });
    rk.sort(function (a, b) { return a.num - b.num || a.bi - b.bi; }); var rank = {}; rk.forEach(function (x, j) { rank[x.bi] = j; });
    ent.sort(function (a, b) { return rank[a.bi] - rank[b.bi] || a.l.p - b.l.p || a.i - b.i; });
  }
  return ent;
}
/* répartition uniforme ET dans l'ordre : leçon i -> jour numéro floor(i * nbJours / nbLeçons) */
function isOffDay(d) { return (D.off || []).some(function (r) { return d >= r.a && d <= r.b; }); }
function genPlan(o, ent, p) {
  if (!ent.length) return { err: 'nol' };
  var finStart = addDays(o.exam, -7 * o.fin), end = addDays(finStart, -1);
  if (o.start > end) return { err: 'bad' };
  var days = []; for (var d = o.start; d <= end; d = addDays(d, 1)) { if ((o.off < 0 || new Date(d + 'T12:00:00').getDay() !== o.off) && !isOffDay(d)) days.push(d); }
  if (!days.length) return { err: 'bad' };
  var asg, lk = o.lk > 0 ? o.lk : 0, L = (lk && isDate(o.lte)) ? days.filter(function (d) { return d < o.lte; }).length : 0, lgt = null;
  /* début en douceur : lk leçon(s) par jour jusqu'à lte, puis le reste réparti uniformément sur les jours suivants (même date de fin, ordre conservé) */
  if (L > 0 && L < days.length && ent.length / days.length > lk) {
    var nL = Math.min(ent.length, L * lk), restD = days.slice(L), restN = ent.length - nL;
    asg = ent.map(function (e, i) { return { e: e, d: i < nL ? days[Math.floor(i / lk)] : restD[Math.min(restD.length - 1, Math.floor((i - nL) * restD.length / restN))] }; });
    lgt = { k: lk, n: nL, days: L, end: days[L - 1], per: restN / restD.length };
  } else asg = ent.map(function (e, i) { return { e: e, d: days[Math.min(days.length - 1, Math.floor(i * days.length / ent.length))] }; });
  var old = D.tasks.filter(function (x) { return x.st && !x.x && findLesson(p, x.les); }).length;
  return { asg: asg, days: days.length, n: ent.length, per: ent.length / days.length, lastDay: asg[asg.length - 1].d, finStart: finStart, old: old, first: ent[0].l.t, last: ent[ent.length - 1].l.t, lgt: lgt };
}
function applyPlan(o, g, p) {
  D.tasks = D.tasks.filter(function (x) { return !(x.st && !x.x && findLesson(p, x.les)); });   // seules les tâches auto NON faites de CE programme sont remplacées
  g.asg.forEach(function (a) { D.tasks.push({ id: uid(), w: mondayOf(a.d), d: a.d, t: a.e.l.t, x: false, subj: a.e.sid, les: a.e.l.id, g: '', st: 1 }); });
  p.plan = { exam: o.exam, start: o.start, fin: o.fin, off: o.off, order: o.order || 'prog', gen: today() }; if (o.lk > 0 && isDate(o.lte)) { p.plan.lk = o.lk; p.plan.lte = o.lte; } p.target = o.exam;
  save(); U.pw = mondayOf(today()); U.pm = 'w'; U.tab = 'plan'; render(); toast(tt(g.asg.length + ' leçons replanifiées', g.asg.length + ' درسًا أُعيدت جدولته'));
}
function planParams(p) { var pl = p.plan || {}; return { start: (pl.start && isDate(pl.start) && pl.start > today()) ? pl.start : today(), exam: pl.exam || p.target || '', fin: pl.fin != null ? pl.fin : 6, off: pl.off != null ? pl.off : 5, order: pl.order || 'prog', lk: pl.lk > 0 ? pl.lk : 0, lte: isDate(pl.lte) ? pl.lte : '' }; }

/* ================= import / export (format compatible avec l'ancienne version) ================= */
var IDRE = /^[A-Za-z0-9_-]{1,40}$/;
function cleanProg(x) {
  var q = { qg: Math.max(0, Math.min(2000, Math.round(+x.qg || 0))), wg: Math.max(0, Math.min(200, Math.round(+x.wg || 0))), wga: x.wga === 0 ? 0 : undefined, id: IDRE.test(String(x.id || '')) ? String(x.id) : uid(), name: String(x.name || 'Programme'), goal: String(x.goal || ''), start: String(x.start || ''), target: String(x.target || ''), created: +x.created || Date.now(), blocs: [] };
  if (x.plan && typeof x.plan === 'object') q.plan = { exam: String(x.plan.exam || ''), start: String(x.plan.start || ''), fin: Math.max(0, Math.min(26, +x.plan.fin || 0)), off: isFinite(+x.plan.off) ? +x.plan.off : -1, order: x.plan.order === 'prio' ? 'prio' : x.plan.order === 'pack' ? 'pack' : 'prog', gen: String(x.plan.gen || '') };
  if (q.plan && +x.plan.lk >= 1 && isDate(x.plan.lte)) { q.plan.lk = Math.min(5, Math.round(+x.plan.lk)); q.plan.lte = x.plan.lte; }
  (x.blocs || []).forEach(function (b) {
    var nb = { id: IDRE.test(String(b.id || '')) ? String(b.id) : uid(), name: String(b.name || 'Pack'), subjects: [] };
    (b.subjects || []).forEach(function (s) {
      var ns = { id: IDRE.test(String(s.id || '')) ? String(s.id) : uid(), name: String(s.name || ''), lessons: [] };
      (s.lessons || []).forEach(function (l) {
        var y = { id: IDRE.test(String(l.id || '')) ? String(l.id) : uid(), t: String(l.t || ''), p: Math.min(4, Math.max(1, +l.p || 2)), m: Math.min(4, Math.max(0, +l.m || 0)), s: (l.s === 'done' || l.s === 'skip') ? l.s : 'todo' };
        if (isDate(l.d)) y.d = l.d; if (l.q) y.q = 1; if (l.q && isDate(l.qd)) y.qd = l.qd; if (l.qn > 0) y.qn = Math.round(+l.qn); if (l.rv) y.rv = 1; if (isDate(l.rvAt)) y.rvAt = l.rvAt; if (l.e > 0) y.e = +l.e; if (Array.isArray(l.qh)) y.qh = l.qh.filter(function (e) { return Array.isArray(e) && isDate(e[0]) && +e[1] > 0; }).map(function (e) { var n = Math.round(+e[1]), g = Math.round(+e[3]), c = Math.round(+e[2]); return (g > 0 && g <= n && c >= 0 && c <= g) ? [e[0], n, c, g] : [e[0], n]; }); if (l.qt > 0) y.qt = Math.round(+l.qt); if (l.qp && !l.q) y.qp = 1; if (l.sp && y.s !== 'done') y.sp = 1; if (l.nq && y.s === 'done') y.nq = 1;
        ns.lessons.push(y);
      }); nb.subjects.push(ns);
    }); q.blocs.push(nb);
  });
  return q;
}
function importData(raw) {
  var d; try { d = JSON.parse(raw); } catch (e) { return null; }
  if (!d || !Array.isArray(d.programs)) return null;
  var progs = {}, first = '', nl = 0;
  d.programs.forEach(function (x) { if (x && Array.isArray(x.blocs)) { var q = cleanProg(x); progs[q.id] = q; if (!first) first = q.id; nl += allLessons(q).length; } });
  if (!first) return null;
  var tasks = [], acts = [], goals = [], log = d.log && typeof d.log === 'object' ? d.log : {};
  Object.keys(log).filter(function (k) { return /^\d{4}-\d{2}$/.test(k) && log[k]; }).sort().forEach(function (k) {
    var m = log[k], sesBy = {};
    (Array.isArray(m.ses) ? m.ses : []).forEach(function (s) { if (s && s.act) sesBy[s.act] = (sesBy[s.act] || 0) + (+s.m || 0); });
    (Array.isArray(m.tasks) ? m.tasks : []).forEach(function (x) { if (x && IDRE.test(String(x.id || '')) && isDate(x.w)) tasks.push({ id: String(x.id), w: x.w, d: isDate(x.d) ? x.d : '', t: String(x.t || '').slice(0, 200), x: !!x.x, subj: String(x.subj || '').slice(0, 40), les: String(x.les || '').slice(0, 40), g: String(x.g || '').slice(0, 40), st: x.st ? 1 : 0 }); });
    (Array.isArray(m.acts) ? m.acts : []).forEach(function (a) {
      if (!a || !IDRE.test(String(a.id || '')) || !isDate(a.d)) return;
      var mm = a.mo === 'p' ? (sesBy[a.id] || 0) : (+a.m || 0);
      var o = { id: String(a.id), ty: TYPES.indexOf(a.ty) >= 0 ? a.ty : 'other', d: a.d, m: Math.max(0, Math.min(1440, Math.round(mm))), les: String(a.les || '').slice(0, 40), subj: String(a.subj || '').slice(0, 40), lb: String(a.lb || '').slice(0, 200), n: String(a.n || '').slice(0, 2000) };
      if (a.pid && progs[String(a.pid)]) o.pid = String(a.pid);
      if (a.q != null && a.q !== '' && isFinite(+a.q)) o.q = +a.q; if (a.c != null && a.c !== '' && isFinite(+a.c)) o.c = +a.c;
      acts.push(o);
    });
    (Array.isArray(m.ses) ? m.ses : []).forEach(function (s) { if (s && !s.act && +s.m > 0 && IDRE.test(String(s.id || '')) && isDate(s.d)) acts.push({ id: 's' + String(s.id).slice(0, 38), ty: 'other', d: s.d, m: Math.round(+s.m), les: String(s.les || '').slice(0, 40), subj: String(s.subj || '').slice(0, 40), lb: String(s.lt || s.st || '').slice(0, 200), n: '' }); });
    (Array.isArray(m.goals) ? m.goals : []).forEach(function (g) { if (g && typeof g === 'object') goals.push(g); });
  });
  try { localStorage.setItem('sf2_prev', localStorage.getItem(KEY) || ''); } catch (e) { }
  D.off = (Array.isArray(d.off) ? d.off : []).filter(function (r) { return r && isDate(r.a) && isDate(r.b) && r.a <= r.b; }).map(function (r) { return { a: r.a, b: r.b }; });
  if (typeof d.hi === 'string') D.hi = d.hi.slice(0, HIMAX); if (d.hiOff != null) D.hiOff = d.hiOff ? 1 : 0;
  if (typeof d.aim === 'string') D.aim = d.aim.slice(0, AIMMAX); if (typeof d.aimR === 'string') D.aimR = d.aimR.slice(0, AIMRMAX); if (d.aimOff != null) D.aimOff = d.aimOff ? 1 : 0; if (d.qtOff != null) D.qtOff = d.qtOff ? 1 : 0;
  D.programs = progs; D.cur = first; D.tasks = tasks; D.acts = acts; D.goals = goals; save();
  return { programs: Object.keys(progs).length, lessons: nl, tasks: tasks.length, acts: acts.length };
}
function exportData() {
  var log = {};
  function mo(k) { return log[k] || (log[k] = { acts: [], ses: [], tasks: [], goals: [] }); }
  D.tasks.forEach(function (x) { var w = x.w && isDate(x.w) ? x.w : mondayOf(x.d || today()); mo(w.slice(0, 7)).tasks.push({ id: x.id, w: w, d: x.d, t: x.t, x: !!x.x, subj: x.subj || '', les: x.les || '', g: x.g || '', st: x.st ? 1 : 0 }); });
  D.acts.forEach(function (a) { var o = { id: a.id, pid: a.pid || '', ty: a.ty, d: a.d, mo: 'm', m: a.m || 0, subj: a.subj || '', les: a.les || '', lb: a.lb || '', n: a.n || '', st: '', lt: '' }; if (a.q != null) o.q = a.q; if (a.c != null) o.c = a.c; mo(a.d.slice(0, 7)).acts.push(o); });
  (D.goals || []).forEach(function (g) { var k = String(g.w || today()).slice(0, 7); mo(k).goals.push(g); });
  return JSON.stringify({ app: 'studyflow', v: 2, exported: new Date().toISOString(), programs: Object.keys(D.programs).map(function (k) { return D.programs[k]; }), off: D.off || [], hi: D.hi || '', hiOff: D.hiOff ? 1 : 0, aim: D.aim || '', aimR: D.aimR || '', aimOff: D.aimOff ? 1 : 0, qtOff: D.qtOff ? 1 : 0, log: log }, null, 1);
}

/* ================= exemple (démonstration) ================= */
function loadSample() {
  var id = 'demo' + uid().slice(0, 4), td = today();
  var packs = [['Pack 1 — Cardiologie', [['Anatomie du cœur', ['Configuration externe du cœur et péricarde', 'Configuration intérieure du cœur', 'Innervation intrinsèque du cœur', 'Vascularisation du cœur']], ['Pathologie', ['SCA sans sus-décalage du ST', 'MTEV', 'Valvulopathies mitrales', 'Troubles du rythme']]]],
    ['Pack 2 — Infectiologie', [['Maladies infectieuses', ['Brucellose', 'Diphtérie', 'Tétanos', 'Méningites', 'Leishmanioses', 'Ectoparasitoses']]]],
    ['Pack 3 — Orthopédie', [['Traumatologie', ['Traumatisme du genou', 'Fractures de jambe', 'Fractures de l’extrémité supérieure du fémur', 'Traumatismes du bassin', 'Zones de Verdan', 'Boiterie de l’enfant']]]]];
  var p = { id: id, name: 'Exemple — Résidanat', goal: '', start: addDays(td, -6), target: addDays(td, 70), created: Date.now(), blocs: [] };
  var n = 0; packs.forEach(function (pk) { p.blocs.push({ id: uid(), name: pk[0], subjects: pk[1].map(function (s) { return { id: uid(), name: s[0], lessons: s[1].map(function (t) { n++; return { id: 'l' + n + uid().slice(0, 3), t: t, p: (n % 4) + 1, m: 2, s: 'todo' }; }) }; }) }); });
  var all = allLessons(p);
  D.programs = {}; D.programs[id] = p; D.cur = id; D.tasks = []; D.acts = []; D.goals = [];
  var o = { exam: p.target, start: p.start, fin: 1, off: 5, order: 'prog' }, g = genPlan(o, initialOrder(p, 'prog'), p);
  g.asg.forEach(function (a) { D.tasks.push({ id: uid(), w: mondayOf(a.d), d: a.d, t: a.e.l.t, x: false, subj: a.e.sid, les: a.e.l.id, g: '', st: 1 }); });
  p.plan = { exam: o.exam, start: o.start, fin: o.fin, off: o.off, order: 'prog', gen: p.start };
  [[0, 5], [1, 3]].forEach(function (z) { var l = all[z[0]]; l.s = 'done'; l.d = addDays(td, -z[1]); D.tasks.forEach(function (x) { if (x.les === l.id) x.x = true; }); });
  save();
}

/* ================= actions sur les leçons ================= */
/* une leçon n'est « barrée » que si elle est étudiée ET (QCM fait OU marquée « terminée sans QCM » : champ nq) */
function lesFull(l) { return l.s === 'done' && !!(l.q || l.nq); }
function qcmAsk(id) {
  var f = findLesson(cur(), id); if (!f) return; var l = f.l; SHR = function () { qcmAsk(id); };
  sheet('<h3>✓ ' + tt('Leçon étudiée', 'تمت دراسة الدرس') + '</h3><p dir="auto" style="margin-bottom:4px"><b>' + esc(l.t) + '</b></p><p class="sub" style="margin-bottom:10px">' + tt('Et les QCM de cette leçon ? Elle ne sera barrée dans vos tâches qu’une fois les QCM faits, ou si vous la considérez terminée.', 'وماذا عن أسئلة QCM لهذا الدرس؟ لن يُشطب من مهامك إلا بعد حلّ الأسئلة، أو إذا اعتبرتِه منتهيًا.') + '</p>' +
    '<button class="btn pr wide" data-act="qcm" data-id="' + esc(id) + '">✅ ' + tt('Faire les QCM maintenant', 'حلّ الأسئلة الآن') + '</button>' +
    '<button class="btn wide" style="margin-top:8px" data-act="close">⏳ ' + tt('Plus tard (reste dans mes tâches)', 'لاحقًا (يبقى في مهامي)') + '</button>' +
    '<button class="btn wide" style="margin-top:8px" data-act="nqset" data-id="' + esc(id) + '">✓ ' + tt('Considérer la leçon terminée (sans QCM)', 'اعتبار الدرس منتهيًا (دون QCM)') + '</button>');
}
function afterFinish(id) { var f = findLesson(cur(), id); if (f && !f.l.q) qcmAsk(id); else toast(tt('Leçon terminée ✓', 'تم إنهاء الدرس ✓')); }
function toggleStudy(id) {
  var p = cur(), f = findLesson(p, id); if (!f) return; var l = f.l;
  if (l.s === 'done') { l.s = 'todo'; delete l.d; delete l.nq; if (studyMin(id) > 0) l.sp = 1; } else { l.s = 'done'; l.d = today(); delete l.sp; }
  D.tasks.forEach(function (x) { if (x.st && x.les === id) x.x = l.s === 'done'; });
  save(); render();
}
function mastRow(l, from) {
  var cur0 = l.m >= 4 ? 4 : l.m === 1 ? 1 : l.m >= 2 ? 2 : 0;
  var b = function (v, lab) { return '<button class="btn sm" data-act="mast" data-id="' + esc(l.id) + '" data-v="' + v + '" data-from="' + from + '" style="flex:1;' + (cur0 === v ? 'background:var(--btn);border-color:var(--btn);color:#fff' : '') + '">' + lab + '</button>'; };
  return '<div style="margin:6px 0 10px"><div class="sub" style="margin-bottom:6px">' + tt('Maîtrise (règle le rythme des révisions)', 'درجة الإتقان (تضبط وتيرة المراجعات)') + '</div><div style="display:flex;gap:8px">' + b(1, '😟 ' + tt('Faible', 'ضعيف')) + b(2, '🙂 ' + tt('Moyenne', 'متوسط')) + b(4, '😎 ' + tt('Bonne', 'جيد')) + '</div><div class="sub" style="margin-top:4px">' + (cur0 === 1 ? tt('Révisions plus rapprochées (×0,6).', 'مراجعات أقرب (×0٫6).') : cur0 === 4 ? tt('Révisions plus espacées (×1,5).', 'مراجعات أبعد (×1٫5).') : cur0 === 2 ? tt('Rythme normal J+1/3/7/14/30/60.', 'الوتيرة العادية J+1/3/7/14/30/60.') : tt('Non évaluée : rythme normal J+1/3/7/14/30/60.', 'غير مقيَّم: الوتيرة العادية J+1/3/7/14/30/60.')) + '</div></div>';
}
function studyMin(id) { var n = 0; D.acts.forEach(function (a) { if (a.ty === 'lesson' && a.les === id) n += (+a.m || 0); }); return n; }
var SS = { id: '' };
function minRead(id) { var raw = (($(id) || {}).value || '').trim(); if (raw === '') return 0; var v = parseInt(raw, 10); return v >= 0 && v <= 900 && /^\d+$/.test(raw) ? v : -1; }
function pushTimeAct(ty, les, d, m, n) { if (m > 0) D.acts.push({ id: uid(), pid: D.cur, ty: ty, d: d, m: m, les: les, subj: '', lb: '', n: n || '' }); }
function studySheet(id) {
  SHR = function () { studySheet(id); };
  var p = cur(), f = findLesson(p, id); if (!f) return; var l = f.l, dn = l.s === 'done'; SS.id = id;
  var ses = D.acts.filter(function (a) { return a.ty === 'lesson' && a.les === id; }).sort(function (a, b) { return a.d < b.d ? -1 : a.d > b.d ? 1 : 0; }), tot = studyMin(id);
  var h = '<h3>' + (dn ? tt('Leçon étudiée', 'درس مدروس') : l.sp ? tt('Continuer la leçon', 'متابعة الدرس') : tt('Étudier la leçon', 'دراسة الدرس')) + '</h3><p dir="auto" style="margin-bottom:4px"><b>' + esc(l.t) + '</b></p>';
  if (dn) h += '<p class="sub" style="margin:2px 0 8px">' + tt('Terminée le ', 'أُنهي في ') + esc(fdate(l.d)) + ' ✓</p>';
  else if (l.sp) h += '<p class="sub" style="margin:2px 0 8px">⏳ ' + tt('Déjà commencée — pas encore terminée.', 'بدأتِ هذا الدرس ولم تنهيه بعد.') + '</p>';
  if (ses.length) h += '<div style="margin:0 0 8px">' + ses.map(function (a) { return '<div style="display:flex;align-items:center;gap:8px;font-size:14px;padding:3px 0"><span style="flex:1">' + esc(fshort(a.d)) + ' · <b>' + esc(fmtTotal(a.m)) + '</b></span><button class="ghost" style="padding:2px 10px;min-height:0" data-act="stdel" data-id="' + esc(a.id) + '" aria-label="x">×</button></div>'; }).join('') + '<div class="sub">' + tt('Total : ', 'المجموع: ') + '<b>' + esc(fmtTotal(tot)) + '</b></div></div>';
  h += mastRow(l, 's');
  if (!dn) {
    h += '<label>' + tt('Temps étudié cette fois (min, facultatif)', 'الوقت الذي درستِه هذه المرة (دقائق، اختياري)') + '</label><input id="minIn" type="text" inputmode="numeric" placeholder="45" aria-label="min" style="width:100%;height:50px;border-radius:14px;border:1.5px solid var(--bd);font:inherit;font-size:20px;padding:0 14px;margin:6px 0"><div style="display:flex;gap:8px;flex-wrap:wrap;margin:4px 0 12px">' + [15, 30, 45, 60, 90].map(function (m) { return '<button class="btn sm" data-act="chip" data-m="' + m + '">' + m + '</button>'; }).join('') + '</div>';
    h += '<div class="row" style="margin-bottom:8px"><button class="ghost" data-act="pomo" data-id="' + esc(id) + '" data-kind="lesson">⏱ ' + tt('Lancer un Pomodoro', 'بدء جلسة بومودورو') + '</button></div>';
    h += '<div class="row"><button class="ghost" data-act="studycont" data-id="' + esc(id) + '">' + tt('Enregistrer (pas fini)', 'حفظ (لم أنتهِ)') + '</button><button class="big" data-act="studyfin" data-id="' + esc(id) + '">' + tt('Terminée ✓', 'أنهيت الدرس ✓') + '</button></div>';
  } else h += '<div class="row"><button class="ghost" data-act="studyundo" data-id="' + esc(id) + '">' + tt('Remettre en « non étudiée »', 'إرجاعه إلى «غير مدروس»') + '</button><button class="big" data-act="close">' + tt('Fermer', 'إغلاق') + '</button></div>';
  sheet(h);
}
function studySave(id, fin) {
  var f = findLesson(cur(), id); if (!f) return; var l = f.l, v = minRead('minIn');
  if (v < 0) return toast(tt('Saisissez un nombre de minutes valide.', 'اكتبي عددًا صحيحًا من الدقائق.'));
  pushTimeAct('lesson', id, today(), v);
  if (fin) { l.s = 'done'; l.d = today(); delete l.sp; D.tasks.forEach(function (x) { if (x.st && x.les === id) x.x = true; }); }
  else { l.sp = 1; }
  save(); closeSheet(); render();
  if (fin) afterFinish(id); else toast(tt('Enregistré · leçon commencée', 'تم الحفظ · الدرس قيد الدراسة'));
}
/* bonnes réponses : une séance qh = [date, n] ou [date, n, c, g] ; c = bonnes réponses, g = questions corrigées (g ≤ n). Facultatif. */
function qhAdd(l, d, v, c) {
  var e = null; l.qh.forEach(function (x) { if (x[0] === d) e = x; });
  if (!e) { e = [d, 0]; l.qh.push(e); }
  e[1] += v;
  if (c >= 0 && v > 0) { e[2] = (+e[2] || 0) + Math.min(c, v); e[3] = (+e[3] || 0) + v; }
}
function qhFix(e) { if (e.length > 2) { e[3] = Math.min(+e[3] || 0, +e[1] || 0); e[2] = Math.min(+e[2] || 0, e[3]); if (!(e[3] > 0)) e.length = 2; } }
function qhScore(l) { var c = 0, g = 0; (l.qh || []).forEach(function (e) { if (e && e[3] > 0) { c += +e[2] || 0; g += +e[3]; } }); return g > 0 ? { c: c, g: g, pct: Math.round(c * 100 / g) } : null; }
function pctTxt(sc) { return sc ? sc.c + '/' + sc.g + ' · ' + sc.pct + ' %' : ''; }
var WEAK_PCT = 60, WEAK_MIN = 5;   /* leçon faible : moins de 60 % de bonnes réponses, sur au moins 5 questions corrigées */
function weakLessons(p) { return allLessons(p).map(function (l) { return { l: l, sc: qhScore(l) }; }).filter(function (x) { return x.sc && x.sc.g >= WEAK_MIN && x.sc.pct < WEAK_PCT; }).sort(function (a, b) { return a.sc.pct - b.sc.pct; }); }
function qhSum(l) { var n = 0; (l.qh || []).forEach(function (e) { n += +e[1] || 0; }); return n; }
function qcmMigrate(l) { if (!Array.isArray(l.qh) || !l.qh.length) { if (l.qn > 0) l.qh = [[isDate(l.qd) ? l.qd : today(), Math.round(+l.qn)]]; else l.qh = []; } }
function qcmSheet(id, rv) {
  SHR = function () { qcmSheet(id, rv); };
  var f = findLesson(cur(), id); if (!f) return; var l = f.l; qcmMigrate(l);
  var done = qhSum(l), qsc = qhScore(l), prog = done > 0 ? '<p class="sub" style="margin:2px 0 8px"><b>' + tt('Déjà résolues : ', 'تم حلّ: ') + done + (l.qt > 0 ? ' / ' + l.qt : '') + '</b>' + (l.q ? ' ✓' : '') + (qsc ? ' · ' + tt('Réussite ', 'النجاح ') + '<b>' + qsc.pct + ' %</b>' : '') + '</p>' : '';
  var ses = l.qh.length ? '<div style="margin:0 0 8px">' + l.qh.map(function (e, k) { return '<div style="display:flex;align-items:center;gap:8px;font-size:14px;padding:3px 0"><span style="flex:1">' + esc(fshort(e[0])) + ' · <b>' + e[1] + '</b> QCM' + (e[3] > 0 ? ' · ✓ ' + e[2] + '/' + e[3] : '') + '</span><button class="ghost" style="flex:none;width:44px;height:36px;padding:0;min-height:0" data-act="qhdel" data-id="' + esc(id) + '" data-k="' + k + '" aria-label="x">×</button></div>'; }).join('') + '</div>' : '';
  var inp = 'style="width:100%;height:50px;border-radius:14px;border:1.5px solid var(--bd);font:inherit;font-size:20px;padding:0 14px;margin:6px 0 4px"';
  sheet('<h3>QCM</h3><p dir="auto" style="margin-bottom:4px"><b>' + esc(l.t) + '</b></p>' + prog + ses +
    '<label>' + tt('Questions résolues cette fois', 'عدد الأسئلة التي حللتها هذه المرة') + '</label><input id="qnIn" type="text" inputmode="numeric" placeholder="20" ' + inp + '>' +
    '<label>' + tt('Dont bonnes réponses (facultatif)', 'منها إجابات صحيحة (اختياري)') + '</label><input id="qcIn" type="text" inputmode="numeric" placeholder="15" ' + inp + '>' +
    (l.qt > 0 ? '<div id="qtRow" style="display:flex;align-items:center;gap:10px;margin:6px 0 4px;font-size:14px"><span style="flex:1">' + tt('Total de la leçon : ', 'مجموع أسئلة الدرس: ') + '<b>' + l.qt + '</b>' + (qhSum(l) > 0 ? ' · ' + tt('reste ', 'بقي ') + '<b>' + Math.max(0, l.qt - qhSum(l)) + '</b>' : '') + '</span><button class="ghost" style="flex:none;height:34px;min-height:0;padding:0 14px" data-act="qtedit">' + tt('Modifier', 'تعديل') + '</button></div>' : '') +
    '<div id="qtBox"' + (l.qt > 0 ? ' hidden' : '') + '><label>' + tt('Total de QCM de la leçon (facultatif)', 'مجموع أسئلة الدرس (اختياري)') + '</label><input id="qtIn" type="text" inputmode="numeric" placeholder="40" value="' + (l.qt > 0 ? l.qt : '') + '" ' + inp + '></div>' +
    '<div class="row" style="margin:8px 0"><button class="ghost" data-act="pomo" data-id="' + esc(id) + '" data-kind="qcm">⏱ ' + tt('Lancer un Pomodoro', 'بدء جلسة بومودورو') + '</button></div><label>' + tt('Temps passé (min, facultatif)', 'الوقت الذي قضيتِه (دقائق، اختياري)') + '</label><input id="qmIn" type="text" inputmode="numeric" placeholder="30" ' + inp + '>' +
    '<p class="sub" style="margin:0 0 10px">' + tt('Si le total est atteint, le QCM se termine tout seul.', 'إذا وصلتِ إلى المجموع يُغلق الـQCM تلقائيًا.') + '</p>' +
    (rv ? '<label style="display:flex;align-items:center;gap:8px;margin:2px 0 10px;color:var(--ink)"><input type="checkbox" id="rvAlso" checked style="width:22px;height:22px;margin:0"><span>' + tt('Compter aussi la révision comme faite', 'احتسبي المراجعة منجزة أيضًا') + '</span></label>' : '') +
    (rv ? '<div class="row"><button class="big" data-act="qcmrvsave" data-id="' + esc(id) + '">' + tt('Enregistrer', 'حفظ') + '</button></div>' : '') +
    (rv ? '' : '<div class="row"><button class="ghost" data-act="qcmcont" data-id="' + esc(id) + '">' + tt('Enregistrer (pas fini)', 'حفظ (لم أنتهِ)') + '</button>' +
    '<button class="big" data-act="qcmsave" data-id="' + esc(id) + '">' + tt('Terminé ✓', 'انتهيت ✓') + '</button></div>') +
    ((!rv && (l.q || l.qh.length)) ? '<div class="row" style="margin-top:8px"><button class="ghost" data-act="qcmundo" data-id="' + esc(id) + '">' + tt('Réinitialiser le QCM', 'إعادة ضبط QCM') + '</button></div>' : ''));
}
/* mode: 'cont' (à continuer) ou 'fin' (terminé) */
function saveQcm(id, mode) {
  var f = findLesson(cur(), id); if (!f) return; var l = f.l; qcmMigrate(l);
  var raw = ($('qnIn') || {}).value || '', v = raw.trim() === '' ? 0 : parseInt(raw, 10);
  var rt = ($('qtIn') || {}).value || '', t = rt.trim() === '' ? 0 : parseInt(rt, 10);
  if (!(v >= 0 && v <= 2000) || !(t >= 0 && t <= 5000)) return toast(tt('Saisissez un nombre valide.', 'اكتبي عددًا صحيحًا.'));
  var rc = ($('qcIn') || {}).value || '', c = rc.trim() === '' ? -1 : parseInt(rc, 10);
  if (rc.trim() !== '' && !(c >= 0)) return toast(tt('Saisissez un nombre valide.', 'اكتبي عددًا صحيحًا.'));
  if (c > v) return toast(tt('Les bonnes réponses ne peuvent pas dépasser le nombre de questions.', 'لا يمكن أن تكون الإجابات الصحيحة أكثر من عدد الأسئلة.'));
  if (mode === 'cont' && v <= 0) return toast(tt('Indiquez combien de questions vous avez résolues.', 'اكتبي عدد الأسئلة التي حللتها.'));
  var mq = minRead('qmIn'); if (mq < 0) return toast(tt('Saisissez un nombre de minutes valide.', 'اكتبي عددًا صحيحًا من الدقائق.'));
  pushTimeAct('qcm', id, today(), mq);
  if (v > 0) qhAdd(l, today(), v, c);
  if (t > 0) l.qt = t; else delete l.qt;
  l.qn = qhSum(l); if (!(l.qn > 0)) delete l.qn;
  if (mode === 'fin' || (l.qt > 0 && l.qn >= l.qt)) { l.q = 1; l.qd = today(); delete l.qp; }
  else { l.qp = 1; delete l.q; delete l.qd; }
  save(); closeSheet(); render();
}
function saveQcmRv(id) {
  var f = findLesson(cur(), id); if (!f) return; var l = f.l; qcmMigrate(l);
  var raw = ($('qnIn') || {}).value || '', v = raw.trim() === '' ? 0 : parseInt(raw, 10);
  var rt = ($('qtIn') || {}).value || '', t = rt.trim() === '' ? 0 : parseInt(rt, 10);
  var also = $('rvAlso') && $('rvAlso').checked;
  if (!(v >= 0 && v <= 2000) || !(t >= 0 && t <= 5000)) return toast(tt('Saisissez un nombre valide.', 'اكتبي عددًا صحيحًا.'));
  var rc = ($('qcIn') || {}).value || '', c = rc.trim() === '' ? -1 : parseInt(rc, 10);
  if (rc.trim() !== '' && !(c >= 0)) return toast(tt('Saisissez un nombre valide.', 'اكتبي عددًا صحيحًا.'));
  if (c > v) return toast(tt('Les bonnes réponses ne peuvent pas dépasser le nombre de questions.', 'لا يمكن أن تكون الإجابات الصحيحة أكثر من عدد الأسئلة.'));
  if (!(v > 0) && !also) return toast(tt('Indiquez combien de questions vous avez résolues.', 'اكتبي عدد الأسئلة التي حللتها.'));
  var mq = minRead('qmIn'); if (mq < 0) return toast(tt('Saisissez un nombre de minutes valide.', 'اكتبي عددًا صحيحًا من الدقائق.'));
  pushTimeAct('qcm', id, today(), mq);
  if (v > 0) qhAdd(l, today(), v, c);
  if (t > 0) l.qt = t; l.qn = qhSum(l); if (!(l.qn > 0)) delete l.qn;
  if (!l.q && l.qt > 0 && l.qn >= l.qt) { l.q = 1; l.qd = today(); delete l.qp; }
  if (also) { var done = reviewedToday(cur()).some(function (x) { return x.id === id; }); if (!done) toggleRev(id); }
  save(); closeSheet(); render();
  toast(v > 0 ? tt(v + ' QCM ajoutés', 'أُضيفت ' + v + ' QCM') : tt('Révision enregistrée', 'سُجّلت المراجعة'));
}
function lesSheet(id) {
  SHR = function () { lesSheet(id); };
  var p = cur(), f = findLesson(p, id); if (!f) return; var l = f.l; qcmMigrate(l);
  var td = today(), sec = function (t) { return '<div class="dh" style="padding:12px 0 4px">' + t + '</div>'; };
  var row = function (a, b) { return '<div style="display:flex;justify-content:space-between;gap:10px;padding:6px 0;border-top:1px solid var(--bd);font-size:14px"><span>' + a + '</span><b style="text-align:end">' + b + '</b></div>'; };
  var revs = D.acts.filter(function (a) { return a.ty === 'revision' && a.les === id; }).map(function (a) { return a.d; }).sort();
  var h = '<h3 dir="auto" style="font-size:17px">' + esc(l.t) + '</h3>';
  h += sec('📖 ' + tt('Étude', 'الدراسة'));
  h += l.s === 'done' && isDate(l.d) ? row(tt('Étudiée le', 'دُرست في'), esc(fdate(l.d))) : row(tt('Statut', 'الحالة'), l.s === 'skip' ? tt('Ignorée', 'متجاهَلة') : l.sp ? '⏳ ' + tt('Commencée (étude partielle)', 'قيد الدراسة (جزئية)') : tt('Pas encore étudiée', 'لم تُدرس بعد'));
  var ssn = D.acts.filter(function (a) { return a.ty === 'lesson' && a.les === id && a.m > 0; }).sort(function (a, b) { return a.d < b.d ? -1 : 1; });
  ssn.forEach(function (a) { h += row(tt('Séance du ', 'جلسة ') + esc(fshort(a.d)), esc(fmtTotal(a.m))); });
  if (ssn.length > 1) h += row(tt('Temps total d’étude', 'مجموع وقت الدراسة'), esc(fmtTotal(studyMin(id))));
  h += mastRow(l, 'l');
  if (l.rv) h += row('🚩', tt('À revoir (7 révisions)', 'للمراجعة (7 مراجعات)'));
  h += sec('🔁 ' + tt('Révisions', 'المراجعات'));
  var tl = l.s === 'done' ? buildTL(p)[id] : null, tot = offs(l).length;
  if (revs.length) revs.forEach(function (d, i) { h += row(tt('Révision ', 'المراجعة ') + (i + 1) + '/' + tot + ' ✓', esc(fdate(d))); });
  else h += '<p class="sub" style="margin:0 0 4px">' + tt('Aucune révision faite pour l’instant.', 'لا توجد مراجعات منجزة بعد.') + '</p>';
  if (tl && tl.n < tot) {
    revChain(tl).forEach(function (d, i) { var k = tl.n + i + 1; h += row(tt('Révision ', 'المراجعة ') + k + '/' + tot + (i === 0 && d < td ? ' · ' + tt('en retard', 'متأخرة') : ''), '<span style="color:' + (d < td ? 'var(--late)' : 'var(--navy)') + '">' + esc(fdate(d < td ? td : d)) + '</span>' + (i === 0 && isDate(l.rvAt) ? ' ⇄' : '')); });
  } else if (tl) h += '<p class="sub" style="margin:4px 0 0">' + tt('Toutes les révisions sont faites 🎉', 'أنهيتِ كل المراجعات 🎉') + '</p>';
  else if (l.s !== 'done') h += '<p class="sub" style="margin:4px 0 0">' + tt('Les dates apparaissent après la première étude.', 'تظهر المواعيد بعد أول دراسة للدرس.') + '</p>';
  h += sec('✅ QCM');
  var tot2 = qhSum(l);
  if (tot2 > 0 || l.q) {
    var lsc = qhScore(l); if (lsc) h += row(tt('Bonnes réponses', 'الإجابات الصحيحة'), '<b style="color:' + (lsc.pct < WEAK_PCT ? 'var(--late)' : 'var(--navy)') + '">' + esc(pctTxt(lsc)) + '</b>');
    h += row(tt('Total résolues', 'المجموع المحلول'), tot2 + (l.qt > 0 ? ' / ' + l.qt : '')) + row(tt('Statut', 'الحالة'), l.q ? tt('Terminé ✓', 'منتهٍ ✓') : tt('À continuer', 'للمتابعة'));
    var rset = {}; revs.forEach(function (d) { rset[d] = 1; });
    l.qh.slice().sort(function (a, b) { return a[0] < b[0] ? -1 : 1; }).forEach(function (e) { h += row(esc(fdate(e[0])) + (rset[e[0]] ? ' · 🔁 ' + tt('révision', 'مراجعة') : ''), e[1] + ' QCM' + (e[3] > 0 ? ' · ✓ ' + e[2] + '/' + e[3] : '')); });
  } else h += '<p class="sub" style="margin:0 0 4px">' + tt('Aucun QCM enregistré.', 'لا توجد أسئلة QCM مسجّلة.') + '</p>';
  var qmn = 0; D.acts.forEach(function (a) { if (a.ty === 'qcm' && a.les === id && !(a.q > 0)) qmn += (+a.m || 0); });
  if (qmn > 0) h += row(tt('Temps passé sur les QCM', 'الوقت المقضي في الأسئلة'), esc(fmtTotal(qmn)));
  if (l.s === 'done' && !l.q) h += l.nq ? '<div class="sub" style="margin-top:10px;display:flex;align-items:center;gap:8px;flex-wrap:wrap">✓ ' + tt('Considérée terminée sans QCM', 'اعتُبر منتهيًا دون QCM') + '<button class="btn sm" data-act="nqundo" data-id="' + esc(id) + '">' + tt('Remettre les QCM à faire', 'إرجاع الأسئلة إلى «للإنجاز»') + '</button></div>'
    : '<button class="btn wide" style="margin-top:12px" data-act="nqset" data-id="' + esc(id) + '">✓ ' + tt('Considérer terminée (sans QCM)', 'اعتباره منتهيًا (دون QCM)') + '</button>';
  if (l.s !== 'done') h += '<button class="btn pr wide" style="margin-top:12px" data-act="study" data-id="' + esc(id) + '">📖 ' + (l.sp ? tt('Continuer l’étude', 'متابعة الدراسة') : tt('Étudier cette leçon', 'دراسة هذا الدرس')) + '</button>';
  h += '<div class="row" style="margin-top:12px"><button class="ghost" data-act="close">' + tt('Fermer', 'إغلاق') + '</button><button class="big" data-act="qcm" data-id="' + esc(id) + '">QCM</button></div>';
  sheet(h);
}
function qcmDel(id, k) {
  var f = findLesson(cur(), id); if (!f) return; qcmMigrate(f.l); f.l.qh.splice(k, 1); f.l.qn = qhSum(f.l); if (!(f.l.qn > 0)) delete f.l.qn;
  save(); render(); qcmSheet(id);
}
function qcmReset(id) { var f = findLesson(cur(), id); if (!f) return; ['q', 'qd', 'qn', 'qh', 'qt', 'qp'].forEach(function (k) { delete f.l[k]; }); save(); render(); }
/* ================= détail d'une journée (consulter + modifier) ================= */
var DS = { d: '', pick: '' };
function dayData(p, d) {
  allLessons(p).forEach(function (l) { if (l.q && l.qd === d && l.qn > 0 && !(l.qh && l.qh.length)) qcmMigrate(l); });
  var studied = allLessons(p).filter(function (l) { return l.s === 'done' && l.d === d; });
  var qs = []; allLessons(p).forEach(function (l) { (l.qh || []).forEach(function (e, k) { if (e && e[0] === d) qs.push({ l: l, k: k, n: +e[1] || 0 }); }); });
  var acts = myActs().filter(function (x) { return x.d === d; });
  var mins = acts.filter(function (x) { return x.m > 0; }), revs = acts.filter(function (x) { return x.ty === 'revision'; }), ext = acts.filter(function (x) { return (x.ty === 'qcm' || x.ty === 'annales') && x.q > 0; });
  var q = 0; qs.forEach(function (x) { q += x.n; }); ext.forEach(function (x) { q += +x.q; });
  var m = 0; mins.forEach(function (x) { m += +x.m; });
  return { studied: studied, qs: qs, mins: mins, revs: revs, ext: ext, q: Math.round(q), m: m };
}
function daySheet(d) {
  SHR = function () { daySheet(d); };
  var p = cur(); if (!p || !isDate(d)) return; DS.d = d; var td = today(), fut = d > td, x = dayData(p, d);
  var inp = 'class="dsi" type="text" inputmode="numeric"';
  var row = function (inner) { return '<div style="display:flex;align-items:center;gap:8px;padding:7px 0;border-top:1px solid var(--bd);font-size:14px">' + inner + '</div>'; };
  var xb = function (act, id, k) { return '<button class="x" data-act="' + act + '" data-id="' + esc(id) + '"' + (k != null ? ' data-k="' + k + '"' : '') + ' aria-label="x" style="flex:none;width:30px;height:30px;border-radius:50%;background:#F1F3FA">×</button>'; };
  var sec = function (t, n) { return '<div class="dh" style="padding:12px 0 2px">' + t + (n != null ? ' · ' + n : '') + '</div>'; };
  var h = '<h3>' + esc(fmt(d, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })) + (d === td ? ' · ' + tt('aujourd’hui', 'اليوم') : '') + '</h3>';
  if (fut) {
    var pl = D.tasks.filter(function (t) { return t.d === d && t.st; }), rl = (revByDay(p)[d] || []);
    h += '<p class="sub">' + tt('Jour à venir : prévu seulement.', 'يوم قادم: ما يلي مخطّط فقط.') + '</p>' + sec('📖 ' + tt('Leçons prévues', 'الدروس المقررة'), pl.length) + (pl.map(function (t) { return row('<span dir="auto" style="flex:1">' + esc(t.t) + '</span>'); }).join('') || '<p class="sub">—</p>') + sec('🔁 ' + tt('Révisions prévues', 'المراجعات المقررة'), rl.length) + (rl.slice(0, 30).map(function (l) { return row('<span dir="auto" style="flex:1">' + esc(l.t) + '</span>'); }).join('') || '<p class="sub">—</p>');
    h += '<div class="row" style="margin-top:12px"><button class="ghost" data-act="close">' + tt('Fermer', 'إغلاق') + '</button></div>'; sheet(h); return;
  }
  h += '<div class="sumrow" style="margin:6px 0 4px"><div><b>' + x.studied.length + '</b><span>' + tt('leçons', 'دروس') + '</span></div><div><b>' + x.q + '</b><span>QCM</span></div><div><b>' + (x.m ? fmtTotal(x.m) : '0') + '</b><span>' + tt('temps', 'الوقت') + '</span></div></div>';
  h += sec('📖 ' + tt('Leçons étudiées', 'الدروس المدروسة'), x.studied.length);
  h += x.studied.map(function (l, i) { return '<div style="padding:7px 0;border-top:1px solid var(--bd)"><div dir="auto" style="font-size:14px;font-weight:500">' + esc(l.t) + '</div><div style="display:flex;align-items:center;gap:8px;margin-top:6px"><input id="dl' + i + '" type="date" value="' + d + '" max="' + td + '" class="dsi" style="width:auto;flex:1"><button class="btn sm" data-act="dsmove" data-id="' + esc(l.id) + '" data-k="' + i + '">' + tt('Déplacer', 'نقل') + '</button>' + xb('dsunstudy', l.id) + '</div></div>'; }).join('') || '<p class="sub" style="margin:0">—</p>';
  h += sec('✅ QCM', x.q);
  h += x.qs.map(function (o, i) { return row('<span dir="auto" style="flex:1;min-width:0">' + esc(o.l.t) + '</span><input id="dq' + i + '" ' + inp + ' value="' + o.n + '"><button class="btn sm" data-act="dsqsave" data-id="' + esc(o.l.id) + '" data-k="' + o.k + '" data-i="' + i + '">✓</button>' + xb('dsqdel', o.l.id, o.k)); }).join('');
  h += x.ext.map(function (a) { return row('<span dir="auto" style="flex:1">' + esc(actLabel(a, p)) + ' · ' + a.q + ' QCM</span>' + xb('delmin2', a.id)); }).join('');
  if (!x.qs.length && !x.ext.length) h += '<p class="sub" style="margin:0">—</p>';
  h += sec('⏱ ' + tt('Temps d’étude', 'وقت الدراسة'), x.m ? fmtTotal(x.m) : null);
  h += x.mins.map(function (a, i) { return row('<span dir="auto" style="flex:1;min-width:0">' + esc(timeTag(a, p)) + '</span><input id="dm' + i + '" ' + inp + ' value="' + Math.round(a.m) + '"><span class="sub">min</span><button class="btn sm" data-act="dsmsave" data-id="' + esc(a.id) + '" data-i="' + i + '">✓</button>' + xb('delmin2', a.id)); }).join('') || '<p class="sub" style="margin:0">—</p>';
  h += '<p class="sub" style="margin:4px 0 0">' + tt('Le temps s’ajoute depuis une leçon (Étudier / QCM), ou via « Ajouter à cette journée ».', 'يُضاف الوقت من داخل الدرس (ادرس / QCM)، أو عبر «إضافة إلى هذا اليوم».') + '</p>';
  h += sec('🔁 ' + tt('Révisions faites', 'المراجعات المنجزة'), x.revs.length);
  h += x.revs.map(function (a) { return row('<span dir="auto" style="flex:1">' + esc(actLabel(a, p)) + '</span>' + xb('delmin2', a.id)); }).join('') || '<p class="sub" style="margin:0">—</p>';
  h += '<div class="dh" style="padding:14px 0 4px">➕ ' + tt('Ajouter à cette journée', 'إضافة إلى هذا اليوم') + '</div><input type="search" id="dsS" dir="auto" autocomplete="off" placeholder="' + tt('Chercher une leçon…', 'ابحثي عن درس…') + '" style="width:100%;height:44px;border-radius:12px;border:1.5px solid var(--bd);font:inherit;font-size:15px;padding:0 12px;margin:0 0 6px"><div id="dsR"></div>';
  var pk = DS.pick && findLesson(p, DS.pick);
  if (pk) h += '<div class="sum" style="margin-top:6px"><b dir="auto">' + esc(pk.l.t) + '</b><div style="display:flex;gap:8px;align-items:center;margin-top:8px"><input id="dsM" ' + inp + ' placeholder="45" style="width:90px"><span class="sub" style="flex:1">' + tt('min (facultatif)', 'دقيقة (اختياري)') + '</span></div><div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin-top:8px"><button class="btn sm" data-act="dsaddpart">' + tt('Étude en cours ⏳', 'دراسة جزئية ⏳') + '</button><button class="btn sm" data-act="dsaddstudy">' + tt('Étudiée ✓', 'أنهيتُه ✓') + '</button><button class="btn sm" data-act="dsaddrev">' + tt('Révisée', 'راجعتُه') + '</button></div><div style="display:flex;gap:8px;align-items:center;margin-top:8px"><input id="dsN" ' + inp + ' placeholder="20" style="width:90px"><button class="btn sm" data-act="dsaddq">+ QCM</button></div></div>';
  h += '<p class="sub" style="margin:10px 0 0">' + tt('Modifier la date d’étude d’une leçon recalcule ses révisions.', 'تغيير تاريخ دراسة الدرس يعيد حساب مواعيد مراجعاته.') + '</p>';
  h += '<div class="row" style="margin-top:12px"><button class="ghost" data-act="close">' + tt('Fermer', 'إغلاق') + '</button></div>';
  sheet(h);
}
function timeTag(a, p) {
  var nm = lname(p, a.les);
  if (a.les && nm) { var f = findLesson(p, a.les); return (/#pomo/.test(a.n || '') ? '🍅 ' : '') + (a.ty === 'qcm' ? 'QCM' : /#rev/.test(a.n || '') ? tt('Révision', 'مراجعة') : tt('Étude', 'دراسة')) + ' · ' + nm + (a.ty !== 'qcm' && f && f.l.sp && f.l.s !== 'done' ? ' ⏳' : ''); }
  return tt('Temps libre (ancien)', 'وقت حر (قديم)') + (a.lb ? ' · ' + a.lb : '');
}
function dayRefresh() { save(); render(); daySheet(DS.d); }
function dsSearch() {
  var p = cur(), q = (($('dsS') || {}).value || '').trim().toLowerCase(), box = $('dsR'); if (!box || !p) return;
  if (!q) { box.innerHTML = ''; return; }
  var out = allLessons(p).filter(function (l) { return String(l.t).toLowerCase().indexOf(q) >= 0; }).slice(0, 6);
  box.innerHTML = out.length ? out.map(function (l) { return '<button class="btn sm" style="display:block;width:100%;text-align:start;margin:4px 0;height:auto;min-height:38px;padding:6px 12px" dir="auto" data-act="dspick" data-id="' + esc(l.id) + '">' + esc(l.t) + '</button>'; }).join('') : '<p class="sub">' + tt('Aucune leçon trouvée.', 'لم يُعثر على درس.') + '</p>';
}
function dsNum(id, max) { var v = parseInt((($(id) || {}).value || '').trim(), 10); return v > 0 && v <= max ? v : 0; }
function dsAddQ(l, d, n) { qcmMigrate(l); var e = null; l.qh.forEach(function (z) { if (z[0] === d) e = z; }); if (e) e[1] += n; else l.qh.push([d, n]); l.qn = qhSum(l); if (l.qt > 0 && l.qn >= l.qt && !l.q) { l.q = 1; l.qd = d; delete l.qp; } }
function toggleRev(id) {
  var td = today(), i = -1;
  D.acts.forEach(function (a, k) { if (a.ty === 'revision' && a.les === id && a.d === td) i = k; });
  if (i >= 0) D.acts.splice(i, 1); else { D.acts.push({ id: uid(), pid: D.cur, ty: 'revision', d: td, m: 0, les: id, subj: '', lb: '', n: '' }); var fr0 = findLesson(cur(), id); if (fr0) delete fr0.l.rvAt; }
  save(); render();
}
/* fenêtre « Réviser » : marquer la révision faite avec son temps (facultatif), ou modifier le temps / annuler si déjà faite aujourd'hui */
function revTodayAct(id) { var td = today(), r = null; D.acts.forEach(function (a) { if (a.ty === 'revision' && a.les === id && a.d === td) r = a; }); return r; }
function revSheet(id) {
  SHR = function () { revSheet(id); };
  var p = cur(), f = findLesson(p, id); if (!f) return; var l = f.l, a = revTodayAct(id), nd = D.acts.filter(function (x) { return x.ty === 'revision' && x.les === id; }).length, tot = offs(l).length;
  var h = '<h3>🔁 ' + (a ? tt('Révisée aujourd’hui ✓', 'رُوجعت اليوم ✓') : tt('Révision', 'مراجعة')) + '</h3><p dir="auto" style="margin-bottom:4px"><b>' + esc(l.t) + '</b></p><p class="sub" style="margin:2px 0 8px">' + tt('Tour ', 'الجولة ') + Math.min(tot, a ? nd : nd + 1) + '/' + tot + '</p>';
  h += '<label>' + tt('Temps de révision (min, facultatif)', 'وقت المراجعة (دقائق، اختياري)') + '</label><input id="minIn" type="text" inputmode="numeric" placeholder="20" aria-label="min" value="' + (a && a.m > 0 ? a.m : '') + '" style="width:100%;height:50px;border-radius:14px;border:1.5px solid var(--bd);font:inherit;font-size:20px;padding:0 14px;margin:6px 0"><div style="display:flex;gap:8px;flex-wrap:wrap;margin:4px 0 12px">' + [10, 15, 20, 30, 45, 60].map(function (m) { return '<button class="btn sm" data-act="chip" data-m="' + m + '">' + m + ' min</button>'; }).join('') + '</div>';
  if (!a) h += '<div class="row" style="margin-bottom:8px"><button class="ghost" data-act="pomo" data-id="' + esc(id) + '" data-kind="rev">⏱ ' + tt('Lancer un Pomodoro', 'بدء جلسة بومودورو') + '</button></div><div class="row"><button class="ghost" data-act="close">' + tt('Annuler', 'إلغاء') + '</button><button class="big" data-act="revsave" data-id="' + esc(id) + '">✓ ' + tt('Révision faite', 'أنهيت المراجعة') + '</button></div>';
  else h += '<div class="row"><button class="ghost" data-act="revundo" data-id="' + esc(id) + '">' + tt('Annuler la révision', 'إلغاء المراجعة') + '</button><button class="big" data-act="revsave" data-id="' + esc(id) + '">' + tt('Enregistrer', 'حفظ') + '</button></div>';
  sheet(h);
}
function revSave(id) {
  var v = minRead('minIn'); if (v < 0) return toast(tt('Saisissez un nombre de minutes valide.', 'اكتبي عددًا صحيحًا من الدقائق.'));
  var a = revTodayAct(id), was = !!a;
  if (a) a.m = v; else { D.acts.push({ id: uid(), pid: D.cur, ty: 'revision', d: today(), m: v, les: id, subj: '', lb: '', n: '' }); var f = findLesson(cur(), id); if (f) delete f.l.rvAt; }
  save(); closeSheet(); render(); toast(was ? tt('Temps enregistré ✓', 'تم تسجيل الوقت ✓') : tt('Révision faite ✓', 'تمت المراجعة ✓') + (v > 0 ? ' · ' + v + ' min' : ''));
}
function revUndo(id) {
  var a = revTodayAct(id); if (!a) return; var k = D.acts.indexOf(a); D.acts.splice(k, 1); save(); closeSheet(); render();
  toastUndo(tt('Révision annulée', 'أُلغيت المراجعة'), tt('Annuler', 'تراجع'), function () { D.acts.splice(Math.min(k, D.acts.length), 0, a); save(); render(); });
}
function toggleTask(id) {
  var x = null; D.tasks.forEach(function (t) { if (t.id === id) x = t; }); if (!x) return;
  if (x.st && x.les && cur() && findLesson(cur(), x.les)) { studySheet(x.les); return; }
  x.x = !x.x; save(); render();
}

/* ================= rendu : accueil ================= */
function stats(p) {
  var ls = allLessons(p).filter(function (l) { return l.s !== 'skip'; }), std = 0, qc = 0, full = 0;
  ls.forEach(function (l) { if (l.s === 'done') std++; if (l.q) qc++; if (l.s === 'done' && l.q) full++; });
  return { total: ls.length, std: std, qcm: qc, full: full };
}
/* jour « étudié » = minutes saisies, OU une leçon étudiée ce jour-là, OU une révision faite ce jour-là */
/* temps, séries et QCM libres : propres au programme courant (les anciennes saisies sans pid appartiennent au premier programme) */
function myActs() { var first = Object.keys(D.programs)[0] || ''; return D.acts.filter(function (x) { return (x.pid || first) === D.cur; }); }
function studiedDays() {
  var set = {}, p = cur();
  myActs().forEach(function (x) { if ((+x.m || 0) > 0 || x.ty === 'revision') set[x.d] = 1; });
  allLessons(p).forEach(function (l) { if (l.s === 'done' && l.d) set[l.d] = 1; });
  return set;
}
function studyStreak() {
  var set = studiedDays(), td = today(), c = td, n = 0;
  if (!set[c]) c = addDays(c, -1);                 // la série n'est pas perdue tant que la journée n'est pas terminée
  while (n < 1000 && set[c]) { n++; c = addDays(c, -1); }
  return n;
}
function fmtMin(m) { m = Math.round(m); return m >= 60 ? Math.floor(m / 60) + ' h' + (m % 60 ? ' ' + pad(m % 60) : '') : m + ' min'; }
function firstStudyDate() { var f = ''; myActs().forEach(function (x) { if (x.d && (!f || x.d < f)) f = x.d; }); var p = cur(); if (!f && p) f = (p.plan && p.plan.start) || p.start || ''; return f || today(); }
function totalMinutes() { var n = 0; myActs().forEach(function (x) { n += (+x.m || 0); }); return n; }
function fmtTotal(m) { m = Math.round(m); var h = Math.floor(m / 60), r = m % 60; return ar() ? (h ? h + ' س' : '') + (r || !h ? (h ? ' ' : '') + r + ' د' : '') : (h ? h + ' h' : '') + (r || !h ? (h ? ' ' : '') + r + ' min' : ''); }
function minutesOn(a, b) { var n = 0; myActs().forEach(function (x) { if (x.d >= a && x.d <= b) n += (+x.m || 0); }); return n; }
/* chiffres du jour uniquement */
function todayCounts(p) {
  var td = today(), les = 0, qcm = 0, q = 0, seen = {}, planned = 0;
  allLessons(p).forEach(function (l) { if (l.s === 'done' && l.d === td) les++; var sess = 0; (l.qh || []).forEach(function (e) { if (e && e[0] === td) sess += (+e[1] || 0); }); if (sess > 0) { qcm++; q += sess; } else if (l.q && l.qd === td) { qcm++; if (!(l.qh && l.qh.length)) q += (+l.qn || 0); } });
  myActs().forEach(function (x) { if (x.d === td && (x.ty === 'qcm' || x.ty === 'annales') && x.q > 0) q += +x.q; });
  D.tasks.forEach(function (x) { if (x.st && x.les && x.d === td && !seen[x.les]) { var f = findLesson(p, x.les); if (f && f.l.s !== 'skip') { seen[x.les] = 1; planned++; } } });
  return { les: les, qcm: qcm, questions: Math.round(q), planned: planned };
}
function flagBtn(l) { return '<button class="flg' + (l.rv ? ' on' : '') + '" data-act="flag" data-id="' + esc(l.id) + '" aria-label="' + tt('À revoir', 'للمراجعة') + '"><svg class="i"><use href="#i-flag"/></svg></button>'; }
function rowNew(l, late) {
  var dn = l.s === 'done', sp = !dn && l.sp, sm = studyMin(l.id), full = lesFull(l), half = dn && !full;
  return '<div class="it' + (full ? ' done' : '') + (half ? ' half' : '') + (l.q ? ' qdone' : '') + '"><span class="dot"></span><div class="ti"><div class="trow"><b dir="auto" class="lk" data-act="les" data-id="' + esc(l.id) + '">' + esc(l.t) + '</b>' + flagBtn(l) + '</div><div class="meta"><span class="pl' + (late ? ' lt' : '') + '"' + (sp && !late ? ' style="background:#FFF1D6;color:#8A5A00"' : '') + '>' + (half ? '📋 ' + tt('Étudiée · QCM à faire', 'مدروس · QCM متبقٍّ') : sp ? '⏳ ' + (sm ? (ar() ? fmtTotal(sm) : fmtMin(sm)) : tt('Commencée', 'قيد الدراسة')) : late ? tt('En retard', 'متأخر') : tt('Nouvelle leçon', 'درس جديد')) + '</span><div class="acts">' +
    '<button class="bt nv" data-act="study" data-id="' + esc(l.id) + '">' + (dn ? '<svg class="i"><use href="#i-check"/></svg>' : '<svg class="i"><use href="#i-book"/></svg>') + (sp ? tt('Continuer', 'تابعي') : tt('Étudier', 'ادرس')) + '</button>' +
    '<button class="bt qc" data-act="qcm" data-id="' + esc(l.id) + '">QCM' + (l.qn > 0 ? ' · ' + l.qn : '') + '</button></div></div></div></div>';
}
/* leçons étudiées avant aujourd'hui dont le QCM n'est pas encore fait */
function lateQcm(p) {
  var td = today(); return allLessons(p).filter(function (l) { return !l.q && !l.nq && ((l.s === 'done' && isDate(l.d) && l.d < td) || l.qp); }).sort(function (a, b) { return (a.d||'') < (b.d||'') ? -1 : (a.d||'') > (b.d||'') ? 1 : 0; });
}
function rowQcmLate(l) {
  return '<div class="it"><span class="dot"></span><div class="ti"><div class="trow"><b dir="auto" class="lk" data-act="les" data-id="' + esc(l.id) + '">' + esc(l.t) + '</b>' + flagBtn(l) + '</div><div class="meta"><span class="pl lt">' + (l.qp ? (l.qt > 0 ? (l.qn || 0) + ' / ' + l.qt + tt(' · reste ', ' · بقي ') + Math.max(0, l.qt - (l.qn || 0)) : (l.qn || 0) + tt(' résolues · à continuer', ' محلولة · للمتابعة')) : tt('Étudiée le ', 'دُرست في ') + esc(fshort(l.d))) + '</span><div class="acts"><button class="bt qc" data-act="qcm" data-id="' + esc(l.id) + '">QCM</button></div></div></div></div>';
}
function rowRev(l, pill, dn) {
  return '<div class="it' + (dn ? ' done' : '') + '"><span class="dot"></span><div class="ti"><div class="trow"><b dir="auto" class="lk" data-act="les" data-id="' + esc(l.id) + '">' + esc(l.t) + '</b>' + flagBtn(l) + '</div><div class="meta"><span class="pl">' + esc(pill) + '</span><div class="acts"><button class="bt qc" data-act="qcmrv" data-id="' + esc(l.id) + '">QCM</button><button class="bt gr" data-act="revise" data-id="' + esc(l.id) + '"><svg class="i"><use href="#i-check"/></svg>' + tt('Réviser', 'راجع') + '</button></div></div></div></div>';
}
/* ajuste la taille du grand nombre de jours pour qu'il ne dépasse jamais (même avec une police agrandie sur le téléphone) */
function gaugeFrac(p, td, exam) { try { var st = p && p.plan && p.plan.start; if (!st || !exam || !isDate(st)) return 0; var tot = daysBetween(st, exam), el = daysBetween(st, td); return tot > 0 ? Math.max(0, Math.min(1, el / tot)) : 0; } catch (e) { return 0; } }
function setGauge(pct, frac) { var b = $('pctBar'); if (b) b.style.width = Math.max(0, Math.min(100, pct)) + '%'; var g = $('gArc'); if (g) g.setAttribute('stroke-dasharray', (235.6 * Math.max(0.012, frac)).toFixed(1) + ' 314.2'); }
function fitHome() {
  try {
    var big = document.querySelector('.sit .big'), box = document.querySelector('.sit .l'), ico = document.querySelector('.sit .ico'); if (!big || !box || big.offsetParent === null) return;
    big.style.fontSize = ''; if (ico) ico.style.display = '';
    var fs = parseFloat(getComputedStyle(big).fontSize) || 36, g = 0;
    var over = function () { var lim = box.getBoundingClientRect().right - 1, mx = big.getBoundingClientRect().right; for (var i = 0; i < big.children.length; i++) mx = Math.max(mx, big.children[i].getBoundingClientRect().right); return mx > lim || big.scrollWidth > big.clientWidth + 1; };
    while (over() && fs > 16 && g++ < 40) { fs -= 1; big.style.fontSize = fs + 'px'; if (fs < 26 && ico) ico.style.display = 'none'; }
  } catch (e) { }
}
window.addEventListener('resize', function () { fitHome(); });
/* message d'accueil (en haut de l'accueil) : texte par défaut selon l'heure, ou texte choisi dans Réglages */
var HIMAX = 120;
function hiDefault() {
  var h = new Date().getHours(), soir = h >= 18 || h < 5;
  return tt((soir ? 'Bonsoir' : 'Bonjour') + ' 👋 Bon courage pour vos études ✨', (soir ? 'مساء الخير' : 'صباح الخير') + ' 👋 بالتوفيق في دراستك ✨');
}
function hiText() { return (D.hi || '').trim() || hiDefault(); }
function hiSheet() {
  var sug = [tt('Bienvenue ! Une leçon à la fois 🌸', 'مرحبًا! درس بعد درس 🌸'), tt('Bonjour Dr ! On continue ✨', 'صباح الخير يا دكتورة! نواصل ✨'), tt('Courage, ton objectif t’attend 🏆', 'بالتوفيق، هدفك في انتظارك 🏆')];
  SHR = hiSheet;
  sheet('<h3>👋 ' + tt('Message d’accueil', 'رسالة الترحيب') + '</h3><p class="sub" style="margin-bottom:6px">' + tt('S’affiche en haut de l’accueil. Laissez vide pour le message par défaut (Bonjour / Bonsoir selon l’heure).', 'تظهر في أعلى الصفحة الرئيسية. اتركيها فارغة لتظهر الرسالة الافتراضية (صباح/مساء الخير حسب الوقت).') + '</p>' +
    '<textarea id="hiIn" dir="auto" maxlength="' + HIMAX + '" rows="2" placeholder="' + esc(hiDefault()) + '" style="width:100%;border-radius:14px;border:1.5px solid var(--bd);font:inherit;font-size:16px;padding:10px 12px;margin:6px 0;resize:none">' + esc(D.hi || '') + '</textarea>' +
    '<div class="sub" style="margin:2px 0 4px">' + tt('Idées :', 'اقتراحات:') + '</div><div style="display:flex;flex-direction:column;gap:6px;margin-bottom:8px">' + sug.map(function (x) { return '<button class="btn sm" style="text-align:start;height:auto;min-height:38px;padding:7px 14px;line-height:1.3;white-space:normal" dir="auto" data-act="hichip" data-v="' + esc(x) + '">' + esc(x) + '</button>'; }).join('') + '<button class="btn sm" data-act="hichip" data-v="">↺ ' + tt('Message par défaut', 'الرسالة الافتراضية') + '</button></div>' +
    '<label class="strow" style="cursor:pointer;display:flex;align-items:center;gap:12px"><span class="si">👁️</span><span class="stx"><b>' + tt('Afficher le message', 'إظهار الرسالة') + '</b></span><input type="checkbox" id="hiOn"' + (D.hiOff ? '' : ' checked') + ' style="width:22px;height:22px;accent-color:var(--btn)"></label>' +
    '<div class="row"><button class="ghost" data-act="close">' + tt('Annuler', 'إلغاء') + '</button><button class="big" data-act="hisave">' + tt('Enregistrer', 'حفظ') + '</button></div>');
}
/* objectif personnel (carte « Mon objectif » en haut de l'accueil) : vide = texte par défaut */
var AIMMAX = 120, AIMRMAX = 20;
function aimText() { return (D.aim || '').trim(); }
function aimRank() { return D.aimR === '-' ? '' : (D.aimR || '').trim(); }
function aimSheet() {
  SHR = aimSheet;
  var inp = 'width:100%;border-radius:14px;border:1.5px solid var(--bd);font:inherit;font-size:16px;padding:10px 12px;margin:6px 0';
  sheet('<h3>🏆 ' + tt('Mon objectif', 'هدفي') + '</h3><p class="sub" style="margin-bottom:6px">' + tt('Indiquez le classement que vous visez. Il s’affiche en grand en haut de l’accueil.', 'حدّدي المرتبة التي تطمحين إليها، وستظهر بوضوح في أعلى الصفحة الرئيسية.') + '</p>' +
    '<label class="sub">' + tt('Classement visé (ex. TOP 20)', 'المرتبة المطلوبة (مثلًا TOP 20)') + '</label><input id="aimRIn" dir="auto" maxlength="' + AIMRMAX + '" placeholder="TOP 20" value="' + esc(aimRank()) + '" style="' + inp + ';height:50px;font-size:20px;font-weight:700">' +
    '<label class="sub">' + tt('Une phrase en plus (facultatif)', 'جملة إضافية (اختياري)') + '</label><textarea id="aimIn" dir="auto" maxlength="' + AIMMAX + '" rows="2" placeholder="' + esc(tt('Laisser vide pour n’afficher que le classement', 'اتركيها فارغة لإظهار المرتبة فقط')) + '" style="' + inp + ';resize:none">' + esc(D.aim || '') + '</textarea>' +
    '<label class="strow" style="cursor:pointer;display:flex;align-items:center;gap:12px"><span class="si">👁️</span><span class="stx"><b>' + tt('Afficher la carte sur l’accueil', 'إظهار البطاقة في الرئيسية') + '</b></span><input type="checkbox" id="aimOn"' + (D.aimOff ? '' : ' checked') + ' style="width:22px;height:22px;accent-color:var(--btn)"></label>' +
    '<div class="row"><button class="ghost" data-act="close">' + tt('Annuler', 'إلغاء') + '</button><button class="big" data-act="aimsave">' + tt('Enregistrer', 'حفظ') + '</button></div>');
}
/* liste des leçons en retard, puis le bouton de replanification */
function lateSheet() {
  var p = cur(); if (!p) return; var ll = lateLessons(p); SHR = lateSheet;
  var h = '<h3>⚠️ ' + tt(ll.length + ' leçon(s) en retard', ll.length + ' درس متأخر') + '</h3><p class="sub" style="margin-bottom:6px">' + tt('Dans l’ordre du plan. Touchez une leçon pour l’ouvrir.', 'حسب ترتيب الخطة. اضغطي على درس لفتحه.') + '</p>';
  h += ll.map(function (o) { return '<div style="display:flex;align-items:center;gap:8px;padding:9px 0;border-top:1px solid var(--bd)"><button data-act="les" data-id="' + esc(o.l.id) + '" style="flex:1;min-width:0;text-align:start"><b dir="auto" style="display:block;font-weight:500;font-size:14px;line-height:1.3">' + esc(o.l.t) + '</b><small class="sub">' + tt('prévue le ', 'مقررة يوم ') + esc(fdate(o.d)) + ' · ' + tt('retard : ', 'تأخّر: ') + daysBetween(o.d, today()) + tt(' j', ' يوم') + '</small></button><button class="bt nv" data-act="study" data-id="' + esc(o.l.id) + '" style="flex:none">' + tt('Étudier', 'ادرسي') + '</button></div>'; }).join('') || '<p class="sub">' + tt('Aucune leçon en retard 🎉', 'لا توجد دروس متأخرة 🎉') + '</p>';
  if (ll.length) h += '<button class="btn pr wide" style="margin-top:12px" data-act="replan">📅 ' + tt('Replanifier (plan de rattrapage)', 'إعادة جدولة الخطة (خطة الاستدراك)') + '</button><p class="sub" style="margin:6px 2px 0">' + tt('Les leçons restantes sont décalées vers l’avant, dans le même ordre. Un aperçu s’affiche avant toute modification.', 'تُزاح الدروس المتبقية إلى الأمام بنفس الترتيب. يظهر عرض مسبق قبل أي تغيير.') + '</p>';
  h += '<div class="row" style="margin-top:12px"><button class="ghost" data-act="close">' + tt('Fermer', 'إغلاق') + '</button></div>';
  sheet(h);
}
/* tâches du jour dans une fenêtre : copie de la carte « Vos tâches d'aujourd'hui » (mêmes boutons) */
function tasksSheet() {
  SHR = tasksSheet; var td = $('today'); if (!td) return;
  var parts = ['qLate', 'noProg', 'empty', 'secNew', 'secQcm', 'secRev'].map(function (k) { var e = $(k); return e && !e.hidden ? e.outerHTML : ''; }).join('');
  parts = parts.replace(/\sid="[^"]*"/g, '');
  sheet('<h3>' + icHtml('today', '📋') + tt('Mes tâches d’aujourd’hui', 'مهامي اليوم') + '</h3><div class="sub" style="margin:-2px 0 8px">' + esc(fmt(today(), { weekday: 'long', day: 'numeric', month: 'long' })) + '</div><div class="td" style="padding:0;border:0;box-shadow:none;background:none">' + parts + '</div>' +
    '<div class="row" style="margin-top:12px"><button class="ghost" data-act="close">' + tt('Fermer', 'إغلاق') + '</button><button class="big" data-act="tab" data-tab="plan">' + tt('Voir le plan', 'عرض الخطة') + '</button></div>');
}
function renderHome() {
  var p = cur(), td = today(), now = new Date();
  $('todayDate').textContent = fmt(td, { weekday: 'long', day: 'numeric', month: 'long' }) + ' 📋'; $('todayDate').setAttribute('data-act', 'dayopen'); $('todayDate').setAttribute('data-d', td); $('todayDate').style.cursor = 'pointer';
  var hl = $('hello'); if (hl) { hl.hidden = !!D.hiOff; $('helloTxt').textContent = hiText(); }
  var am = $('aim'); if (am) { am.hidden = !!D.aimOff; var at0 = aimText(), ar0 = aimRank(), rko = !at0 && !!ar0; $('aimTxt').textContent = at0 || ar0 || tt('Touchez ici pour indiquer le classement visé ✍️', 'اضغطي هنا لتحديد المرتبة التي تطمحين إليها ✍️'); am.classList.toggle('empty', !at0 && !ar0); am.classList.toggle('rkonly', rko); $('aimRk').textContent = ar0; $('aimRk').hidden = !ar0 || rko; }
  var aw = $('aimw'); if (aw && am && hl) { aw.hidden = am.hidden && hl.hidden; aw.classList.toggle('empty', !am.hidden && !aimText() && !aimRank()); }
  var tm = minutesOn(td, td);
  $('nMin').textContent = ar() ? fmtTotal(tm) : fmtMin(tm); $('minU').textContent = '';
  var sk = studyStreak(), mt = minutesOn(td, td);
  $('fsV').textContent = sk; $('fsL').textContent = ar() ? (sk === 1 ? 'يوم متواصل' : sk === 2 ? 'يومان متواصلان' : sk >= 3 && sk <= 10 ? 'أيام متواصلة' : 'يومًا متواصلًا') : (sk > 1 ? 'jours de suite' : 'jour de suite');
  var tt0 = totalMinutes();
  var qt = qcmTotals(p); $('fmV').textContent = ar() ? fmtTotal(tt0) : fmtMin(tt0); $('fmL').textContent = ar() ? 'إجمالي الوقت' : 'temps au total';
  $('fqV').textContent = qt.qs > 0 ? qt.qs : qt.done; $('fqL').textContent = ar() ? 'QCM محلولة' : 'QCM résolus';
  $('progName').textContent = p ? p.name : tt('Aucun programme', 'لا يوجد برنامج');
  var exam = p ? ((p.plan && p.plan.exam) || p.target || '') : '';
  $('days').textContent = exam ? Math.max(0, daysBetween(td, exam)) : '—'; $('examDate').textContent = exam ? fdate(exam) : '—';
  var np = $('noProg'), lateBtn = $('lateBtn');
  if (!p) {
    $('pace').hidden = true; $('bkBanner').hidden = true; $('wgCard').hidden = true;
    $('ringSub').textContent = ''; $('nLec').textContent = '0'; $('nQcm').textContent = '0'; $('sbLec').textContent = ''; $('sbQcm').textContent = ''; $('pct').textContent = '0%'; setGauge(0, 0);
    $('sampleNote').hidden = true; lateBtn.hidden = true; if ($('qaCnt')) $('qaCnt').hidden = true; if ($('qLate')) $('qLate').hidden = true; if ($('secQcm')) $('secQcm').hidden = true; $('secNew').hidden = true; $('secRev').hidden = true; $('empty').hidden = true; $('cnt').textContent = '0';
    np.hidden = false; np.innerHTML = '<p>' + tt('Aucun programme pour l’instant. Importez la sauvegarde de l’ancienne version pour retrouver vos leçons, ou essayez avec un exemple.', 'لا يوجد برنامج بعد. استوردي النسخة الاحتياطية من الإصدار القديم لتجدي دروسك، أو جرّبي مثالًا.') + '</p><button class="btn pr" data-act="backup">' + tt('Importer ma sauvegarde', 'استيراد نسختي الاحتياطية') + '</button><button class="btn" data-act="sample">' + tt('Essayer avec un exemple', 'تجربة بمثال') + '</button>';
    return;
  }
  var sn = $('sampleNote'); sn.hidden = !/^demo/.test(p.id); sn.textContent = tt('Aperçu : données d\u2019exemple', 'معاينة: بيانات تجريبية');
  np.hidden = true; $('secNew').hidden = false; $('secRev').hidden = false;
  var st = stats(p), pct = st.total ? st.std / st.total * 100 : 0;
  var tdl = todayCounts(p);
  $('nLec').textContent = tdl.les; $('nQcm').textContent = tdl.questions || tdl.qcm;
  $('sbLec').textContent = tdl.planned ? (ar() ? ('من أصل ' + tdl.planned + ' مقررة') : ('sur ' + tdl.planned + (tdl.planned > 1 ? ' prévues' : ' prévue'))) : (ar() ? 'لا شيء مقرر' : 'aucune prévue');
  $('sbQcm').textContent = tdl.qcm ? (ar() ? ('في ' + tdl.qcm + (tdl.qcm > 2 ? ' دروس' : ' درس')) : ('dans ' + tdl.qcm + (tdl.qcm > 1 ? ' leçons' : ' leçon'))) : '\u00a0';
  var rvN = reviewedToday(p).length, rvT = rvN + reviewsDue(p).length;
  $('nRevD').textContent = rvN; $('sbRev').textContent = rvT ? (ar() ? ('من أصل ' + rvT + ' مقررة') : ('sur ' + rvT + (rvT > 1 ? ' prévues' : ' prévue'))) : (ar() ? 'لا شيء مقرر' : 'aucune prévue');
  paceInfo(p); backupBanner(p); goalCard(p);
  $('ringSub').innerHTML = '<b>' + st.std + '</b> / ' + st.total + '<small>' + tt('leçons terminées', 'درسًا منجزًا') + '</small>';
  $('pct').textContent = (pct > 0 && pct < 10 ? Math.round(pct * 10) / 10 : Math.round(pct)).toLocaleString(loc()) + (ar() ? '%' : '\u00a0%'); setGauge(pct, gaugeFrac(p, td, exam));
  /* grand bandeau orange : seulement pour les leçons en retard (elles demandent une replanification) ;
     QCM en retard : petite ligne lavande dans la carte des tâches */
  var late = lateLessons(p), lq = lateQcm(p); lateBtn.hidden = !late.length;
  $('lateTitle').textContent = late.length ? (ar() ? (late.length + ' درسًا متأخرًا') : (late.length + ' leçon(s) en retard')) : '';
  var ql = $('qLate'); if (ql) { ql.hidden = !lq.length; ql.innerHTML = lq.length ? '<span>📋 ' + (ar() ? (lq.length + ' QCM للإنجاز (دروس مدروسة)') : (lq.length + ' QCM à faire (leçons étudiées)')) + '</span><svg class="i chev"><use href="#i-chev"/></svg>' : ''; }
  var sq = $('secQcm'); if (sq) sq.hidden = true;  /* la carte « QCM à faire » est maintenant dans l'onglet Révisions */
  // leçons du jour (tâches auto prévues aujourd'hui)
  var seen = {}, news = [], pend = 0;
  D.tasks.forEach(function (x) { if (x.st && x.les && x.d === td && !seen[x.les]) { var f = findLesson(p, x.les); if (f && f.l.s !== 'skip') { seen[x.les] = 1; news.push(f.l); } } });
  var h = '';
  news.forEach(function (l) { if (!lesFull(l)) pend++; h += rowNew(l, false); });
  $('listNew').innerHTML = h || '<div class="sub" style="padding:6px 2px 8px">' + tt('Aucune nouvelle leçon prévue aujourd’hui.', 'لا توجد دروس جديدة مقررة اليوم.') + '</div>';
  // révisions
  var rv = reviewsDue(p), rdone = reviewedToday(p), lim = 6; h = '';
  rv.slice(0, lim).forEach(function (o) { pend++; h += rowRev(o.l, 'J+' + o.iv + (o.due < td ? (ar() ? ' · متأخر' : ' · retard') : ''), false); });
  if (rv.length > lim) { pend += rv.length - lim; h += '<div class="sub" style="padding:6px 2px 8px"><button class="btn sm" data-act="tab" data-tab="rev">' + tt('+ ' + (rv.length - lim) + ' autres révisions', '+ ' + (rv.length - lim) + ' مراجعات أخرى') + '</button></div>'; }
  rdone.forEach(function (l) { h += rowRev(l, tt('Fait', 'تمّت'), true); });
  var oaN = overdueAll(p).length; if (oaN >= 10) h += motivHtml(oaN);
  var lrN = lateReviews(p).length; if (lrN) h += '<div class="sub" style="padding:6px 2px 8px">⏳ ' + (ar() ? (lrN + ' مراجعة متأخرة ستُستأنف يوم الراحة (أو افتحي تبويب المراجعات لإنجازها الآن)') : (lrN + ' révision(s) en retard reprises le jour de repos (ou ouvrez l’onglet Révisions pour les faire maintenant)')) + '</div>';
  $('listRev').innerHTML = h || '<div class="sub" style="padding:6px 2px 8px">' + tt('Aucune révision due aujourd’hui.', 'لا توجد مراجعات مستحقة اليوم.') + '</div>';
  $('cnt').textContent = pend + (ar() ? ' مهام' : (pend > 1 ? ' tâches' : ' tâche'));
  var qc = $('qaCnt'); if (qc) { qc.textContent = pend; qc.hidden = !(pend > 0); }
  var em = $('empty'), nxD = ''; D.tasks.forEach(function (t) { if (t.st && !t.x && t.d > td && (!nxD || t.d < nxD)) nxD = t.d; });
  celCheck(p, news, rdone, pend);
  var nothing = pend === 0 && !news.length && !rdone.length;
  if (nothing && nxD) { em.hidden = false; em.textContent = ar() ? ('تبدأ دروسك في ' + fdate(nxD) + ' إن شاء الله. استعدي وارتاحي اليوم 🌙') : ('Votre plan commence le ' + fdate(nxD) + '. Reposez-vous, à bientôt ! 🌙'); }
  else { em.hidden = pend > 0 || !(news.length || rdone.length); em.textContent = ar() ? 'أحسنتِ! أنهيتِ مهام اليوم 🎉' : 'Bravo ! Les tâches du jour sont terminées 🎉'; }
}


/* ---- célébration : fin de journée (leçons + révisions + QCM) et fin de programme ---- */
var prevAll = null, prevProg = null, celN = 0;
var CEL = [
  { fr: ['Bravo Docteur ! 🎉', 'Vous avez terminé toutes les tâches d’aujourd’hui : leçons, révisions et QCM. Chaque journée comme celle-ci vous rapproche de l’examen.'], ar: ['أحسنتِ يا دكتورة! 🎉', 'أنهيتِ كل مهام اليوم: الدروس والمراجعات وأسئلة QCM. كل يوم مثل هذا يقرّبك من الامتحان.'] },
  { fr: ['Journée accomplie ! 🌟', 'La régularité vaut mieux que l’intensité. Reposez-vous, vous l’avez bien mérité : l’examen se prépare jour après jour.'], ar: ['يوم منجَز! 🌟', 'الاستمرارية أقوى من الشدّة. ارتاحي، فقد استحققتِ ذلك، فالامتحان يُحضَّر يومًا بعد يوم.'] },
  { fr: ['Quelle belle journée ! 💪', 'Une leçon après l’autre, vous construisez votre réussite à l’examen. Continuez ainsi, in châ’ Allah.'], ar: ['يوم رائع! 💪', 'درسًا بعد درس تبنين نجاحك في الامتحان. واصلي هكذا إن شاء الله.'] }
];
var CELP = { fr: ['Félicitations Docteur ! 🎓', 'Vous avez terminé toutes les leçons et toutes les questions du programme. Bravo pour votre persévérance et tous ces efforts. Nous espérons de tout cœur que vous réussirez l’examen, in châ’ Allah !'], ar: ['مبروك يا دكتورة! 🎓', 'أنهيتِ كل دروس البرنامج وكل أسئلته. بارك الله في مجهودك وصبرك، ونسأل الله لكِ التوفيق والنجاح في الامتحان إن شاء الله!'] };
function celChips(items) { return '<div class="cs">' + items.filter(Boolean).map(function (x) { return '<span><b>' + esc(x[0]) + '</b>' + esc(x[1]) + '</span>'; }).join('') + '</div>'; }
function celebrate(kind) {
  if ($('cel')) return;
  var p = cur(), prog = kind === 'prog', m = prog ? CELP[D.lang] : CEL[celN++ % CEL.length][D.lang], chips = '';
  if (p) {
    if (prog) { var st = stats(p), qt = qcmTotals(p); chips = celChips([[String(st.std), tt('leçons', 'درسًا')], [String(qt.qs > 0 ? qt.qs : qt.done), 'QCM'], [ar() ? fmtTotal(totalMinutes()) : fmtMin(totalMinutes()), tt('d’étude', 'دراسة')]]); }
    else { var tc = todayCounts(p), tmn = minutesOn(today(), today()); chips = celChips([[String(tc.les), tt('leçons', 'دروس')], [String(tc.questions || tc.qcm), 'QCM'], tmn > 0 ? [ar() ? fmtTotal(tmn) : fmtMin(tmn), tt('d’étude', 'دراسة')] : null]); }
  }
  var cols = ['#F2A03A', '#2447A8', '#0E8F63', '#E86FA0', '#7A5AD6', '#F5C542', '#27B5E0'], c = '', n = prog ? 70 : 42;
  for (var i = 0; i < n; i++) { var sh = i % 3, w = sh === 0 ? 9 : sh === 1 ? 7 : 12, h = sh === 0 ? 15 : sh === 1 ? 7 : 5, br = sh === 1 ? '50%' : '2px';
    c += '<i style="left:' + Math.round(Math.random() * 100) + '%;width:' + w + 'px;height:' + h + 'px;border-radius:' + br + ';background:' + cols[i % cols.length] + ';animation-duration:' + (2.4 + Math.random() * 2.4).toFixed(2) + 's;animation-delay:' + (Math.random() * 1).toFixed(2) + 's"></i>'; }
  var d = document.createElement('div'); d.id = 'cel'; d.className = 'cel' + (prog ? ' pg2' : ''); d.setAttribute('role', 'dialog');
  d.innerHTML = c + '<div class="cc"><div class="hd2"><div class="medal"><span>' + (prog ? '🏅' : '🏆') + '</span></div><u class="sp1">✦</u><u class="sp2">✦</u><u class="sp3">✦</u></div><div class="bd2"><h2>' + esc(m[0]) + '</h2><p>' + esc(m[1]) + '</p>' + chips + '<button class="ok" data-act="celclose">' + (prog ? tt('Alhamdulillah !', 'الحمد لله!') : tt('Merci !', 'شكرًا!')) + '</button></div></div>';
  document.body.appendChild(d);
  setTimeout(function () { var x = $('cel'); if (x) x.remove(); }, prog ? 25000 : 14000);
}
function celCheck(p, news, rdone, pend) {
  var tdl = news.every(function (l) { return l.s === 'done' && l.q; }), all = pend === 0 && tdl && (news.length > 0 || rdone.length > 0);
  var ls = allLessons(p).filter(function (l) { return l.s !== 'skip'; }), prog = ls.length > 0 && ls.every(function (l) { return l.s === 'done' && l.q; });
  if (prevProg === false && prog) celebrate('prog'); else if (prevAll === false && all && !prog) celebrate('day');
  prevAll = all; prevProg = prog;
}

/* ================= rendu : plan ================= */
function dayRows(p, d, tasks, rev) {
  var td = today(), h = '';
  tasks.forEach(function (x) {
    var late = !x.x && x.d < td && x.st;
    var lf0 = x.st && x.les && findLesson(cur(), x.les);
    h += '<div class="tk' + (x.x && (!lf0 || lesFull(lf0.l)) ? ' dn' : '') + '"><button class="ck" data-act="task" data-id="' + esc(x.id) + '" aria-label="ok"><svg class="i"><use href="#i-check"/></svg></button><div class="tt' + (x.st && x.les ? ' lk' : '') + '" dir="auto"' + (x.st && x.les ? ' data-act="les" data-id="' + esc(x.les) + '"' : '') + '>' + esc(x.t) + '</div>' + (late ? '<span class="tag">' + tt('En retard', 'متأخر') + '</span>' : '') + '</div>';
  });
  return h;
}
function revRows(list) {
  if (!list || !list.length) return '';
  var h = list.slice(0, 30).map(function (l) { return '<div class="tk rvw"><svg class="i"><use href="#i-refresh"/></svg><div class="tt lk" dir="auto" data-act="les" data-id="' + esc(l.id) + '">' + esc(l.t) + '</div><span class="tag rg">' + tt('Révision', 'مراجعة') + '</span><button class="mvb" data-act="rvmove" data-id="' + esc(l.id) + '" aria-label="' + tt('Déplacer', 'نقل') + '">⇄</button></div>'; }).join('');
  if (list.length > 30) h += '<div class="sub" style="padding:0 6px 6px">' + tt('+ ' + (list.length - 30) + ' autres révisions', '+ ' + (list.length - 30) + ' مراجعات أخرى') + '</div>';
  return h;
}
/* ---- Révision finale : suggestion en lecture seule pour les dernières semaines (rien n'est enregistré, l'ordre du plan ne change pas) ---- */
function finalPlan(p) {
  var pl = p && p.plan, exam = (pl && pl.exam) || (p && p.target) || '';
  if (!isDate(exam)) return { err: 'noexam' };
  var fin = pl && pl.fin != null ? +pl.fin : 6; if (!(fin > 0)) return { err: 'nofin' };
  var fs = addDays(exam, -7 * fin), td = today(), start = fs > td ? fs : td, end = addDays(exam, -1);
  if (start > end) return { err: 'past' };
  var days = []; for (var d = start; d <= end; d = addDays(d, 1)) { if (!isRestDay(p, d) && !isOffDay(d)) days.push(d); }
  var ls = allLessons(p).filter(function (l) { return l.s !== 'skip'; });
  var isPri = function (l) { var sc = qhScore(l); return !!l.rv || !!(sc && sc.g >= WEAK_MIN && sc.pct < WEAK_PCT); };
  var pri = ls.filter(isPri), rest = ls.filter(function (l) { return !isPri(l); }), all = pri.concat(rest);
  var asg = days.length ? all.map(function (l, i) { return { l: l, pri: i < pri.length, d: days[Math.min(days.length - 1, Math.floor(i * days.length / all.length))] }; }) : [];
  return { fs: fs, start: start, end: end, exam: exam, fin: fin, days: days.length, n: all.length, np: pri.length, per: days.length ? all.length / days.length : 0, asg: asg, started: fs <= td };
}
function finalSheet() {
  SHR = function () { finalSheet(); };
  var p = cur(); if (!p) return; var f = finalPlan(p), h = '<h3>' + icHtml('final', '🏁') + tt('Révision finale', 'المراجعة النهائية') + '</h3>';
  if (f.err) {
    h += '<p class="sub">' + (f.err === 'noexam' ? tt('Indiquez d’abord la date de l’examen (bouton « Replanifier »).', 'حدّدي أولًا تاريخ الامتحان (زر «إعادة الجدولة»).') : f.err === 'nofin' ? tt('Aucune semaine de révision finale n’est prévue dans les paramètres du plan.', 'لا توجد أسابيع مراجعة نهائية في إعدادات الخطة.') : tt('La date de l’examen est passée.', 'تاريخ الامتحان قد مضى.')) + '</p>';
    sheet(h + '<div class="row"><button class="ghost" data-act="close">' + tt('Fermer', 'إغلاق') + '</button></div>'); return;
  }
  var per = Math.round(f.per * 10) / 10;
  h += '<p class="sub" style="margin:0 0 8px">' + tt('Les ' + f.fin + ' dernières semaines avant l’examen : du ', 'آخر ' + f.fin + ' أسابيع قبل الامتحان: من ') + '<b>' + esc(fmt(f.start, { day: 'numeric', month: 'long' })) + '</b>' + tt(' au ', ' إلى ') + '<b>' + esc(fmt(f.end, { day: 'numeric', month: 'long', year: 'numeric' })) + '</b>.</p>' +
    '<div class="kpis"><div><b>' + f.n + '</b><span>' + tt('leçons', 'درسًا') + '</span></div><div><b>' + f.days + '</b><span>' + tt('jours', 'يومًا') + '</span></div><div><b>' + per.toLocaleString(loc()) + '</b><span>' + tt('leçons / jour', 'درس / يوم') + '</span></div></div>' +
    '<p class="sub" style="margin:8px 0">' + tt('Suggestion : d’abord les ' + f.np + ' leçons prioritaires (🚩 à revoir ou QCM < ' + WEAK_PCT + ' %), puis toutes les autres. Chaque groupe garde l’ordre du programme. Le jour de repos et les jours sans étude sont laissés libres.', 'اقتراح: أولًا الدروس ذات الأولوية (' + f.np + ') (🚩 للمراجعة أو QCM أقل من ' + WEAK_PCT + '%)، ثم كل الدروس الأخرى. كل مجموعة تحافظ على ترتيب البرنامج. يوم الراحة وأيام بلا دراسة تبقى فارغة.') + '</p>' +
    '<p class="sub" style="margin:0 0 10px">' + tt('C’est seulement un aperçu : rien n’est enregistré et votre plan d’étude ne change pas.', 'هذه معاينة فقط: لا يُحفظ شيء ولا تتغيّر خطة دراستك.') + '</p>';
  if (f.per > 12) h += '<div class="warnc" style="margin-bottom:10px"><b>' + tt('Charge élevée : plus de 12 leçons par jour.', 'حمل مرتفع: أكثر من 12 درسًا في اليوم.') + '</b></div>';
  if (!f.days) h += '<p class="sub">' + tt('Aucun jour disponible dans cette période.', 'لا توجد أيام متاحة في هذه الفترة.') + '</p>';
  var wk = {}, order = []; f.asg.forEach(function (a) { var m = mondayOf(a.d); if (!wk[m]) { wk[m] = []; order.push(m); } wk[m].push(a); });
  var td = today();
  order.forEach(function (m) {
    var arr = wk[m], np = arr.filter(function (a) { return a.pri; }).length, open = m === mondayOf(td) || (order[0] === m && m > td);
    h += '<details' + (open ? ' open' : '') + ' style="border-top:1px solid var(--bd);padding:8px 2px"><summary style="cursor:pointer;font-weight:600;color:var(--navy)">' + tt('Semaine du ', 'أسبوع ') + esc(fshort(m)) + ' · ' + arr.length + ' ' + tt('leçons', 'درسًا') + (np ? ' · 🚩 ' + np : '') + '</summary>';
    var lastD = '';
    arr.forEach(function (a) {
      if (a.d !== lastD) { lastD = a.d; h += '<div class="sub" style="margin:8px 0 2px;font-weight:600">' + esc(fmt(a.d, { weekday: 'long', day: 'numeric', month: 'short' })) + '</div>'; }
      h += '<div dir="auto" class="lk" data-act="les" data-id="' + esc(a.l.id) + '" style="padding:3px 0;font-size:14px">' + (a.pri ? '🚩 ' : '• ') + esc(a.l.t) + '</div>';
    });
    h += '</details>';
  });
  sheet(h + '<div class="row" style="margin-top:12px"><button class="ghost" data-act="close">' + tt('Fermer', 'إغلاق') + '</button></div>');
}
function finalBtn(p) { return p && p.plan ? '<div style="margin:-4px 0 12px"><button class="btn wide" data-act="finalrev">🏁 ' + tt('Révision finale (dernières semaines)', 'المراجعة النهائية (الأسابيع الأخيرة)') + '</button></div>' : ''; }
function planHead(p, late) {
  var h = pageTitle(icHtml('plan', '📅'), tt('Plan d’étude', 'خطة الدراسة')) + planSearchHtml() + '<div class="seg"><div class="chips"><button data-act="pm" data-v="w" class="' + (U.pm === 'w' ? 'on' : '') + '">' + tt('Semaine', 'أسبوع') + '</button><button data-act="pm" data-v="m" class="' + (U.pm === 'm' ? 'on' : '') + '">' + tt('Mois', 'شهر') + '</button></div></div>';
  if (late.length) {
    h += '<div class="warnc"><b>' + (ar() ? late.length + ' درسًا متأخرًا' : late.length + ' leçon(s) en retard') + '</b><div class="sub" style="margin-bottom:8px">' + tt('Les leçons non faites seront décalées vers l’avant, dans le même ordre. Vous verrez un aperçu avant toute modification.', 'ستُزاح الدروس غير المنجزة إلى الأمام بنفس الترتيب. سترين معاينة قبل أي تعديل.') + '</div><button class="btn pr wide" data-act="replan">' + tt('Replanifier depuis aujourd’hui (ordre conservé)', 'إعادة الجدولة من اليوم (مع حفظ الترتيب)') + '</button></div>';
  } else {
    /* plus compact : les deux boutons sur une seule ligne */
    h += '<div style="display:flex;gap:8px;margin-bottom:12px"><button class="btn" style="flex:1;min-width:0" data-act="replan">' + (p.plan ? tt('Replanifier', 'إعادة الجدولة') : tt('Générer le plan', 'إنشاء الخطة')) + '</button>' +
      '<button class="btn" style="flex:1;min-width:0" data-act="offsheet">' + tt('Jours sans étude', 'أيام بلا دراسة') + (D.off && D.off.length ? ' · ' + D.off.length : '') + '</button></div>';
    return h + finalBtn(p);
  }
  h += '<div style="margin:-4px 0 12px"><button class="btn wide" data-act="offsheet">' + tt('Jours sans étude (gardes, voyage…)', 'أيام بلا دراسة (حراسة، سفر…)') + (D.off && D.off.length ? ' · ' + D.off.length : '') + '</button></div>';
  return h + finalBtn(p);
  return h;
}
function pageTitle(ic, t) { return '<div class="ptt"><div class="pi">' + ic + '</div><h2>' + t + '</h2></div>'; }
function renderPlan() {
  var p = cur(), box = $('tab-plan');
  if (!p) { box.innerHTML = noProgCard(); return; }
  var late = lateLessons(p), td = today(), rl = revByDay(p), rev = {}, h = planHead(p, late); Object.keys(rl).forEach(function (k) { rev[k] = rl[k].length; });
  if (!U.pw) U.pw = mondayOf(td); if (!U.pmo) U.pmo = td.slice(0, 7) + '-01';
  if (U.pm === 'w') {
    var tl = 0, tr = 0; for (var i = 0; i < 7; i++) { var dd = addDays(U.pw, i); tl += D.tasks.filter(function (x) { return x.d === dd && x.st; }).length; tr += rev[dd] || 0; }
    h += '<div class="nv"><button data-act="wk" data-v="-1">' + (ar() ? '›' : '‹') + '</button><b>' + esc(fshort(U.pw)) + ' → ' + esc(fshort(addDays(U.pw, 6))) + '<div class="sub">' + (ar() ? tl + ' دروس · ' + tr + ' مراجعات' : tl + ' leçon(s) · ' + tr + ' révision(s)') + '</div></b><button data-act="wk" data-v="1">' + (ar() ? '‹' : '›') + '</button></div>';
    for (i = 0; i < 7; i++) {
      var d = addDays(U.pw, i), ts = D.tasks.filter(function (x) { return x.d === d; }), nl = ts.filter(function (x) { return x.st; }).length;
      h += '<div class="dh lk' + (d === td ? ' td' : '') + '" data-act="dayopen" data-d="' + d + '">' + esc(fmt(d, { weekday: 'long', day: 'numeric', month: 'short' })) + (d === td ? ' · ' + tt('aujourd’hui', 'اليوم') : '') + (isRestDay(p, d) ? ' · <span class="rdy">' + tt('révisions seulement', 'مراجعات فقط') + '</span>' : '') + '<span class="sub">' + (nl ? nl + ' ' + tt('leçon(s)', 'دروس') : '') + (rev[d] ? (nl ? ' · ' : '') + '🔁 ' + rev[d] : '') + '</span></div>' + (ts.length || rl[d] ? dayRows(p, d, ts) + revRows(rl[d]) : '<div class="sub" style="padding:0 6px 4px">—</div>');
    }
  } else {
    var first = new Date(U.pmo + 'T12:00:00'), nd = new Date(first.getFullYear(), first.getMonth() + 1, 0).getDate(), lead = (first.getDay() + 6) % 7, pre = U.pmo.slice(0, 7);
    var mts = D.tasks.filter(function (x) { return x.st && x.d && x.d.slice(0, 7) === pre; }), mdn = mts.filter(function (x) { return x.x; }).length;
    h += '<div class="nv"><button data-act="mn" data-v="-1">' + (ar() ? '›' : '‹') + '</button><b>' + esc(first.toLocaleDateString(loc(), { month: 'long', year: 'numeric' })) + '<div class="sub">' + (ar() ? mdn + '/' + mts.length + ' درسًا' : mdn + '/' + mts.length + ' leçon(s) faites') + '</div></b><button data-act="mn" data-v="1">' + (ar() ? '‹' : '›') + '</button></div><div class="cal">';
    for (var w = 0; w < 7; w++) h += '<div class="w">' + esc(new Date(2024, 0, 1 + w).toLocaleDateString(ar() ? 'ar-DZ' : 'fr-FR', { weekday: 'narrow' })) + '</div>';
    for (w = 0; w < lead; w++) h += '<div></div>';
    for (var k = 1; k <= nd; k++) {
      var ds = pre + '-' + pad(k), tk = mts.filter(function (x) { return x.d === ds; }), dn = tk.filter(function (x) { return x.x; }).length;
      h += '<button data-act="md" data-d="' + ds + '" class="' + (ds === td ? 't ' : '') + (U.sel === ds ? 's' : '') + '"><b>' + k + '</b>' + (tk.length ? '<span class="' + (dn === tk.length ? 'ok' : 'pd') + '">' + dn + '/' + tk.length + '</span>' : '<span>&nbsp;</span>') + (rev[ds] ? '<span class="rv">🔁' + rev[ds] + '</span>' : '<span>&nbsp;</span>') + '</button>';
    }
    h += '</div>';
    if (U.sel && U.sel.slice(0, 7) === pre) { var st = D.tasks.filter(function (x) { return x.d === U.sel; }); h += '<div class="dh lk" data-act="dayopen" data-d="' + U.sel + '">' + esc(fmt(U.sel, { weekday: 'long', day: 'numeric', month: 'long' })) + ' 📋</div>' + (st.length || rl[U.sel] ? dayRows(p, U.sel, st) + revRows(rl[U.sel]) : '<div class="sub" style="padding:0 6px">—</div>'); }
    else h += '<div class="sub" style="text-align:center">' + tt('Touchez un jour pour voir ses leçons.', 'المسي يومًا لرؤية دروسه.') + '</div>';
  }
  box.innerHTML = h;
}

/* ================= rendu : révisions ================= */
function renderRev() {
  var p = cur(), box = $('tab-rev'); if (!p) { box.innerHTML = noProgCard(); return; }
  var td = today(), rd = reviewsDue(p), done = reviewedToday(p).length, byd = revByDay(p), h = '';
  h += pageTitle(icHtml('rev', '🔁'), tt('Calendrier des révisions', 'جدول المراجعات'));
  h += '<details class="sub" style="margin:0 4px 10px"><summary style="cursor:pointer;font-weight:600;color:var(--navy)">ℹ️ ' + tt('Comment ça marche ?', 'كيف تعمل المراجعات؟') + '</summary><p style="margin:6px 0 0">' + tt('6 révisions par leçon (J+1, 3, 7, 14, 30, 60), 7 pour les leçons marquées 🚩 (1 de plus, plus rapprochées : J+1, 2, 4, 7, 14, 30, 60). Sans limite par jour. Une révision manquée n’est jamais supprimée : elle est reprise le jour de repos.', '6 مراجعات لكل درس (بعد 1 و3 و7 و14 و30 و60 يومًا)، و7 للدروس المعلَّمة 🚩 (مراجعة إضافية ومواعيد أقرب: 1 و2 و4 و7 و14 و30 و60). دون حدّ يومي. المراجعة التي فاتتك لا تُحذف أبدًا: تُستأنف في يوم الراحة.') + '</p></details>';
  var oa = overdueAll(p); h += motivHtml(oa.length); if (oa.length) h += '<button class="btn wide" data-act="spread" style="margin:0 0 10px">' + tt('Répartir automatiquement les ' + oa.length + ' révisions en retard…', 'توزيع المراجعات المتأخرة (' + oa.length + ') تلقائيًا…') + '</button>';
  var fl = allLessons(p).filter(function (l) { return l.rv; });
  if (fl.length) h += '<section class="card pg" style="margin-bottom:12px"><h3 style="margin:0 0 4px;color:var(--navy);font-size:15px">🚩 ' + tt('À revoir', 'للمراجعة') + ' · ' + fl.length + '</h3>' + fl.map(function (l) { return '<div class="ar" style="display:flex;align-items:center;gap:8px;padding:7px 0;border-top:1px solid var(--bd)"><div style="flex:1;min-width:0" dir="auto">' + esc(l.t) + '</div><button class="btn sm" data-act="flag" data-id="' + esc(l.id) + '">' + tt('Revu ✓', 'تمت ✓') + '</button></div>'; }).join('') + '</section>';
  h += '<div class="dh">' + tt('Aujourd’hui', 'اليوم') + ' · ' + done + ' / ' + (done + rd.length) + ' ' + tt('faites', 'منجزة') + '</div>';
  rd.forEach(function (o) {
    h += '<div class="tk" style="align-items:flex-start"><div class="tt"><div dir="auto" class="lk" data-act="les" data-id="' + esc(o.l.id) + '">' + esc(o.l.t) + '</div><div class="sub">J+' + o.iv + ' · ' + tt('tour ', 'الجولة ') + o.n + '/' + offs(o.l).length + (o.due < td ? ' · ' + tt('en retard', 'متأخرة') : '') + '</div></div><div style="display:flex;gap:6px;align-items:center"><button class="mvb" data-act="rvmove" data-id="' + esc(o.l.id) + '" aria-label="' + tt('Déplacer', 'نقل') + '">⇄</button><button class="bt qc" data-act="qcmrv" data-id="' + esc(o.l.id) + '">QCM</button><button class="bt gr" data-act="revise" data-id="' + esc(o.l.id) + '"><svg class="i"><use href="#i-check"/></svg>' + tt('Réviser', 'راجع') + '</button></div></div>';
  });
  if (!rd.length) h += '<div class="sub" style="padding:0 6px 8px">' + (done ? tt('Toutes les révisions du jour sont faites 🎉', 'أنهيتِ مراجعات اليوم 🎉') : tt('Aucune révision due aujourd’hui.', 'لا توجد مراجعات مستحقة اليوم.')) + '</div>';
  var lt = lateReviews(p);
  if (lt.length) {
    var rd1 = nextRest(p, td), rdn = fmt(rd1, { weekday: 'long' });
    h += '<div class="dh" style="color:var(--late)">' + tt('En retard · reprises ' + (restDow(p) >= 0 ? 'le ' + rdn : 'plus tard'), 'متأخرة · تُستأنف ' + (restDow(p) >= 0 ? 'يوم ' + rdn : 'لاحقًا')) + ' · ' + lt.length + '</div><p class="sub" style="margin:0 4px 6px">' + tt('Elles sont automatiquement placées au jour de repos. Vous pouvez aussi les faire dès maintenant.', 'وُضعت تلقائيًا في يوم الراحة. ويمكنك أيضًا إنجازها الآن.') + '</p>';
    lt.slice(0, 40).forEach(function (o) {
      h += '<div class="tk" style="align-items:flex-start"><div class="tt"><div dir="auto" class="lk" data-act="les" data-id="' + esc(o.l.id) + '">' + esc(o.l.t) + '</div><div class="sub">' + tt('prévue le ', 'كانت مقررة في ') + esc(fshort(o.due)) + ' · ' + tt('tour ', 'الجولة ') + o.n + '/' + offs(o.l).length + '</div></div><div style="display:flex;gap:6px;align-items:center"><button class="mvb" data-act="rvmove" data-id="' + esc(o.l.id) + '" aria-label="' + tt('Déplacer', 'نقل') + '">⇄</button><button class="bt qc" data-act="qcmrv" data-id="' + esc(o.l.id) + '">QCM</button><button class="bt gr" data-act="revise" data-id="' + esc(o.l.id) + '"><svg class="i"><use href="#i-check"/></svg>' + tt('Réviser', 'راجع') + '</button></div></div>';
    });
    if (lt.length > 40) h += '<div class="sub" style="padding:0 6px 6px">' + tt('+ ' + (lt.length - 40) + ' autres', '+ ' + (lt.length - 40) + ' أخرى') + '</div>';
  }
  var lq = lateQcm(p);
  if (lq.length) h += '<div class="sec q" id="revQcm" style="margin:12px 0"><h3><svg class="i"><use href="#i-cal"/></svg><span>' + tt('QCM à faire (leçons étudiées)', 'QCM المطلوبة (دروس مدروسة)') + ' · ' + lq.length + '</span></h3>' + lq.slice(0, 20).map(rowQcmLate).join('') + (lq.length > 20 ? '<div class="sub" style="padding:6px 2px 8px">' + tt('+ ' + (lq.length - 20) + ' autres QCM à faire', '+ ' + (lq.length - 20) + ' QCM أخرى') + '</div>' : '') + '</div>';
  var ds = Object.keys(byd).filter(function (d) { return d > td && d <= addDays(td, 7); }).sort();
  ds.forEach(function (d) {
    h += '<div class="dh">' + esc(fmt(d, { weekday: 'long', day: 'numeric', month: 'short' })) + ' · ' + byd[d].length + '</div>' + revRows(byd[d]);
  });
  if (!rd.length && !ds.length && !done) h += '<section class="card pg emptyp"><p>' + tt('Aucune révision pour l’instant. Elles apparaissent après la première étude d’une leçon : J+1, 3, 7, 14, 30, 60.', 'لا توجد مراجعات الآن. تظهر بعد أول دراسة للدرس: بعد 1 و3 و7 و14 و30 و60 يومًا.') + '</p></section>';
  h += '<p class="sub" style="text-align:center;margin-top:8px">' + tt('Ce sont des suggestions calculées : rien n’est modifié sans votre clic.', 'هذه اقتراحات محسوبة: لا يتغيّر شيء دون ضغطك.') + '</p>';
  box.innerHTML = h;
}

/* ================= rendu : activités ================= */
function qcmTotals(p) {
  var ls = allLessons(p).filter(function (l) { return l.s !== 'skip'; }), done = 0, qs = 0;
  ls.forEach(function (l) { if (l.q) done++; qs += (+l.qn || 0); });
  myActs().forEach(function (x) { if ((x.ty === 'qcm' || x.ty === 'annales') && x.q > 0) qs += +x.q; });
  return { done: done, qs: Math.round(qs) };
}
/* QCM : suivi depuis le début (le détail du jour est sur l'accueil) */
function qcmCard(p) {
  if (!p) return '';
  var ls = allLessons(p).filter(function (l) { return l.s !== 'skip'; }), done = 0, wait = 0, qs = 0;
  ls.forEach(function (l) { if (l.q) done++; else if (l.s === 'done') wait++; qs += (+l.qn || 0); });
  myActs().forEach(function (x) { if ((x.ty === 'qcm' || x.ty === 'annales') && x.q > 0) qs += +x.q; });
  var pct = ls.length ? Math.round(done * 100 / ls.length) : 0;
  return '<section class="card pg"><h3>' + tt('QCM depuis le début', 'QCM منذ البداية') + '</h3>' +
    '<div class="sumrow" style="margin:6px 0 8px"><div><b>' + done + '</b><span>' + tt('QCM terminés', 'QCM منجزة') + '</span></div><div><b>' + wait + '</b><span>' + tt('à faire (leçon étudiée)', 'متبقية (درس مدروس)') + '</span></div><div><b>' + qs + '</b><span>' + tt('questions résolues', 'أسئلة محلولة') + '</span></div></div>' +
    '<div class="sub">' + tt(done + ' leçons sur ' + ls.length + ' ont leur QCM terminé (' + pct + ' %).', done + ' درسًا من أصل ' + ls.length + ' أنهيتِ QCM فيها (' + pct + '٪).') + '</div></section>';
}
function actLabel(a, p) { return a.lb || lname(p, a.les) || ({ lesson: tt('Étude libre', 'دراسة حرة'), qcm: tt('QCM externes', 'QCM خارجية'), annales: 'Annales', revision: tt('Révision', 'مراجعة'), other: tt('Autre', 'أخرى') })[a.ty] || ''; }
/* ---- graphique : productivité par jour (minutes) ---- */
function prodCard() {
  var td = today(), n = U.cr || 14, days = [], mx = 0, sum = 0, studied = 0, best = null, worst = null;
  for (var i = n - 1; i >= 0; i--) { var d = addDays(td, -i), m = minutesOn(d, d); days.push({ d: d, m: m }); if (m > mx) mx = m; sum += m; if (m > 0) { studied++; if (!best || m > best.m) best = days[days.length - 1]; if (!worst || m < worst.m) worst = days[days.length - 1]; } }
  var avgS = studied ? sum / studied : 0, sel = U.cs && days.some(function (x) { return x.d === U.cs; }) ? U.cs : td;
  var bars = '', xl = '';
  days.forEach(function (x, k) {
    var hpx = x.m > 0 && mx ? Math.max(6, Math.round(x.m / mx * 118)) : 4, cls = x.m <= 0 ? '' : x.m >= avgS ? 'hi' : 'lo';
    bars += '<button data-act="cbar" data-d="' + x.d + '" class="' + (x.d === sel ? 'sel' : '') + '" aria-label="' + esc(fdate(x.d) + ' : ' + x.m + ' min') + '"><em>' + (n <= 14 && x.m > 0 ? x.m : '') + '</em><i class="' + cls + '" style="height:' + hpx + 'px"></i></button>';
    var dn = +x.d.slice(8), lab = n <= 7 ? new Date(x.d + 'T12:00:00').toLocaleDateString(loc(), { weekday: 'narrow' }) + ' ' + dn : (n <= 14 ? dn : ((days.length - 1 - k) % 5 === 0 ? dn : ''));
    xl += '<span>' + lab + '</span>';
  });
  var sx = days.filter(function (x) { return x.d === sel; })[0], sm = sx ? sx.m : 0;
  // meilleur jour de la semaine (tout l'historique)
  var wk = {}, wc = {}; myActs().forEach(function (x) { if (x.m > 0 && x.d) { wk[x.d] = (wk[x.d] || 0) + (+x.m); } });
  Object.keys(wk).forEach(function (d) { var w = new Date(d + 'T12:00:00').getDay(); wc[w] = wc[w] || { s: 0, c: 0 }; wc[w].s += wk[d]; wc[w].c++; });
  var bw = -1, bv = 0; Object.keys(wc).forEach(function (w) { var v = wc[w].s / wc[w].c; if (v > bv) { bv = v; bw = +w; } });
  var bwName = bw >= 0 ? new Date(2024, 0, 7 + bw).toLocaleDateString(loc(), { weekday: 'long' }) : '';
  var q = function (lab, val) { return '<div><b>' + val + '</b><span>' + lab + '</span></div>'; };
  return pageTitle(icHtml('stats', '📊'), tt('Progrès', 'التقدّم')) +
    '<div class="chips2">' + [7, 14, 30].map(function (v) { return '<button data-act="crange" data-n="' + v + '" class="' + (v === n ? 'on' : '') + '">' + v + ' ' + tt('jours', 'يومًا') + '</button>'; }).join('') + '</div>' +
    '<div class="chart"><div class="bars">' + bars + '</div><div class="xl">' + xl + '</div>' +
    '<div class="lg"><span><b style="background:#0E8F63"></b>' + tt('au-dessus de la moyenne', 'فوق المعدّل') + '</span><span><b style="background:#F2A03A"></b>' + tt('en dessous', 'دون المعدّل') + '</span><span><b style="background:#E3E9F7"></b>' + tt('aucune étude', 'بلا دراسة') + '</span></div>' +
    '<div class="selinfo lk" data-act="dayopen" data-d="' + sel + '">📋 ' + esc(fmt(sel, { weekday: 'long', day: 'numeric', month: 'long' })) + ' · ' + fmtTotal(sm) + '</div></div>' +
    /* une seule ligne utile : la régularité. Meilleur / pire jour et jour de la semaine retirés à la demande d'Ib */
    '<p class="sub" style="margin:-2px 4px 12px;text-align:center;font-size:13.5px">' + tt('Moyenne : ', 'المعدّل: ') + '<b>' + (studied ? fmtTotal(avgS) : '—') + '</b> ' + tt('par jour étudié', 'لكل يوم دراسة') + ' · <b>' + studied + ' / ' + n + '</b> ' + tt('jours étudiés', 'أيام دراسة') + '</p>';
}
/* ---- Réglages ---- */
function setRow(ic, lab, sub, act, extra) { return '<button class="strow" data-act="' + act + '"' + (extra || '') + '><span class="si">' + ic + '</span><span class="stx"><b>' + lab + '</b>' + (sub ? '<small>' + sub + '</small>' : '') + '</span><i class="go">›</i></button>'; }
function setTog(k, ic, lab, sub) { return '<button class="strow" data-act="settog" data-k="' + k + '"><span class="si">' + ic + '</span><span class="stx"><b>' + lab + '</b><small>' + sub + '</small></span><span class="sw' + (SET[k] ? ' on' : '') + '"><i></i></span></button>'; }
function setStep(k, ic, lab) { return '<div class="strow nb"><span class="si">' + ic + '</span><span class="stx"><b>' + lab + '</b></span><span class="stp"><button data-act="setpm" data-k="' + k + '" data-d="-1">−</button><b>' + SET[k] + ' min</b><button data-act="setpm" data-k="' + k + '" data-d="1">+</button></span></div>'; }
/* version installée = nom du cache du service worker (VERSION de sw.js), pour vérifier qu'une mise à jour est arrivée */
function showVer() {
  var el = $('appVer'); if (!el) return;
  try { if (!window.caches) { el.textContent = '—'; return; } caches.keys().then(function (ks) { var v = ks.filter(function (k) { return /^sf-v\d+$/.test(k); }).sort(function (x, y) { return (+y.slice(4)) - (+x.slice(4)); })[0]; var e2 = $('appVer'); if (e2) e2.textContent = v ? v.replace('sf-v', 'v') : '—'; }, function () { el.textContent = '—'; }); } catch (e) { el.textContent = '—'; }
}
function bkAgeTxt() {
  if (!D.bk) return '⚠️ ' + tt('Aucune sauvegarde faite sur cet appareil', 'لم تُحفظ أي نسخة احتياطية على هذا الجهاز');
  var n = daysBetween(D.bk, today());
  return (n >= 7 ? '⚠️ ' : '✅ ') + tt('Dernière sauvegarde : ' + (n <= 0 ? 'aujourd’hui' : n === 1 ? 'hier' : 'il y a ' + n + ' jours'), 'آخر نسخة احتياطية: ' + (n <= 0 ? 'اليوم' : n === 1 ? 'أمس' : 'قبل ' + n + ' يومًا'));
}
function renderSet() {
  var p = cur(), h = pageTitle(icHtml('set', '⚙️'), tt('Réglages', 'الإعدادات'));
  h += '<section class="card pg"><h3>🌐 ' + tt('Langue', 'اللغة') + '</h3><div class="seg" style="margin:6px 0 0"><div class="chips"><button data-act="setlang" data-v="fr" class="' + (!ar() ? 'on' : '') + '">Français</button><button data-act="setlang" data-v="ar" class="' + (ar() ? 'on' : '') + '">العربية</button></div></div></section>';
  if (p) h += '<section class="card pg"><h3>🎯 ' + tt('Mon programme', 'برنامجي') + ' <span class="sub" dir="auto">· ' + esc(p.name) + '</span></h3>' +
    setRow('📅', tt('Paramètres du plan', 'إعدادات الخطة'), tt('Date de l’examen, jour de repos, fin des révisions', 'موعد الامتحان ويوم الراحة'), 'replan') +
    setRow('🌴', tt('Jours sans étude', 'أيام بلا دراسة'), tt('Gardes, voyages…', 'حراسة، سفر…'), 'offsheet') +
    setRow('🎯', tt('Objectif hebdomadaire de leçons', 'هدف الدروس الأسبوعي'), '', 'wgedit') +
    setRow('📋', tt('Objectif hebdomadaire de QCM', 'هدف QCM الأسبوعي'), '', 'qgedit') +
    setRow('➕', tt('Ajouter une leçon', 'إضافة درس'), '', 'addles') +
    setRow('🆕', tt('Nouveau programme', 'برنامج جديد'), '', 'newprog') + '</section>';
  h += '<section class="card pg">' + setRow('🏆', tt('Mon objectif', 'هدفي'), ([esc(aimRank()), esc(aimText())].filter(Boolean).join(' · ') || tt('Pas encore indiqué', 'لم يُحدَّد بعد')) + (D.aimOff ? ' · ' + tt('masqué', 'مخفي') : ''), 'aimedit') + setRow('👋', tt('Message d’accueil', 'رسالة الترحيب'), esc(hiText()) + (D.hiOff ? ' · ' + tt('masqué', 'مخفية') : ''), 'hiedit') + '</section>';
  h += '<section class="card pg"><details id="setPomo"' + (U.pmSet ? ' open' : '') + '><summary class="strow" style="list-style:none;cursor:pointer"><span class="si">🍅</span><span class="stx"><b>Pomodoro</b><small>' + tt('Durées, son, vibration, arrière-plan…', 'المدد، الصوت، الاهتزاز، الخلفية…') + '</small></span><span style="color:#C23B73;font-weight:700">' + (U.pmSet ? '⌄' : '›') + '</span></summary>' + setStep('focus', '🍅', tt('Durée de focus', 'مدة التركيز')) + setStep('brk', '☕', tt('Pause courte', 'الاستراحة القصيرة')) + setStep('lbrk', '🌙', tt('Pause longue (toutes les 4 sessions)', 'الاستراحة الطويلة (كل 4 جلسات)')) +
    setTog('ovr', '⏩', tt('Continuer après la durée', 'المتابعة بعد انتهاء المدة'), tt('Le chrono continue (+mm:ss) jusqu’à ce que vous l’arrêtiez', 'يواصل العدّ (+دقائق:ثوانٍ) حتى توقفيه بنفسك')) + setTog('snd', '🔔', tt('Son de fin', 'صوت النهاية'), tt('Bip à la fin de chaque phase', 'نغمة عند نهاية كل مرحلة')) + setTog('vib', '📳', tt('Vibration', 'الاهتزاز'), tt('Selon le téléphone', 'حسب الهاتف')) + setTog('wake', '🔆', tt('Écran allumé', 'إبقاء الشاشة مضاءة'), tt('Pendant une session', 'أثناء الجلسة')) + setTog('bg', '📲', tt('Continuer en arrière-plan', 'العمل في الخلفية'), tt('Garde la minuterie active quand l’écran est verrouillé', 'يُبقي المؤقّت يعمل عند قفل الشاشة')) + setTog('ntf', '🔔', tt('Notification de fin', 'إشعار النهاية'), tt('Quand l’application est en arrière-plan', 'عندما يكون التطبيق في الخلفية')) +
    '<div class="sub" style="margin-top:6px">' + tt('Ces réglages sont gardés sur cet appareil.', 'تُحفظ هذه الإعدادات على هذا الجهاز.') + '</div></details></section>';
  h += '<section class="card pg"><h3>💾 ' + tt('Données', 'البيانات') + '</h3><div class="sub" style="margin-bottom:6px">' + esc(cloudNote()) + '</div>' +
    setRow('📤', tt('Sauvegarde (exporter / importer)', 'النسخ الاحتياطي (تصدير / استيراد)'), bkAgeTxt(), 'backup') +
    setRow('🧪', tt('Charger l’exemple', 'تحميل المثال'), tt('Données fictives pour essayer', 'بيانات تجريبية'), 'sample') +
    (p ? setRow('♻️', tt('Recommencer à zéro', 'البدء من الصفر'), tt('Garde les leçons, efface l’avancement', 'يُبقي الدروس ويمسح التقدّم'), 'resetask') : '') + '</section>';
  h += '<section class="card pg"><h3>ℹ️ ' + tt('À propos', 'حول التطبيق') + '</h3><p class="sub" style="margin:0">' + tt('StudyFlow AI : application personnelle d’organisation et de suivi pour le Résidanat. Vos données restent sur cet appareil (et dans la sauvegarde en ligne si elle est activée).', 'StudyFlow AI: تطبيق شخصي للتنظيم والمتابعة لمسابقة الإقامة. بياناتك تبقى على هذا الجهاز (وفي الحفظ السحابي إن كان مفعّلًا).') + '</p><p class="sub" style="margin:6px 0 0">' + tt('Version installée : ', 'النسخة المثبّتة: ') + '<b id="appVer">…</b></p></section>';
  $('tab-set').innerHTML = h;
  showVer();
}
function renderAct() {
  /* onglet Progrès : histogramme + tableau de progression détaillé (auparavant dans une fenêtre séparée) */
  $('tab-act').innerHTML = prodCard() + (cur() ? '<section class="card pg" style="margin-top:12px"><h3 style="margin:0 0 8px;color:var(--navy)">📊 ' + tt('Tableau de progression', 'لوحة التقدّم') + '</h3>' + statsHtml() + '</section>' : '');
}
function noProgCard() { return '<section class="card pg emptyp" style="margin-top:20px"><p>' + tt('Aucun programme pour l’instant.', 'لا يوجد برنامج بعد.') + '</p><button class="btn pr" data-act="backup">' + tt('Importer ma sauvegarde', 'استيراد نسختي الاحتياطية') + '</button><button class="btn" data-act="sample">' + tt('Essayer avec un exemple', 'تجربة بمثال') + '</button></section>'; }

/* ================= rendu général ================= */
function applyLang() {
  var a = ar();
  document.documentElement.setAttribute('lang', a ? 'ar' : 'fr'); document.documentElement.setAttribute('dir', a ? 'rtl' : 'ltr');
  $('langLbl').textContent = a ? 'Français' : 'عربي';
  document.querySelectorAll('[data-t]').forEach(function (e) { var v = T[D.lang][e.getAttribute('data-t')]; if (v != null) e.textContent = v; });
  document.querySelectorAll('[data-t-aria]').forEach(function (e) { e.setAttribute('aria-label', T[D.lang][e.getAttribute('data-t-aria')] || ''); });
  $('menuNote').textContent = cloudNote(); $('menuBtns').innerHTML = '<button data-act="backup">' + tt('Sauvegarde (exporter / importer)', 'النسخ الاحتياطي (تصدير / استيراد)') + '</button>' + (hasLocalData() ? '' : '<button data-act="sample">' + tt('Charger l’exemple', 'تحميل المثال') + '</button>');
}
function render() {
  applyLang();
  ['home', 'plan', 'rev', 'act', 'set'].forEach(function (t) { $('tab-' + t).hidden = U.tab !== t; });
  document.querySelectorAll('#nav button').forEach(function (b) { b.classList.toggle('on', b.getAttribute('data-tab') === U.tab); });
  try {
    if (U.tab === 'home') { renderHome(); fitHome(); } else if (U.tab === 'plan') renderPlan(); else if (U.tab === 'rev') renderRev(); else if (U.tab === 'set') renderSet(); else renderAct();
  } catch (e) { toast('Erreur : ' + e.message); if (window.console) console.error(e); }
}
function toastUndo(m, label, fn) {
  var t = document.createElement('div'); t.className = 'toast'; t.appendChild(document.createTextNode(m));
  var b = document.createElement('button'); b.textContent = label; b.onclick = function (e) { e.stopPropagation(); fn(); t.remove(); }; t.appendChild(b); t.onclick = function () { t.remove(); };
  document.body.appendChild(t); setTimeout(function () { t.remove(); }, 8000);
}
function minListHtml(d) {
  var rows = myActs().filter(function (x) { return x.d === d && x.m > 0; });
  if (!rows.length) return '';
  return '<div style="margin:2px 0 10px"><div class="sub" style="margin-bottom:4px">' + tt('Déjà saisi ce jour-là', 'المُدخَل مسبقًا في هذا اليوم') + '</div>' + rows.map(function (x) { return '<div class="ar" style="display:flex;align-items:center;gap:8px;padding:6px 0;border-top:1px solid var(--bd)"><div style="flex:1;min-width:0" dir="auto">' + esc(fmtTotal(x.m) + ' · ' + actLabel(x, cur())) + '</div><button class="x" data-act="delmin" data-id="' + esc(x.id) + '" aria-label="x" style="width:28px;height:28px;border-radius:50%;background:#F1F3FA">×</button></div>'; }).join('') + '</div>';
}
function toast(m) { var t = document.createElement('div'); t.className = 'toast'; t.textContent = m; t.onclick = function () { t.remove(); }; document.body.appendChild(t); setTimeout(function () { t.remove(); }, 2600); }
var STK = [], CURSH = null, SHR = null, NAVPUSH = { simadd: 1, simedit: 1, revise: 1, replan: 1, cpgo: 1, study: 1, qcm: 1, les: 1, cpdel: 1, qgedit: 1, cprand: 1, cpqlist: 1, dayopen: 1, cpback: 0 };
function sheet(html) { CURSH = { html: html, redo: SHR }; SHR = null; $('layer').innerHTML = '<div class="ov" data-act="close"><div class="sh" role="dialog"><div class="shbar"><button class="shback" data-act="sback">' + (ar() ? 'رجوع' : 'Retour') + '</button></div>' + html + '</div></div>'; }
function sheetOpen() { return !!$('layer').querySelector('.sh'); }
function pushSheet() { var sh = $('layer').querySelector('.sh'); if (sh && CURSH) STK.push({ html: CURSH.html, redo: CURSH.redo, y: sh.scrollTop }); }
function sheetBack() {
  if (!STK.length) { closeSheet(); return; }
  var it = STK.pop(); if (it.redo) it.redo(); else sheet(it.html);
  var sh = $('layer').querySelector('.sh'); if (sh) sh.scrollTop = it.y || 0;
}
function closeSheet() { $('layer').innerHTML = ''; STK = []; CURSH = null; }

/* ================= fenêtres ================= */
/* ---- stockage durable : demander au navigateur de ne pas effacer les données ---- */
function persistAsk(cb) {
  try { if (navigator.storage && navigator.storage.persist) { navigator.storage.persist().then(function (ok) { if (cb) cb(!!ok); }, function () { if (cb) cb(false); }); return; } } catch (e) { }
  if (cb) cb(null);
}
function persistShow() {
  var box = $('persistBox'); if (!box) return;
  var draw = function (ok) {
    box = $('persistBox'); if (!box) return;
    box.innerHTML = ok ? '🔒 ' + tt('Stockage durable : le navigateur ne doit pas effacer vos données.', 'تخزين دائم: لا يجب أن يمسح المتصفح بياناتك.')
      : '⚠️ ' + tt('Stockage non durable : le navigateur peut effacer les données si le téléphone manque de place. Gardez une sauvegarde.', 'تخزين غير دائم: قد يمسح المتصفح البيانات إذا امتلأت ذاكرة الهاتف. احتفظي بنسخة احتياطية.') +
        (ok === false ? '<div style="margin-top:6px"><button class="btn sm" data-act="persistask">' + tt('Redemander', 'طلب مرة أخرى') + '</button></div>' : '');
  };
  try { if (navigator.storage && navigator.storage.persisted) { navigator.storage.persisted().then(draw, function () { draw(false); }); return; } } catch (e) { }
  draw(null);
}
function bkDone() { D.bk = today(); save(); var bb = $('bkBanner'); if (bb) bb.hidden = true; }
function bkName() { return 'studyflow-' + today() + '.json'; }
function saveFile() {
  var t = $('expTxt'); if (!t) return;
  try {
    var bl = new Blob([t.value], { type: 'application/json' }), u = URL.createObjectURL(bl), a = document.createElement('a');
    a.href = u; a.download = bkName(); document.body.appendChild(a); a.click(); a.remove();
    setTimeout(function () { URL.revokeObjectURL(u); }, 4000);
    bkDone(); toast(tt('Fichier enregistré (dossier Téléchargements).', 'تم حفظ الملف (مجلد التنزيلات).'));
  } catch (e) { toast(tt('Impossible d’enregistrer : utilisez « Copier ».', 'تعذّر الحفظ: استعملي «نسخ».')); }
}
function shareExp() {
  var t = $('expTxt'); if (!t || !navigator.share) return;
  var txt = t.value, f = null;
  try { f = new File([txt], bkName(), { type: 'application/json' }); } catch (e) { f = null; }
  var data = (f && navigator.canShare && navigator.canShare({ files: [f] })) ? { files: [f], title: bkName() } : { title: bkName(), text: txt };
  navigator.share(data).then(function () { bkDone(); toast(tt('Partagé', 'تمت المشاركة')); }, function (e) { if (!e || e.name !== 'AbortError') toast(tt('Partage impossible : utilisez « Enregistrer en fichier ».', 'تعذّرت المشاركة: استعملي «حفظ كملف».')); });
}
function backupSheet() {
  var has = !!cur(), json = has ? exportData() : '';
  sheet('<h3>' + tt('Sauvegarde', 'النسخ الاحتياطي') + '</h3>' +
    '<div id="persistBox" class="sub" style="margin:0 0 12px"></div>' +
    (has ? '<p style="margin-bottom:6px"><b>' + tt('Exporter', 'تصدير') + '</b> — ' + tt('copiez ce texte et conservez-le (notes, e-mail). Il se réimporte ici et dans l’ancienne version.', 'انسخي هذا النص واحتفظي به (ملاحظات، بريد). يمكن استيراده هنا وفي النسخة القديمة.') + '</p><textarea id="expTxt" readonly>' + esc(json) + '</textarea><div class="row" style="display:flex;flex-wrap:wrap;gap:8px;margin:8px 0 14px"><button class="btn sm" data-act="copyexp">' + tt('Copier', 'نسخ') + '</button><button class="btn sm" data-act="savefile">' + tt('Enregistrer en fichier', 'حفظ كملف') + '</button>' + (navigator.share ? '<button class="btn sm" data-act="shareexp">' + tt('Partager', 'مشاركة') + '</button>' : '') + '</div>' : '') +
    '<p style="margin-bottom:6px"><b>' + tt('Importer', 'استيراد') + '</b> — ' + tt('collez la sauvegarde exportée depuis l’ancienne version, ou choisissez le fichier.', 'الصقي النسخة المصدّرة من الإصدار القديم، أو اختاري الملف.') + '</p>' +
    '<textarea id="impTxt" placeholder="{ &quot;app&quot;: &quot;studyflow&quot; … }"></textarea><input type="file" id="impFile" accept=".json,.txt,application/json,text/plain" style="margin:8px 0;max-width:100%">' +
    (has ? '<p class="sub">' + tt('Attention : l’import remplace les données actuelles de cette page.', 'تنبيه: الاستيراد يستبدل بيانات هذه الصفحة الحالية.') + '</p>' : '') +
    '<div class="row"><button class="ghost" data-act="close">' + tt('Fermer', 'إغلاق') + '</button><button class="big" data-act="doimport">' + tt('Importer', 'استيراد') + '</button></div>' +
    (has ? '<hr style="border:0;border-top:1px solid var(--bd);margin:16px 0 10px"><p style="margin-bottom:6px"><b>' + tt('Recommencer à zéro', 'البدء من الصفر') + '</b> — ' + tt('garde la liste et l’ordre des leçons, efface tout l’avancement.', 'يُبقي قائمة الدروس وترتيبها ويمسح كل التقدّم.') + '</p><button class="btn wide" data-act="resetask">' + tt('Recommencer à zéro…', 'البدء من الصفر…') + '</button>' : ''));
  persistShow();
}
/* ---- ajout manuel d'une leçon, à une place précise de l'ordre ---- */
var ANCH = '';
function addLesSheet() {
  ANCH = '';
  sheet('<h3>' + tt('Ajouter une leçon', 'إضافة درس') + '</h3><label>' + tt('Titre de la leçon', 'عنوان الدرس') + '</label><input type="text" id="alT" dir="auto" placeholder="' + tt('ex. Leçon 27 bis', 'مثال: درس جديد') + '">' +
    '<label>' + tt('Après quelle leçon ? (tapez un mot ou un numéro)', 'بعد أي درس؟ (اكتبي كلمة أو رقمًا)') + '</label><input type="text" id="alS" dir="auto" autocomplete="off" placeholder="' + tt('ex. 51', 'مثال: 51') + '">' +
    '<div id="alR" style="margin:4px 0 8px"></div><p class="sub" id="alC" style="margin:0 0 10px"></p>' +
    '<div class="row"><button class="ghost" data-act="close">' + tt('Annuler', 'إلغاء') + '</button><button class="big" data-act="alsave">' + tt('Ajouter', 'إضافة') + '</button></div>');
}
function alSearch() {
  var q = (($('alS') || {}).value || '').trim().toLowerCase(), box = $('alR'); if (!box) return;
  if (!q) { box.innerHTML = ''; return; }
  var out = allLessons(cur()).filter(function (l) { return String(l.t).toLowerCase().indexOf(q) >= 0; }).slice(0, 6);
  box.innerHTML = out.length ? out.map(function (l) { return '<button class="btn sm" style="display:block;width:100%;text-align:start;margin:4px 0;height:auto;min-height:38px;padding:6px 12px" dir="auto" data-act="alpick" data-id="' + esc(l.id) + '">' + esc(l.t) + '</button>'; }).join('') : '<p class="sub">' + tt('Aucune leçon trouvée.', 'لم يُعثر على درس.') + '</p>';
}
function alSave() {
  var p = cur(), t = (($('alT') || {}).value || '').trim(); if (!p) return;
  if (!t) return toast(tt('Écrivez le titre de la leçon.', 'اكتبي عنوان الدرس.'));
  var f = ANCH ? findLesson(p, ANCH) : null; if (!f) return toast(tt('Choisissez la leçon qui précède.', 'اختاري الدرس الذي يسبقه.'));
  var nl = { id: 'm' + uid(), t: t, p: f.l.p || 2, m: f.l.m || 2, s: 'todo' }, ls = f.s.lessons;
  ls.splice(ls.indexOf(f.l) + 1, 0, nl);
  if (p.plan) {
    var ai = -1; D.tasks.forEach(function (x, i) { if (x.st && x.les === f.l.id) ai = i; });
    var d = ai >= 0 ? D.tasks[ai].d : today(); if (d < today() && ai >= 0 && D.tasks[ai].x) d = today();
    var nt = { id: uid(), w: mondayOf(d), d: d, t: nl.t, x: false, subj: f.s.id, les: nl.id, g: '', st: 1 };
    if (ai >= 0) D.tasks.splice(ai + 1, 0, nt); else D.tasks.push(nt);
  }
  save(); closeSheet(); render();
  toast(tt('Leçon ajoutée après « ' + f.l.t + ' »', 'أُضيف الدرس بعد «' + f.l.t + '»'));
}
/* ---- objectif de la semaine ---- */
function weekCount(p) { var m = mondayOf(today()), e = addDays(m, 6); return allLessons(p).filter(function (l) { return l.s === 'done' && l.d >= m && l.d <= e; }).length; }
function weekPlanned(p) { var m = mondayOf(today()), e = addDays(m, 6), seen = {}, n = 0; D.tasks.forEach(function (x) { if (x.st && x.d >= m && x.d <= e && !seen[x.les] && findLesson(p, x.les)) { seen[x.les] = 1; n++; } }); return n; }
/* objectif de la semaine : par défaut il suit le plan (nombre de leçons prévues cette semaine) ; manuel seulement si choisi */
function goalOf(p) { if (p.wga === 0) return p.wg || 0; var wp = weekPlanned(p); return wp; }
function goalCard(p) {
  var b = $('wgCard'); if (!b) return; if (!p) { b.hidden = true; return; }
  var g = goalOf(p), c = weekCount(p); b.hidden = false;
  if (!g) { b.innerHTML = '<div class="top"><span>🎯 ' + tt('Objectif de la semaine', 'هدف الأسبوع') + '</span><span style="color:var(--btn)">' + tt('Définir', 'تحديد') + '</span></div>'; return; }
  var pc = Math.min(100, Math.round(c * 100 / g));
  b.innerHTML = '<div class="top"><span>🎯 ' + tt('Cette semaine', 'هذا الأسبوع') + '</span><span>' + c + ' / ' + g + ' ' + tt('leçons', 'درسًا') + (c >= g ? ' ✅' : '') + '</span></div><div class="bar"><i style="width:' + pc + '%"></i></div>';
}
function goalSheet() {
  var p = cur(); if (!p) return; var wp = weekPlanned(p);
  sheet('<h3>' + tt('Objectif de la semaine', 'هدف الأسبوع') + '</h3><p class="sub" style="margin-bottom:6px">' + tt('Nombre de leçons à terminer chaque semaine (lundi → dimanche). 0 = pas d’objectif. Par défaut, il suit automatiquement votre plan.', 'عدد الدروس التي تريدين إنهاءها كل أسبوع (الاثنين → الأحد). 0 = بلا هدف. افتراضيًا يتبع الهدف خطتك تلقائيًا.') + '</p>' +
    '<input id="wgIn" type="text" inputmode="numeric" value="' + (p.wga === 0 && p.wg ? p.wg : '') + '" placeholder="15" style="width:100%;height:50px;border-radius:14px;border:1.5px solid var(--bd);font:inherit;font-size:20px;padding:0 14px;margin:6px 0"><div style="display:flex;gap:8px;flex-wrap:wrap;margin:4px 0 10px">' +
    '<button class="btn sm" data-act="wgauto">' + tt('Suivre le plan automatiquement', 'حسب الخطة تلقائيًا') + (wp ? ' (' + wp + ')' : '') + '</button>' + [10, 15, 20].map(function (m) { return '<button class="btn sm" data-act="wgchip" data-m="' + m + '">' + m + '</button>'; }).join('') + '</div>' +
    '<div class="row"><button class="ghost" data-act="close">' + tt('Annuler', 'إلغاء') + '</button><button class="big" data-act="wgsave">' + tt('Enregistrer', 'حفظ') + '</button></div>');
}

/* ---- déplacer une révision à une date choisie ---- */
function rvMoveSheet(id) {
  var p = cur(), f = findLesson(p, id); if (!f) return; var l = f.l, tl = buildTL(p)[id];
  var cur0 = tl ? revChain(tl)[0] : '', td = today();
  sheet('<h3>' + tt('Déplacer la révision', 'نقل المراجعة') + '</h3><p dir="auto" style="margin-bottom:4px"><b>' + esc(l.t) + '</b></p>' + (cur0 ? '<p class="sub" style="margin:0 0 8px">' + tt('Prévue : ', 'مقررة: ') + esc(fdate(cur0 < td ? td : cur0)) + (l.rvAt ? tt(' (déplacée par vous)', ' (نقلتِها بنفسك)') : '') + '</p>' : '') +
    '<label>' + tt('Nouvelle date', 'التاريخ الجديد') + '</label><input type="date" id="rvD" value="' + addDays(td, 1) + '" min="' + td + '">' +
    '<div style="display:flex;gap:8px;flex-wrap:wrap;margin:2px 0 10px"><button class="btn sm" data-act="rvchip" data-d="1">' + tt('Demain', 'غدًا') + '</button><button class="btn sm" data-act="rvchip" data-d="2">+2 ' + tt('jours', 'يومين') + '</button><button class="btn sm" data-act="rvchip" data-d="3">+3 ' + tt('jours', 'أيام') + '</button><button class="btn sm" data-act="rvchip" data-d="7">+7 ' + tt('jours', 'أيام') + '</button></div>' +
    '<div class="row"><button class="ghost" data-act="close">' + tt('Annuler', 'إلغاء') + '</button><button class="big" data-act="rvsave" data-id="' + esc(id) + '">' + tt('Déplacer', 'نقل') + '</button></div>' +
    (l.rvAt ? '<div class="row"><button class="ghost" data-act="rvclr" data-id="' + esc(id) + '">' + tt('Remettre à la date prévue', 'إعادة إلى الموعد الأصلي') + '</button></div>' : ''));
}

/* ---- répartition automatique des révisions en retard (avec confirmation) ---- */
var SP = null, MOTIV = [
  { fr: ['Ne vous découragez pas 💪', 'Les révisions en retard ne sont pas perdues. Inutile de reprendre le cours en entier : relisez seulement vos notes sur la leçon et refaites les QCM. Quelques minutes suffisent.'], ar: ['لا تستسلمي 💪', 'المراجعات المتأخرة لم تضِع. لا حاجة لإعادة دراسة الدرس كاملًا: راجعي ملاحظاتك عن الدرس فقط وأعيدي حلّ أسئلة QCM. دقائق قليلة تكفي.'] },
  { fr: ['Un pas après l’autre 🌱', 'Le retard se rattrape. Pour chaque leçon en attente : vos notes + les QCM, sans retourner au cours complet. Chaque petite révision compte, ne lâchez rien.'], ar: ['خطوة بعد خطوة 🌱', 'التأخر يُعوَّض. لكل درس معلَّق: ملاحظاتك + أسئلة QCM، دون العودة إلى الدرس كاملًا. كل مراجعة صغيرة لها قيمتها، فلا تستسلمي.'] }
];
function overdueAll(p) { var td = today(); return allDueNow(p).filter(function (x) { return x.d < td; }); }
function motivHtml(n) {
  if (n < 10) return '';
  var m = MOTIV[Math.floor(Date.now() / 864e5) % MOTIV.length][D.lang];
  return '<div class="motiv"><b>' + esc(m[0]) + '</b><span>' + esc(m[1]) + '</span></div>';
}
function planSpread(p) {
  var td = today(), od = overdueAll(p), late = {}; od.forEach(function (x) { late[x.l.id] = 1; });
  var cnt = {}; revPool(p).forEach(function (x) { if (late[x.l.id]) return; x.chain.forEach(function (d) { if (d >= td) cnt[d] = (cnt[d] || 0) + 1; }); });
  var rests = [], d = nextRest(p, td); if (restDow(p) >= 0) for (var k = 0; k < 8; k++, d = addDays(d, 7)) { if (d === td || !isOffDay(d)) rests.push(d); }
  var others = []; for (var i = 0; i < 60; i++) { var dd = addDays(td, i); if (!isRestDay(p, dd) && !isOffDay(dd)) others.push(dd); }
  var out = [];
  od.forEach(function (x) {
    var day = '';
    for (var a = 0; a < rests.length; a++) if ((cnt[rests[a]] || 0) < 20) { day = rests[a]; break; }
    if (!day) for (var b = 0; b < others.length; b++) if ((cnt[others[b]] || 0) < 12) { day = others[b]; break; }
    if (!day) day = rests.length ? rests[rests.length - 1] : addDays(td, 1);
    cnt[day] = (cnt[day] || 0) + 1; out.push({ l: x.l, day: day });
  });
  return out;
}
function spreadSheet() {
  var p = cur(); if (!p) return; var pl = planSpread(p);
  if (!pl.length) { toast(tt('Aucune révision en retard.', 'لا توجد مراجعات متأخرة.')); return; }
  SP = pl; var by = {}; pl.forEach(function (x) { by[x.day] = (by[x.day] || 0) + 1; });
  var rows = Object.keys(by).sort().map(function (d) { return '<div style="display:flex;justify-content:space-between;gap:8px;padding:6px 0;border-top:1px solid var(--bd)"><span>' + esc(fmt(d, { weekday: 'long', day: 'numeric', month: 'long' })) + (isRestDay(p, d) ? ' 🌿' : '') + '</span><b>' + by[d] + '</b></div>'; }).join('');
  sheet('<h3>' + tt('Répartir les révisions en retard', 'توزيع المراجعات المتأخرة') + '</h3><p>' + tt(pl.length + ' révision(s) en retard seront réparties automatiquement, en priorité sur les jours de repos (🌿, sans nouvelles leçons), avec une charge raisonnable par jour. Aucune n’est supprimée ; vous pourrez toujours en déplacer une à la main (⇄).', pl.length + ' مراجعة متأخرة ستُوزَّع تلقائيًا، بالأولوية على أيام الراحة (🌿 بلا دروس جديدة)، بحمل معقول في كل يوم. لا تُحذف أي مراجعة، ويمكنك دائمًا نقل أي واحدة يدويًا (⇄).') + '</p><div style="margin-bottom:10px;max-height:34vh;overflow:auto">' + rows + '</div><div class="row"><button class="ghost" data-act="close">' + tt('Annuler', 'إلغاء') + '</button><button class="big" data-act="spreadok">' + tt('Confirmer', 'تأكيد') + '</button></div>');
}
/* ---- recherche dans le plan ---- */
/* ---- Centre QCM ---- */
function qDayMap(p) { var m = {}; allLessons(p).forEach(function (l) { qcmMigrate(l); (l.qh || []).forEach(function (e) { if (e && isDate(e[0])) m[e[0]] = (m[e[0]] || 0) + (+e[1] || 0); }); }); myActs().forEach(function (x) { if ((x.ty === 'qcm' || x.ty === 'annales') && x.q > 0 && isDate(x.d)) m[x.d] = (m[x.d] || 0) + (+x.q); }); return m; }
function qhRows(arr, max) {
  return arr.slice(0, max).map(function (l) { var n = qhSum(l); return '<button class="cpr" data-act="qcm" data-id="' + esc(l.id) + '"><span dir="auto">' + esc(l.t) + '</span><span class="cpbs">' + (n > 0 ? '<span class="cpb pt">📋 ' + n + '</span>' : '') + '</span></button>'; }).join('');
}
function qcmHub() {
  SHR = function () { qcmHub(); };
  var p = cur(); if (!p) return; var td = today(), m = qDayMap(p), tot = 0, wk = mondayOf(td), week = 0, s7 = 0, mx = 0, i, bars = '';
  Object.keys(m).forEach(function (k) { tot += m[k]; });
  for (i = 0; i < 7; i++) week += m[addDays(wk, i)] || 0;
  var days = []; for (i = 6; i >= 0; i--) { var d = addDays(td, -i), v = m[d] || 0; days.push({ d: d, v: v }); s7 += v; if (v > mx) mx = v; }
  days.forEach(function (x) { bars += '<div><em>' + (x.v || '') + '</em><i style="height:' + (x.v && mx ? Math.max(5, Math.round(x.v / mx * 52)) : 3) + 'px;' + (x.v ? '' : 'opacity:.3') + '"></i><em>' + new Date(x.d + 'T12:00:00').toLocaleDateString(loc(), { weekday: 'narrow' }) + '</em></div>'; });
  var goal = +p.qg || 0, gh = goal ? '<div class="pbar" style="margin:8px 0 4px"><i style="width:' + Math.min(100, Math.round(week * 100 / goal)) + '%"></i></div><div class="sub">' + week + ' / ' + goal + ' ' + tt('questions cette semaine', 'سؤال هذا الأسبوع') + (week >= goal ? ' 🎉' : '') + '</div>' : '<div class="sub">' + tt('Aucun objectif défini.', 'لم تحدّدي هدفًا بعد.') + '</div>';
  var ls = allLessons(p), part = ls.filter(function (l) { return !l.q && qhSum(l) > 0; }), ready = ls.filter(function (l) { return l.s === 'done' && !l.q && !l.nq && qhSum(l) === 0; });
  var gc = 0, gg = 0; ls.forEach(function (l) { var sc = qhScore(l); if (sc) { gc += sc.c; gg += sc.g; } });
  var wk2 = weakLessons(p), wrow = function (x) { var l = x.l; return '<div style="display:flex;align-items:center;gap:6px;margin:4px 0"><button class="cpr" style="flex:1;min-width:0" data-act="les" data-id="' + esc(l.id) + '"><span dir="auto">' + esc(l.t) + '</span><span class="cpbs"><span class="cpb" style="background:#FDECEC;color:#B4232C">' + x.sc.pct + ' %</span></span></button>' +
    '<button class="ghost" style="flex:none;min-height:0;height:40px;padding:0 10px" data-act="qcm" data-id="' + esc(l.id) + '">QCM</button>' +
    '<button class="ghost" style="flex:none;min-height:0;height:40px;padding:0 10px' + (l.rv ? ';background:#FFE2EC' : '') + '" data-act="wkflag" data-id="' + esc(l.id) + '" aria-label="' + tt('À revoir', 'للمراجعة') + '">🚩' + (l.rv ? '✓' : '') + '</button></div>'; };
  var weakH = '<div class="hs"><h4 class="hh">⚠️ ' + tt('Leçons faibles', 'الدروس الضعيفة') + ' · ' + wk2.length + '</h4>' +
    '<div class="sub" style="margin-bottom:4px">' + tt('Moins de ' + WEAK_PCT + ' % de bonnes réponses (au moins ' + WEAK_MIN + ' questions corrigées). 🚩 = marquer « à revoir » : plus de révisions, l’ordre du plan ne change pas.', 'أقل من ' + WEAK_PCT + '% إجابات صحيحة (على الأقل ' + WEAK_MIN + ' أسئلة مصحّحة). 🚩 = تعليم «للمراجعة»: مراجعات أكثر، وترتيب الخطة لا يتغيّر.') + '</div>' +
    (wk2.length ? wk2.slice(0, 15).map(wrow).join('') : '<div class="sub">' + (gg ? tt('Aucune leçon faible 🎉', 'لا توجد دروس ضعيفة 🎉') : tt('Saisissez les bonnes réponses dans la fenêtre QCM pour voir vos leçons faibles.', 'أدخلي عدد الإجابات الصحيحة في نافذة QCM لتظهر دروسك الضعيفة.')) + '</div>') + '</div>';
  var more = function (n) { return n > 8 ? '<button class="cpa" data-act="cpqlist" style="height:40px;font-size:13px;margin:6px 0 0">' + tt('Voir les ' + n + ' leçons…', 'عرض كل الدروس (' + n + ')…') + '</button>' : ''; };
  sheet('<h3>📋 ' + tt('Centre QCM', 'مركز QCM') + '</h3>' +
    '<div class="kpis"><div><b>' + tot + '</b><span>' + tt('QCM résolus', 'QCM محلولة') + '</span></div><div><b>' + week + '</b><span>' + tt('cette semaine', 'هذا الأسبوع') + '</span></div><div><b>' + (Math.round(s7 / 7 * 10) / 10).toLocaleString(loc()) + '</b><span>' + tt('par jour (7 j)', 'يوميًا (7 أيام)') + '</span></div></div>' +
    (gg ? '<div class="sub" style="margin:-2px 0 8px;text-align:center">' + tt('Réussite globale : ', 'نسبة النجاح العامة: ') + '<b>' + Math.round(gc * 100 / gg) + ' %</b> (' + gc + '/' + gg + ')</div>' : '') +
    '<div class="hs"><div class="mbars">' + bars + '</div></div>' + weakH +
    '<div class="hs"><h4 class="hh">🎯 ' + tt('Objectif QCM de la semaine', 'هدف QCM للأسبوع') + '</h4>' + gh + '<button class="cpa" data-act="qgedit" style="height:40px;font-size:13px;margin:8px 0 0">' + (goal ? tt('Modifier l’objectif', 'تعديل الهدف') : tt('Définir un objectif', 'تحديد هدف')) + '</button></div>' +
    simHubHtml() +
    '<div class="hs"><h4 class="hh">✍️ ' + tt('Enregistrer une séance QCM', 'تسجيل جلسة QCM') + '</h4><input id="qhQ" type="search" dir="auto" autocomplete="off" placeholder="' + tt('🔍 Chercher la leçon…', '🔍 ابحثي عن الدرس…') + '" style="height:44px;font-size:15px;margin:0"><div id="qhRes"></div></div>' +
    '<div class="hs"><h4 class="hh">▶️ ' + tt('Continuer ce que vous avez commencé', 'أكملي ما بدأتِه') + ' · ' + part.length + '</h4>' + (part.length ? qhRows(part, 8) + more(part.length) : '<div class="sub">' + tt('Rien en cours.', 'لا شيء قيد التنفيذ.') + '</div>') + '</div>' +
    '<div class="hs"><h4 class="hh">✅ ' + tt('Prêtes à résoudre (leçons étudiées)', 'جاهزة للحل (دروس مدروسة)') + ' · ' + ready.length + '</h4>' + (ready.length ? qhRows(ready, 8) + more(ready.length) : '<div class="sub">' + tt('Aucune pour le moment.', 'لا يوجد حاليًا.') + '</div>') + '</div>' +
    '<div class="row"><button class="ghost" data-act="close">' + tt('Fermer', 'إغلاق') + '</button></div>');
}
/* ---- simulations / examens blancs : séance QCM sur plusieurs leçons, non liée à une leçon (act ty 'annales', q = questions, c = bonnes réponses, m = minutes, n '#sim') ---- */
function simList() { return myActs().filter(function (x) { return x.ty === 'annales' && x.q > 0; }).sort(function (a, b) { return a.d < b.d ? 1 : a.d > b.d ? -1 : 0; }); }
function simHubHtml() {
  var l = simList(), q = 0, c = 0, g = 0; l.forEach(function (x) { q += +x.q; if (x.c >= 0 && x.c != null) { c += +x.c; g += +x.q; } });
  var rows = l.slice(0, 6).map(function (x) { return '<div style="display:flex;align-items:center;gap:8px;padding:6px 0;border-top:1px solid var(--bd);font-size:14px"><span dir="auto" style="flex:1;min-width:0"><b>' + esc(x.lb || tt('Simulation', 'محاكاة')) + '</b><br><span class="sub">' + esc(fshort(x.d)) + ' · ' + x.q + ' QCM' + (x.c != null ? ' · ' + x.c + '/' + x.q + ' (' + Math.round(x.c * 100 / x.q) + ' %)' : '') + (x.m > 0 ? ' · ' + esc(fmtTotal(x.m)) : '') + '</span></span><button class="ghost" style="flex:none;min-height:0;height:34px;padding:0 10px" data-act="simedit" data-id="' + esc(x.id) + '">✏️</button></div>'; }).join('');
  return '<div class="hs"><h4 class="hh">📝 ' + tt('Simulations / examens blancs', 'المحاكاة / الامتحانات التجريبية') + (l.length ? ' · ' + l.length : '') + '</h4>' +
    '<div class="sub" style="margin-bottom:4px">' + tt('Pour une séance qui mélange plusieurs leçons.', 'لجلسة أسئلة تشمل عدة دروس.') + (g ? ' ' + tt('Réussite : ', 'النجاح: ') + '<b>' + Math.round(c * 100 / g) + ' %</b>' : '') + '</div>' + rows +
    '<button class="cpa" data-act="simadd" style="height:40px;font-size:13px;margin:8px 0 0">➕ ' + tt('Enregistrer une simulation', 'تسجيل محاكاة') + '</button></div>';
}
function simSheet(id) {
  var x = null; if (id) D.acts.forEach(function (a) { if (a.id === id) x = a; }); var td = today();
  var inp = function (iid, v, ph, extra) { return '<input id="' + iid + '" type="text" inputmode="numeric" placeholder="' + ph + '" value="' + (v != null && v !== '' ? esc(String(v)) : '') + '"' + (extra || '') + '>'; };
  var hh = x && x.m > 0 ? Math.floor(x.m / 60) : '', mm = x && x.m > 0 ? x.m % 60 : '';
  sheet('<h3>📝 ' + (x ? tt('Modifier la simulation', 'تعديل المحاكاة') : tt('Simulation / examen blanc', 'محاكاة / امتحان تجريبي')) + '</h3>' +
    '<p class="sub" style="margin:0 0 6px">' + tt('Séance qui couvre plusieurs leçons. Elle compte dans vos QCM résolus et votre temps, sans changer les QCM de chaque leçon.', 'جلسة تشمل عدة دروس. تُحسب في عدد الأسئلة المحلولة وفي الوقت، دون أن تغيّر QCM كل درس.') + '</p>' +
    '<label>' + tt('Nom (facultatif)', 'الاسم (اختياري)') + '</label><input id="smL" type="text" dir="auto" maxlength="120" placeholder="' + tt('Simulation', 'محاكاة') + '" value="' + esc(x ? x.lb || '' : '') + '">' +
    '<label>' + tt('Date', 'التاريخ') + '</label><input id="smD" type="date" value="' + esc(x ? x.d : td) + '" max="' + td + '">' +
    '<label>' + tt('Nombre de questions', 'عدد الأسئلة') + '</label>' + inp('smQ', x ? x.q : '', '120') +
    '<label>' + tt('Bonnes réponses (facultatif)', 'الإجابات الصحيحة (اختياري)') + '</label>' + inp('smC', x && x.c != null ? x.c : '', '90') +
    '<label>' + tt('Durée (facultatif)', 'المدة (اختياري)') + '</label><div style="display:flex;gap:8px;align-items:center">' + inp('smH', hh, '2', ' style="flex:1"') + '<span>h</span>' + inp('smM', mm, '30', ' style="flex:1"') + '<span>min</span></div>' +
    '<div class="row" style="margin-top:12px">' + (x ? '<button class="ghost" data-act="simdel" data-id="' + esc(x.id) + '">' + tt('Supprimer', 'حذف') + '</button>' : '<button class="ghost" data-act="close">' + tt('Annuler', 'إلغاء') + '</button>') + '<button class="big" data-act="simsave" data-id="' + esc(x ? x.id : '') + '">' + tt('Enregistrer', 'حفظ') + '</button></div>');
}
function simSave(id) {
  var g = function (k) { return String(($(k) || {}).value || '').trim(); }, num = function (v, mx) { if (v === '') return null; if (!/^\d+$/.test(v)) return -1; var n = parseInt(v, 10); return n <= mx ? n : -1; };
  var q = num(g('smQ'), 2000), c = num(g('smC'), 2000), h = num(g('smH'), 24), m = num(g('smM'), 600), d = g('smD');
  if (!(q > 0)) return toast(tt('Indiquez le nombre de questions.', 'اكتبي عدد الأسئلة.'));
  if (c === -1 || h === -1 || m === -1) return toast(tt('Saisissez un nombre valide.', 'اكتبي عددًا صحيحًا.'));
  if (c != null && c > q) return toast(tt('Les bonnes réponses ne peuvent pas dépasser le nombre de questions.', 'لا يمكن أن تكون الإجابات الصحيحة أكثر من عدد الأسئلة.'));
  if (!isDate(d) || d > today()) d = today();
  var tot = (h || 0) * 60 + (m || 0); if (tot > 1440) return toast(tt('Saisissez une durée valide.', 'اكتبي مدة صحيحة.'));
  var x = null; if (id) D.acts.forEach(function (a) { if (a.id === id) x = a; });
  if (!x) { x = { id: uid(), pid: D.cur, ty: 'annales', d: d, m: 0, les: '', subj: '', lb: '', n: '#sim' }; D.acts.push(x); }
  x.d = d; x.q = q; x.m = tot; x.lb = g('smL').slice(0, 120); if (c != null) x.c = c; else delete x.c;
  save(); closeSheet(); render(); toast(tt('Simulation enregistrée ✓', 'تم تسجيل المحاكاة ✓'));
}
function simDel(id) {
  var k = -1; D.acts.forEach(function (a, i) { if (a.id === id) k = i; }); if (k < 0) return; var x = D.acts[k];
  D.acts.splice(k, 1); save(); closeSheet(); render();
  toastUndo(tt('Simulation supprimée', 'حُذفت المحاكاة'), tt('Annuler', 'تراجع'), function () { D.acts.splice(Math.min(k, D.acts.length), 0, x); save(); render(); });
}
function qhSearch() {
  var q = cpNorm((($('qhQ') || {}).value || '').trim()), box = $('qhRes'), p = cur(); if (!box || !p) return;
  if (!q) { box.innerHTML = ''; return; }
  var r = allLessons(p).filter(function (l) { return cpNorm(l.t).indexOf(q) >= 0; });
  box.innerHTML = r.length ? '<div style="margin-top:6px">' + qhRows(r, 8) + '</div>' : '<div class="sub" style="padding:8px 2px">' + tt('Aucun résultat.', 'لا نتيجة.') + '</div>';
}
function qgSheet() {
  var p = cur(); if (!p) return;
  sheet('<h3>🎯 ' + tt('Objectif QCM de la semaine', 'هدف QCM الأسبوعي') + '</h3><p class="sub">' + tt('Nombre de questions à résoudre chaque semaine.', 'عدد الأسئلة التي تريدين حلّها كل أسبوع.') + '</p><input id="qgIn" type="text" inputmode="numeric" value="' + (p.qg || '') + '" placeholder="100">' +
    '<div class="row"><button class="ghost" data-act="qgback">' + tt('Annuler', 'إلغاء') + '</button><button class="big" data-act="qgsave">' + tt('Enregistrer', 'حفظ') + '</button></div>');
}
/* ---- Tableau de progression ---- */
var ST = { m: '' };
function stBar(pct, mint) { return '<div class="pbar' + (mint ? ' mint' : '') + '"><i style="width:' + Math.max(0, Math.min(100, pct)) + '%"></i></div>'; }
function stCal() {
  var set = studiedDays(), td = today(), mo = ST.m || td.slice(0, 7), y = +mo.slice(0, 4), mi = +mo.slice(5, 7) - 1, first = new Date(y, mi, 1), off = (first.getDay() + 6) % 7, nd = new Date(y, mi + 1, 0).getDate(), h = '', i;
  var w = ['L', 'M', 'M', 'J', 'V', 'S', 'D']; if (ar()) w = ['إ', 'ث', 'ر', 'خ', 'ج', 'س', 'ح'];
  w.forEach(function (x) { h += '<span class="w">' + x + '</span>'; });
  for (i = 0; i < off; i++) h += '<button class="e" tabindex="-1"></button>';
  for (i = 1; i <= nd; i++) {
    var d = mo + '-' + (i < 10 ? '0' : '') + i, mn = minutesOn(d, d), lv = mn >= 180 ? 4 : mn >= 120 ? 3 : mn >= 60 ? 2 : (mn > 0 || set[d]) ? 1 : 0;
    h += '<button class="l' + lv + (d === td ? ' tdy' : '') + '" data-act="dayopen" data-d="' + d + '">' + i + '</button>';
  }
  return '<div class="nv"><button data-act="stmo" data-d="-1">‹</button><b>' + esc(new Date(y, mi, 1).toLocaleDateString(loc(), { month: 'long', year: 'numeric' })) + '</b><button data-act="stmo" data-d="1">›</button></div><div class="scal">' + h + '</div>' +
    '<div class="sub" style="margin-top:6px">' + tt('Plus c’est foncé, plus vous avez étudié (1 h · 2 h · 3 h+).', 'كلما كان اللون أغمق زادت مدة الدراسة (ساعة · ساعتان · 3 ساعات+).') + '</div>';
}
function statsHtml() {
  var p = cur(); if (!p) return ''; var td = today(), set = studiedDays(), ls = allLessons(p), done = ls.filter(function (l) { return l.s === 'done'; }).length;
  var cs = studyStreak(), ks = Object.keys(set).sort(), best = 0, run = 0, prev = '';
  ks.forEach(function (d) { run = prev && addDays(prev, 1) === d ? run + 1 : 1; if (run > best) best = run; prev = d; });
  var pkHid = 0, packs = p.blocs.map(function (b) {
    var all = [], subs = b.subjects.map(function (sj) { sj.lessons.forEach(function (l) { all.push(l); }); var t = sj.lessons.length, dn = sj.lessons.filter(function (l) { return l.s === 'done'; }).length, qd = sj.lessons.filter(function (l) { return l.q; }).length; return t ? '<div class="stsub"><div><span dir="auto">' + esc(sj.name || '—') + '</span><b>' + dn + '/' + t + '</b></div>' + stBar(dn * 100 / t) + '</div>' : ''; }).join('');
    var t = all.length, dn = all.filter(function (l) { return l.s === 'done'; }).length, qd = all.filter(function (l) { return l.q; }).length; if (!t) return '';
    if (!U.pkAll && !dn && !qd && !all.some(function (l) { return l.sp || (l.qh && l.qh.length); })) { pkHid++; return ''; }
    return '<details class="cpd"><summary><b dir="auto">' + esc(b.name) + '</b><span>' + Math.round(dn * 100 / t) + '%</span></summary><div style="padding:8px 12px 10px"><div class="stsub"><div><span>📖 ' + tt('Leçons', 'الدروس') + '</span><b>' + dn + '/' + t + '</b></div>' + stBar(dn * 100 / t) + '</div><div class="stsub"><div><span>📋 QCM</span><b>' + qd + '/' + t + '</b></div>' + stBar(qd * 100 / t, true) + '</div><div class="sub" style="margin:10px 0 4px">' + tt('Par matière', 'حسب المادة') + '</div>' + subs + '</div></details>';
  }).join('');
  // répartition du temps
  var tm = { s: 0, r: 0, q: 0, o: 0 }, pomo = 0, all = 0, byDay = {};
  myActs().forEach(function (x) { var m = +x.m || 0; if (m <= 0) return; var n = String(x.n || ''); all += m; byDay[x.d] = (byDay[x.d] || 0) + m; if (n.indexOf('#pomo') >= 0) pomo += m;
    if (x.ty === 'revision' || n.indexOf('#rev') >= 0) tm.r += m; else if (x.ty === 'qcm' || x.ty === 'annales') tm.q += m; else if (x.ty === 'lesson') tm.s += m; else tm.o += m; });
  var trow = function (lab, v) { return '<div class="stsub"><div><span>' + lab + '</span><b>' + fmtTotal(v) + (all ? ' · ' + Math.round(v * 100 / all) + '%' : '') + '</b></div>' + stBar(all ? v * 100 / all : 0) + '</div>'; };
  var wkS = {}; Object.keys(byDay).forEach(function (d) { var w = mondayOf(d); wkS[w] = (wkS[w] || 0) + byDay[d]; });
  var bd = Object.keys(byDay).sort(function (a, b) { return byDay[b] - byDay[a]; })[0], bw = Object.keys(wkS).sort(function (a, b) { return wkS[b] - wkS[a]; })[0];
  // prévision (voir fcCalc)
  var fo = fcCalc(p), fc, fr = function (l, v) { return '<div class="stsub"><div><span>' + l + '</span><b>' + v + '</b></div></div>'; };
  if (!fo.left) fc = tt('🎉 Toutes les leçons sont terminées.', '🎉 أنهيتِ كل الدروس.');
  else {
    fc = (fo.need != null ? fr(tt('Rythme nécessaire', 'الإيقاع المطلوب'), fcNum(fo.need) + ' ' + tt('leçon/jour', 'درس/يوم') + ' (≈ ' + fcWeek(fo.need) + tt('/sem.', '/أسبوع') + ')') : '') +
      fr(tt('Votre rythme', 'إيقاعك'), fo.rate != null ? fcNum(fo.rate) + ' ' + tt('leçon/jour', 'درس/يوم') : tt('après ' + FC_DAYS + ' jours d’étude (' + Math.min(fo.since, FC_DAYS) + '/' + FC_DAYS + ')', 'بعد ' + FC_DAYS + ' يومًا من الدراسة (' + Math.min(fo.since, FC_DAYS) + '/' + FC_DAYS + ')')) +
      (fo.le ? fr(tt('Fin des leçons (plan)', 'نهاية الدروس (الخطة)'), esc(fdate(fo.le))) : '') +
      (fo.rate != null && fo.need != null ? (fo.rate >= fo.need ? '<div class="sub" style="margin-top:6px">✅ ' + tt('À ce rythme, fin estimée le ' + esc(fdate(fo.end)) + '.', 'بهذا الإيقاع، النهاية المتوقعة يوم ' + esc(fdate(fo.end)) + '.') + '</div>' :
        '<div class="sub" style="margin-top:6px">⚠️ ' + tt('Il manque ' + fcNum(fo.need - fo.rate) + ' leçon/jour : augmentez un peu le rythme ou replanifiez.', 'ينقص ' + fcNum(fo.need - fo.rate) + ' درس/يوم: ارفعي الإيقاع قليلًا أو أعيدي الجدولة.') + '</div>') : '') +
      (fo.rate == null && fo.need == null ? '<div class="sub">' + tt('Pas encore assez de données.', 'لا توجد بيانات كافية بعد.') + '</div>' : '');
  }
  var kp = function (v, l) { return '<div><b>' + v + '</b><span>' + l + '</span></div>'; };
  return '<div class="hs"><h4 class="hh">🗓️ ' + tt('Calendrier d’étude', 'تقويم الدراسة') + '</h4><div id="stCal">' + stCal() + '</div></div>' +
    '<div class="hs"><h4 class="hh">📚 ' + tt('Progression par pack', 'التقدّم حسب الـPack') + '</h4>' + (packs || '<div class="sub">' + tt('Aucun pack commencé pour l’instant.', 'لم تبدئي أي Pack بعد.') + '</div>') +
      (pkHid ? '<button class="btn sm" style="margin-top:8px" data-act="pkall">' + tt('Voir aussi les ' + pkHid + ' pack(s) pas encore commencés', 'عرض الـPacks غير المبدوءة (' + pkHid + ')') + '</button>' : U.pkAll ? '<button class="btn sm" style="margin-top:8px" data-act="pkall">' + tt('Masquer les packs pas encore commencés', 'إخفاء الـPacks غير المبدوءة') + '</button>' : '') + '</div>' +
    '<div class="hs"><h4 class="hh">⏱️ ' + tt('Répartition du temps', 'توزيع الوقت') + '</h4>' + (all ? trow('📖 ' + tt('Étude', 'دراسة'), tm.s) + trow('🔁 ' + tt('Révisions', 'مراجعات'), tm.r) + trow('📋 QCM', tm.q) + (tm.o ? trow('•••', tm.o) : '') + '<div class="sub" style="margin-top:6px">🍅 ' + tt('dont Pomodoro : ', 'منها بالبومودورو: ') + '<b>' + fmtTotal(pomo) + '</b></div>' : '<div class="sub">' + tt('Pas encore de temps enregistré.', 'لا يوجد وقت مسجّل بعد.') + '</div>') + '</div>' +
    '<div class="hs"><h4 class="hh">📈 ' + tt('Prévision', 'التوقّع') + '</h4><div style="line-height:1.6;font-size:14px">' + fc + '</div></div>';
}
function statsHub() { SHR = function () { statsHub(); }; if (!cur()) return; sheet('<h3>📊 ' + tt('Mon tableau de progression', 'لوحة تقدّمي') + '</h3>' + statsHtml() + '<div class="row"><button class="ghost" data-act="close">' + tt('Fermer', 'إغلاق') + '</button></div>'); }
/* ---- Mes cours & QCM : liste complète du programme (un seul onglet) ---- */
var CP = { q: '', f: 'all' };
function cpNorm(x) { return String(x || '').toLowerCase().replace(/œ/g, 'oe').replace(/æ/g, 'ae').normalize('NFD').replace(/[̀-ͯ]/g, ''); }
function cpSt(l) { return l.s === 'done' ? 'done' : l.sp ? 'part' : l.s === 'skip' ? 'skip' : 'todo'; }
function cpQn(l) { qcmMigrate(l); return l.q ? 'done' : qhSum(l) > 0 ? 'part' : 'todo'; }
function cpMatch(l, sj, q) {
  var st = cpSt(l), f = CP.f;
  if (f === 'todo' && (st === 'done' || st === 'skip')) return false;
  if (f === 'part' && st !== 'part') return false;
  if (f === 'done' && st !== 'done') return false;
  if (f === 'qcm' && !(st === 'done' && cpQn(l) !== 'done')) return false;
  if (q && cpNorm(l.t).indexOf(q) < 0 && (!sj || cpNorm(sj.name).indexOf(q) < 0)) return false;
  return true;
}
function cpList() {
  var p = cur(); if (!p) return '';
  var q = cpNorm(CP.q.trim()), h = '', f = CP.f, firstOpen = false, any = false;
  p.blocs.forEach(function (b) {
    var bh = '';
    b.subjects.forEach(function (sj) {
      var rows = '', tot = sj.lessons.length, dn = 0, hasTodo = false;
      sj.lessons.forEach(function (l) {
        var st = cpSt(l); if (st === 'done') dn++; if (st !== 'done' && st !== 'skip') hasTodo = true;
        if (!cpMatch(l, sj, q)) return;
        var qs = cpQn(l);
        var b1 = st === 'done' ? '<span class="cpb ok">📖 ✓</span>' : st === 'part' ? '<span class="cpb pt">📖 ⏳</span>' : st === 'skip' ? '<span class="cpb">⏭</span>' : '';
        var b2 = qs === 'done' ? '<span class="cpb ok">📋 ✓</span>' : qs === 'part' ? '<span class="cpb pt">📋 ' + qhSum(l) + '</span>' : '';
        rows += '<button class="cpr" data-act="cpgo" data-id="' + esc(l.id) + '"><span dir="auto">' + esc(l.t) + '</span><span class="cpbs">' + b1 + b2 + '</span></button>';
      });
      if (!rows) return; any = true;
      var op = (q || f !== 'all') ? ' open' : (!firstOpen && hasTodo ? (firstOpen = true, ' open') : '');
      bh += '<details class="cpd"' + op + '><summary><b dir="auto">' + esc(sj.name || '—') + '</b><span>' + dn + ' / ' + tot + '</span></summary>' + rows + '</details>';
    });
    if (bh) h += '<div class="dh" dir="auto">' + esc(b.name) + '</div>' + bh;
  });
  return any ? h : '<p class="sub" style="padding:14px 4px">' + tt('Aucune leçon ne correspond.', 'لا يوجد درس مطابق.') + '</p>';
}
function cpSheet() {
  SHR = function () { cpSheet(); };
  var fl = [['all', tt('Toutes', 'الكل')], ['todo', tt('À étudier', 'للدراسة')], ['part', tt('Commencées', 'بدأتُها')], ['qcm', tt('QCM à faire', 'QCM للحل')], ['done', tt('Terminées', 'منتهية')]];
  sheet('<div class="cptop"><h3>📚 ' + tt('Mes cours & QCM', 'دروسي و QCM') + '</h3>' +
    '<p class="sub" style="margin:0 0 8px">' + tt('Tout le programme : touchez une leçon pour l’étudier, faire son QCM ou la supprimer. Ou tirez-en une au hasard.', 'كل البرنامج: اضغطي على درس لدراسته أو حلّ QCM الخاص به أو حذفه. أو اختاري درسًا عشوائيًا.') + '</p>' +
    '<input id="cpQ" type="search" dir="auto" autocomplete="off" placeholder="' + tt('🔍 Chercher une leçon…', '🔍 ابحثي عن درس…') + '" value="' + esc(CP.q) + '" style="height:44px;font-size:15px;margin:0 0 8px">' +
    '<div class="cpf" id="cpF">' + fl.map(function (x) { return '<button data-act="cpf" data-v="' + x[0] + '" class="' + (CP.f === x[0] ? 'on' : '') + '">' + x[1] + '</button>'; }).join('') + '</div>' +
    '<button class="cprand" data-act="cprand">🎲 ' + tt('Une leçon au hasard', 'درس عشوائي') + '</button></div>' +
    '<div id="cpList">' + cpList() + '</div><div class="row" style="margin-top:12px"><button class="ghost" data-act="close">' + tt('Fermer', 'إغلاق') + '</button></div>');
}
function cpRefresh() { var b = $('cpList'); if (b) b.innerHTML = cpList(); var f = $('cpF'); if (f) f.querySelectorAll('button').forEach(function (x) { x.classList.toggle('on', x.getAttribute('data-v') === CP.f); }); }
function cpRandom() {
  var p = cur(), pool = [], q = cpNorm(CP.q.trim());
  allLessons(p).forEach(function (l) { var st = cpSt(l); if (CP.f === 'qcm' ? !cpMatch(l, null, q) : (st === 'done' || st === 'skip' || !cpMatch(l, null, q))) return; pool.push(l); });
  if (!pool.length) { toast(tt('Aucune leçon disponible.', 'لا يوجد درس متاح.')); return; }
  cpAct(pool[Math.floor(Math.random() * pool.length)].id);
}
function cpAct(id) {
  SHR = function () { cpAct(id); };
  var p = cur(), f = findLesson(p, id); if (!f) { cpSheet(); return; } var l = f.l, st = cpSt(l), qs = cpQn(l), sm = studyMin(id), qn = qhSum(l);
  var stT = st === 'done' ? tt('Étudiée ✓', 'مدروس ✓') : st === 'part' ? tt('Commencée ⏳', 'بدأتِ الدرس ⏳') : tt('Pas encore étudiée', 'لم يُدرس بعد');
  var csc = qhScore(l), qT = (qs === 'done' ? tt('QCM terminés ✓', 'QCM منتهية ✓') : qn > 0 ? qn + ' ' + tt('QCM résolus', 'سؤال محلول') : tt('QCM pas commencés', 'QCM لم تبدأ')) + (csc ? ' · ' + tt('réussite ', 'نجاح ') + csc.pct + ' %' + (csc.g >= WEAK_MIN && csc.pct < WEAK_PCT ? ' ⚠️' : '') : '');
  sheet('<h3 dir="auto" style="margin-bottom:2px">' + esc(l.t) + '</h3><p class="sub" dir="auto" style="margin:0 0 4px">' + esc(f.b.name) + ' · ' + esc(f.s.name || '') + '</p>' +
    '<p class="sub" style="margin:0 0 12px">' + stT + (sm > 0 ? ' · ' + esc(fmtTotal(sm)) : '') + ' · ' + qT + '</p>' +
    '<button class="cpa pk" data-act="study" data-id="' + esc(id) + '">📖 ' + (st === 'done' ? tt('Revoir la leçon', 'مراجعة الدرس') : st === 'part' ? tt('Continuer la leçon', 'متابعة الدرس') : tt('Étudier la leçon', 'دراسة الدرس')) + '</button>' +
    '<button class="cpa pk" data-act="qcm" data-id="' + esc(id) + '">📋 ' + tt('Résoudre les QCM', 'حلّ الأسئلة (QCM)') + '</button>' +
    '<button class="cpa" data-act="les" data-id="' + esc(id) + '">ℹ️ ' + tt('Détails et historique', 'التفاصيل والسجل') + '</button>' +
    '<button class="cpa dg" data-act="cpdel" data-id="' + esc(id) + '">🗑 ' + tt('Supprimer du programme', 'حذف من البرنامج') + '</button>' +
    '<div class="row"><button class="ghost" data-act="cpback">← ' + tt('Retour à la liste', 'العودة إلى القائمة') + '</button></div>');
}
function cpDelAsk(id) {
  var p = cur(), f = findLesson(p, id); if (!f) return; var l = f.l;
  var nt = D.tasks.filter(function (x) { return x.les === id && !x.x; }).length, na = D.acts.filter(function (x) { return x.les === id; }).length;
  sheet('<h3>🗑 ' + tt('Supprimer cette leçon ?', 'حذف هذا الدرس؟') + '</h3><p dir="auto"><b>' + esc(l.t) + '</b></p>' +
    '<p class="sub">' + tt('Elle sera retirée du programme. Les autres leçons gardent leur ordre. Le temps d’étude déjà enregistré (' + na + ' entrée(s)) est conservé' + (nt ? ' ; ' + nt + ' tâche(s) planifiée(s) non faite(s) seront retirées du plan.' : '.'),
      'سيُزال الدرس من البرنامج وتبقى بقية الدروس بترتيبها. الوقت المسجّل سابقًا (' + na + ') يبقى محفوظًا' + (nt ? ' ، وتُزال ' + nt + ' مهمة مجدولة غير منجزة من الخطة.' : '.')) + '</p>' +
    '<p class="sub">' + tt('Vous pourrez annuler juste après.', 'يمكنك التراجع مباشرة بعد الحذف.') + '</p>' +
    '<div class="row"><button class="ghost" data-act="cpgo" data-id="' + esc(id) + '">' + tt('Annuler', 'إلغاء') + '</button><button class="big" style="background:#C0392B" data-act="cpdelok" data-id="' + esc(id) + '">' + tt('Supprimer', 'حذف') + '</button></div>');
}
function cpDelDo(id) {
  var p = cur(), f = findLesson(p, id); if (!f) { closeSheet(); return; }
  var ls = f.s.lessons, idx = ls.indexOf(f.l), l = f.l, sj = f.s;
  var tk = D.tasks.filter(function (x) { return x.les === id && !x.x; });
  var ac = D.acts.filter(function (x) { return x.les === id && !x.lb; });
  ls.splice(idx, 1); IDX.m = null;
  D.tasks = D.tasks.filter(function (x) { return !(x.les === id && !x.x); });
  ac.forEach(function (x) { x.lb = l.t; });
  save(); closeSheet(); render();
  toastUndo(tt('Leçon supprimée', 'تم حذف الدرس'), tt('Annuler', 'تراجع'), function () {
    sj.lessons.splice(Math.min(idx, sj.lessons.length), 0, l); IDX.m = null;
    tk.forEach(function (x) { D.tasks.push(x); }); ac.forEach(function (x) { x.lb = ''; });
    save(); render();
  });
}
function planSearchHtml() { return '<input class="srch" id="planQ" type="search" dir="auto" autocomplete="off" placeholder="' + tt('🔍 Chercher une leçon dans le plan…', '🔍 ابحثي عن درس في الخطة…') + '"><div class="sres" id="planRes"></div>'; }
function planSearch() {
  var q = (($('planQ') || {}).value || '').trim().toLowerCase(), box = $('planRes'), p = cur(); if (!box || !p) return;
  if (!q) { box.innerHTML = ''; return; }
  var tk = {}; D.tasks.forEach(function (x) { if (x.st && x.les && x.d && (!tk[x.les] || x.d < tk[x.les])) tk[x.les] = x.d; });
  var out = allLessons(p).filter(function (l) { return String(l.t).toLowerCase().indexOf(q) >= 0; }).slice(0, 8);
  box.innerHTML = out.length ? out.map(function (l) {
    var d = l.s === 'done' && isDate(l.d) ? l.d : tk[l.id] || '', st = l.s === 'done' ? tt('Terminée', 'منجز') + (d ? ' · ' + fshort(d) : '') : d ? tt('Prévue ', 'مقرر ') + fshort(d) : tt('Non planifiée', 'غير مجدول');
    return '<button data-act="gotoles" data-d="' + esc(d) + '"><span dir="auto" style="min-width:0">' + esc(l.t) + '</span><small>' + esc(st) + '</small></button>'; }).join('') : '<p class="sub">' + tt('Aucune leçon trouvée.', 'لم يُعثر على درس.') + '</p>';
}
/* ---- jours sans étude ---- */
function offSheet() {
  var rows = (D.off || []).map(function (r, i) { return { r: r, i: i }; }).filter(function (o) { return o.r.b >= today(); }).sort(function (x, y) { return x.r.a < y.r.a ? -1 : 1; });
  var list = rows.length ? rows.map(function (o) { return '<div style="display:flex;align-items:center;gap:8px;padding:6px 0;border-top:1px solid var(--bd)"><div style="flex:1;min-width:0">' + esc(o.r.a === o.r.b ? fdate(o.r.a) : fshort(o.r.a) + ' → ' + fdate(o.r.b)) + '</div><button class="x" data-act="offdel" data-i="' + o.i + '" aria-label="x" style="width:28px;height:28px;border-radius:50%;background:#F1F3FA">×</button></div>'; }).join('') : '<p class="sub">' + tt('Aucun jour sans étude à venir.', 'لا توجد أيام بلا دراسة قادمة.') + '</p>';
  sheet('<h3>' + tt('Jours sans étude', 'أيام بلا دراسة') + '</h3><p class="sub" style="margin-bottom:6px">' + tt('Gardes, voyage, maladie… Aucune leçon ne sera planifiée ces jours-là ; les leçons suivantes sont décalées dans le même ordre.', 'حراسة، سفر، مرض… لن تُجدوَل دروس في هذه الأيام، وتنزاح الدروس التالية بنفس الترتيب.') + '</p>' + list +
    '<label style="margin-top:10px">' + tt('Du', 'من') + '</label><input type="date" id="offA" value="' + today() + '" min="' + today() + '"><label>' + tt('Au (inclus)', 'إلى (شاملًا)') + '</label><input type="date" id="offB" value="' + today() + '" min="' + today() + '">' +
    '<div class="row"><button class="ghost" data-act="close">' + tt('Fermer', 'إغلاق') + '</button><button class="big" data-act="offadd">' + tt('Ajouter', 'إضافة') + '</button></div>');
}
function afterOffChange() {
  var p = cur(); if (p && p.plan && planParams(p).exam) planPreview(p, planParams(p)); else { offSheet(); render(); }
}
/* ---- sauvegarde : rappel ---- */
function backupBanner(p) {
  var b = $('bkBanner'); if (!b) return;
  var has = p && (D.acts.length || allLessons(p).some(function (l) { return l.s === 'done'; }));
  var ref = D.bk || D.since || today(), age = daysBetween(ref, today()), need = D.bk ? 7 : 3;
  if (!has || age < need || D.snooze === today()) { b.hidden = true; return; }
  b.hidden = false;
  b.innerHTML = '<span>💾 ' + (D.bk ? tt('Dernière sauvegarde il y a ' + age + ' jours.', 'آخر نسخة احتياطية قبل ' + age + ' يومًا.') : tt('Vous n’avez pas encore sauvegardé vos données.', 'لم تحفظي نسخة احتياطية بعد.')) + '</span><button data-act="backup">' + tt('Sauvegarder', 'احفظي نسخة') + '</button><button class="g" data-act="bksnooze">' + tt('Plus tard', 'لاحقًا') + '</button>';
}
/* ---- prévision : rythme nécessaire (plan) vs rythme réel (14 derniers jours, affiché seulement après 14 jours d'étude) ---- */
var FC_DAYS = 14;
function fcCalc(p) {
  var ls = allLessons(p).filter(function (l) { return l.s !== 'skip'; }), td = today(), done = ls.filter(function (l) { return l.s === 'done'; }), left = ls.length - done.length;
  var ds = done.filter(function (l) { return isDate(l.d); }), first = ds.reduce(function (m, l) { return !m || l.d < m ? l.d : m; }, ''), rec = ds.filter(function (l) { var k = daysBetween(l.d, td); return k >= 0 && k <= FC_DAYS - 1; }).length;
  var since = first ? daysBetween(first, td) + 1 : 0, span = Math.min(FC_DAYS, since), pl = p.plan || {}, ex = pl.exam || p.target || '', le = ex ? addDays(ex, -7 * (pl.fin != null ? pl.fin : 6) - 1) : '';
  var dl = le && le >= td ? daysBetween(td, le) + 1 : 0, need = dl ? left / dl : null, rate = since >= FC_DAYS && span ? rec / span : null;
  return { n: ls.length, left: left, since: since, rate: rate, need: need, le: dl ? le : '', end: rate ? addDays(td, Math.ceil(left / rate)) : '' };
}
function fcNum(x) { return (Math.round(x * 10) / 10).toLocaleString(loc()); }
function fcWeek(x) { return Math.ceil(x * 7 - 0.05); }
/* ---- projection : à quel rythme je finis ? ---- */
function paceInfo(p) {
  var box = $('pace'); if (!box) return;
  if (!p) { box.hidden = true; return; }
  var f = fcCalc(p), cls = 'pace', html = '';
  if (!f.n) { box.hidden = true; return; }
  if (!f.left) html = tt('🎉 Toutes les leçons sont terminées.', '🎉 أنهيتِ كل الدروس.');
  else if (f.need == null) {
    if (f.rate == null) { box.hidden = true; return; }
    html = tt('📈 Votre rythme : <b>' + fcNum(f.rate) + '</b> leçon/jour.', '📈 إيقاعك: <b>' + fcNum(f.rate) + '</b> درس/يوم.');
  } else if (f.rate == null) {
    cls += ' hint';
    html = tt('🎯 Pour finir les leçons à temps : <b>' + fcNum(f.need) + '</b> leçon/jour (≈ ' + fcWeek(f.need) + ' par semaine).', '🎯 لإنهاء الدروس في الوقت: <b>' + fcNum(f.need) + '</b> درس/يوم (≈ ' + fcWeek(f.need) + ' في الأسبوع).');
  } else if (f.rate >= f.need) {
    html = tt('✅ Votre rythme (<b>' + fcNum(f.rate) + '</b>/jour) suffit pour finir à temps.', '✅ إيقاعك (<b>' + fcNum(f.rate) + '</b>/يوم) كافٍ للإنهاء في الوقت.');
  } else {
    cls += ' warn';
    html = tt('⚠️ Votre rythme : <b>' + fcNum(f.rate) + '</b>/jour · nécessaire : <b>' + fcNum(f.need) + '</b>/jour.', '⚠️ إيقاعك: <b>' + fcNum(f.rate) + '</b>/يوم · المطلوب: <b>' + fcNum(f.need) + '</b>/يوم.');
  }
  box.className = cls; box.innerHTML = html; box.hidden = false;
}
/* ---- programmes : choisir, créer, renommer, supprimer ---- */
function progStats(p) { var ls = allLessons(p).filter(function (l) { return l.s !== 'skip'; }), d = ls.filter(function (l) { return l.s === 'done'; }).length; return { n: ls.length, d: d }; }
function progSheet() {
  var ids = Object.keys(D.programs);
  if (!ids.length) return newProgSheet();
  var rows = ids.map(function (id) { var p = D.programs[id], st = progStats(p), on = id === D.cur;
    return '<button class="btn" data-act="progpick" data-id="' + esc(id) + '" style="display:flex;width:100%;align-items:center;gap:10px;height:auto;min-height:52px;padding:8px 14px;margin:6px 0;text-align:start;' + (on ? 'border-color:var(--btn);background:#EAF0FF' : '') + '"><span style="flex:1;min-width:0" dir="auto"><b>' + esc(p.name) + '</b><br><span class="sub">' + st.d + ' / ' + st.n + ' ' + tt('leçons', 'درسًا') + '</span></span>' + (on ? '<svg class="i" style="width:20px;height:20px;color:var(--btn)"><use href="#i-check"/></svg>' : '') + '</button>'; }).join('');
  sheet('<h3>' + tt('Mes programmes', 'برامجي') + '</h3>' + rows +
    '<div class="row" style="margin-top:10px"><button class="ghost" data-act="progren">' + tt('Renommer', 'إعادة تسمية') + '</button><button class="ghost" data-act="progdel" style="color:#C0392B">' + tt('Supprimer', 'حذف') + '</button></div>' +
    '<div class="row"><button class="big" data-act="newprog">' + tt('+ Nouveau programme', '+ برنامج جديد') + '</button></div>');
}
function newProgSheet() {
  sheet('<h3>' + tt('Nouveau programme', 'برنامج جديد') + '</h3><label>' + tt('Nom', 'الاسم') + '</label><input type="text" id="npN" dir="auto" placeholder="' + tt('ex. Résidanat 2027', 'مثال: الإقامة 2027') + '">' +
    '<label>' + tt('Date de l’examen (facultatif)', 'تاريخ الامتحان (اختياري)') + '</label><input type="date" id="npE" min="' + esc(today()) + '">' +
    '<label>' + tt('Leçons — une par ligne, dans l’ordre voulu', 'الدروس — درس في كل سطر بالترتيب المطلوب') + '</label><textarea id="npL" dir="auto" style="width:100%;min-height:150px;border-radius:12px;border:1.5px solid var(--bd);font:inherit;padding:10px;margin:4px 0 8px" placeholder="' + tt('Leçon 1&#10;Leçon 2&#10;…', 'الدرس 1&#10;الدرس 2&#10;…') + '"></textarea>' +
    '<p class="sub" style="margin:0 0 10px">' + tt('Vous pourrez ensuite générer le plan, et ajouter une leçon à tout moment.', 'بعدها يمكنك إنشاء الخطة وإضافة درس في أي وقت.') + '</p>' +
    '<div class="row"><button class="ghost" data-act="close">' + tt('Annuler', 'إلغاء') + '</button><button class="big" data-act="npsave">' + tt('Créer', 'إنشاء') + '</button></div>');
}
function saveNewProg() {
  var name = (($('npN') || {}).value || '').trim(), ex = ($('npE') || {}).value || '', lines = (($('npL') || {}).value || '').split(/\r?\n/).map(function (x) { return x.trim(); }).filter(Boolean);
  if (!name) return toast(tt('Écrivez le nom du programme.', 'اكتبي اسم البرنامج.'));
  if (!lines.length) return toast(tt('Ajoutez au moins une leçon.', 'أضيفي درسًا واحدًا على الأقل.'));
  if (ex && (!isDate(ex) || ex <= today())) return toast(tt('Date d’examen future requise.', 'يلزم تاريخ امتحان في المستقبل.'));
  var id = 'p' + uid(), n = 0;
  var p = { id: id, name: name, goal: '', start: today(), target: ex, created: Date.now(), blocs: [{ id: 'b' + uid(), name: 'Pack 1', subjects: [{ id: 's' + uid(), name: name, lessons: lines.map(function (t) { n++; return { id: 'l' + n + uid(), t: t, p: 2, m: 2, s: 'todo' }; }) }] }] };
  D.programs[id] = p; D.cur = id; U.tab = 'home'; save(); closeSheet(); render();
  toast(tt(n + ' leçons ajoutées', n + ' درسًا أُضيف'));
  setTimeout(function () { planSheet(p); }, 250);
}
function renameSheet() { var p = cur(); if (!p) return; sheet('<h3>' + tt('Renommer', 'إعادة تسمية') + '</h3><input type="text" id="rnN" dir="auto" value="' + esc(p.name) + '" style="width:100%;height:50px;border-radius:14px;border:1.5px solid var(--bd);font:inherit;font-size:17px;padding:0 14px;margin:6px 0 10px"><div class="row"><button class="ghost" data-act="close">' + tt('Annuler', 'إلغاء') + '</button><button class="big" data-act="rnsave">' + tt('Enregistrer', 'حفظ') + '</button></div>'); }
function deleteSheet() { var p = cur(); if (!p) return; sheet('<h3>' + tt('Supprimer ce programme ?', 'حذف هذا البرنامج؟') + '</h3><p dir="auto"><b>' + esc(p.name) + '</b></p><p>' + tt('Ses leçons, ses tâches et ses minutes d’étude seront supprimées. Action irréversible : exportez une sauvegarde avant si besoin.', 'ستُحذف دروسه ومهامه ودقائق دراسته. لا يمكن التراجع: صدّري نسخة احتياطية قبل ذلك عند الحاجة.') + '</p><div class="row"><button class="ghost" data-act="close">' + tt('Annuler', 'إلغاء') + '</button><button class="big" data-act="progdelok" style="background:#C0392B">' + tt('Oui, supprimer', 'نعم، احذفي') + '</button></div>'); }
function resetSheet() {
  sheet('<h3>' + tt('Recommencer à zéro ?', 'البدء من الصفر؟') + '</h3><p>' + tt('Toutes les leçons redeviennent « à étudier » (même ordre). Seront effacés : leçons terminées, QCM, minutes, série de jours, tâches et plan actuel.', 'ستعود كل الدروس إلى «للدراسة» بنفس الترتيب. سيُمسح: الدروس المنجزة، QCM، الدقائق، الأيام المتواصلة، المهام والخطة الحالية.') + '</p><p class="sub">' + tt('Conseil : exportez d’abord une sauvegarde si vous voulez garder l’ancien avancement.', 'نصيحة: صدّري نسخة احتياطية أولًا إن أردتِ الاحتفاظ بالتقدّم القديم.') + '</p><div class="row"><button class="ghost" data-act="close">' + tt('Annuler', 'إلغاء') + '</button><button class="big" data-act="doreset">' + tt('Oui, recommencer', 'نعم، ابدئي من الصفر') + '</button></div>');
}
function doReset() {
  var p = cur(); if (!p) return;
  allLessons(p).forEach(function (l) { l.s = 'todo'; delete l.d; delete l.nq; delete l.q; delete l.qd; delete l.qn; delete l.qh; delete l.qt; delete l.qp; delete l.rvAt; delete l.e; });
  var mine = {}; myActs().forEach(function (x) { mine[x.id] = 1; }); D.acts = D.acts.filter(function (x) { return !mine[x.id]; }); D.tasks = D.tasks.filter(function (x) { return !findLesson(p, x.les); }); delete p.plan;
  save(); render(); planSheet(p);
  toast(tt('Avancement effacé. Choisissez les paramètres du plan.', 'تم مسح التقدّم. اختاري إعدادات الخطة.'));
}
function lightHtml(pr) {
  var keep = pr.lk > 0 && pr.lte > today(), o = function (v, t, sel) { return '<option value="' + v + '"' + (sel ? ' selected' : '') + '>' + t + '</option>'; };
  var dur = (keep ? o('keep', tt('Garder (jusqu’au ', 'إبقاؤها (حتى ') + esc(fshort(pr.lte)) + ')', true) : '') + o('0', tt('Non (rythme régulier)', 'لا (وتيرة منتظمة)'), !keep) + o('14', tt('2 semaines', 'أسبوعان')) + o('30', tt('1 mois', 'شهر واحد')) + o('60', tt('2 mois', 'شهران'));
  var k = keep ? pr.lk : 1, kk = ''; for (var i = 1; i <= 3; i++) kk += o(i, i + ' ' + tt(i > 1 ? 'leçons / jour' : 'leçon / jour', i > 1 ? 'دروس / يوم' : 'درس / يوم'), i === k);
  return '<label>' + tt('Début en douceur', 'بداية خفيفة') + '</label><div style="display:flex;gap:8px"><select id="pLt" style="flex:1.3">' + dur + '</select><select id="pLk" style="flex:1">' + kk + '</select></div>' +
    '<p class="sub" style="margin:4px 0 8px">' + tt('Moins de leçons au début ; les suivantes sont rattrapées ensuite, sans changer la date de fin ni l’ordre.', 'دروس أقل في البداية، ثم تُعوَّض بعدها دون تغيير تاريخ النهاية ولا الترتيب.') + '</p>';
}
function planSheet(p) {
  var pr = planParams(p), wd = '';
  for (var i = -1; i < 7; i++) wd += '<option value="' + i + '"' + (pr.off === i ? ' selected' : '') + '>' + (i < 0 ? tt('Aucun', 'لا يوجد') : new Date(2024, 0, 7 + i).toLocaleDateString(ar() ? 'ar-DZ' : 'fr-FR', { weekday: 'long' })) + '</option>';
  sheet('<h3>' + tt('Paramètres du plan', 'إعدادات الخطة') + '</h3>' +
    '<label>' + tt('Début du plan', 'بداية الخطة') + '</label><input type="date" id="pStart" value="' + esc(pr.start) + '" min="' + esc(today()) + '"><div style="display:flex;gap:8px;margin:0 0 8px"><button class="btn sm" data-act="pstart" data-d="0">' + tt('Aujourd’hui', 'اليوم') + '</button><button class="btn sm" data-act="pstart" data-d="1">' + tt('Demain', 'غدًا') + '</button></div>' +
    '<label>' + tt('Date de l’examen', 'تاريخ الامتحان') + '</label><input type="date" id="pExam" value="' + esc(pr.exam) + '">' +
    '<label>' + tt('Semaines de révision finale', 'أسابيع المراجعة النهائية') + '</label><input type="text" inputmode="numeric" id="pFin" value="' + pr.fin + '">' +
    '<label>' + tt('Jour de repos', 'يوم الراحة') + '</label><select id="pOff">' + wd + '</select>' +
    lightHtml(pr) +
    (p.plan ? '' : '<label>' + tt('Ordre des leçons', 'ترتيب الدروس') + '</label><select id="pOrd"><option value="prog">' + tt('Ordre du programme', 'ترتيب البرنامج') + '</option><option value="prio">' + tt('Par priorité (P1 d’abord)', 'حسب الأولوية') + '</option><option value="pack">' + tt('Pack par pack', 'حزمة بحزمة') + '</option></select>') +
    '<div class="row"><button class="ghost" data-act="close">' + tt('Annuler', 'إلغاء') + '</button><button class="big" data-act="planprev">' + tt('Voir l’aperçu', 'عرض المعاينة') + '</button></div>');
}
var PV = null;
function planPreview(p, o) {
  var ent = p.plan ? remaining(p) : initialOrder(p, o.order), g = genPlan(o, ent, p);
  if (g.err === 'nol') { toast(tt('Aucune leçon à planifier.', 'لا توجد دروس للجدولة.')); return; }
  if (g.err === 'bad') { toast(tt('Dates impossibles : la date d’examen est trop proche.', 'التواريخ غير ممكنة: موعد الامتحان قريب جدًا.')); return; }
  PV = { o: o, g: g };
  var five = g.asg.slice(0, 5).map(function (a) { return '<li>' + esc(fshort(a.d)) + ' — ' + esc(a.e.l.t) + '</li>'; }).join('');
  sheet('<h3>' + (p.plan ? tt('Aperçu : replanification', 'معاينة: إعادة الجدولة') : tt('Aperçu du plan', 'معاينة الخطة')) + '</h3><div class="sum">' +
    tt('Leçons restantes', 'الدروس المتبقية') + ' : <b>' + g.n + '</b><br>' + tt('Jours d’étude', 'أيام الدراسة') + ' : <b>' + g.days + '</b><br>' + (g.lgt ? tt('Début en douceur', 'بداية خفيفة') + ' : <b>' + g.lgt.k + ' ' + tt('/ jour jusqu’au ', '/ يوم حتى ') + esc(fshort(g.lgt.end)) + '</b> (' + g.lgt.n + ' ' + tt('leçons', 'درسًا') + ')<br>' + tt('Puis ≈ leçons par jour', 'ثم ≈ دروس في اليوم') + ' : <b>' + (Math.round(g.lgt.per * 10) / 10) + '</b><br>' : tt('≈ Leçons par jour', '≈ دروس في اليوم') + ' : <b>' + (Math.round(g.per * 10) / 10) + '</b><br>') + tt('Fin des leçons', 'نهاية الدروس') + ' : <b>' + esc(fdate(g.lastDay)) + '</b><br>' + tt('Révision finale', 'المراجعة النهائية') + ' : <b>' + esc(fdate(g.finStart)) + ' → ' + esc(fdate(o.exam)) + '</b><br>' + tt('Anciennes tâches remplacées', 'مهام قديمة ستُستبدل') + ' : <b>' + g.old + '</b>' +
    '</div>' + (g.lgt ? '<p class="sub">' + tt('Sans début en douceur : ≈ ', 'بدون بداية خفيفة: ≈ ') + (Math.round(g.per * 10) / 10) + tt(' leçons / jour. La date de fin reste la même.', ' دروس / يوم. تاريخ النهاية يبقى نفسه.') + '</p>' : '') + ((g.lgt ? g.lgt.per : g.per) > 12 ? '<p class="red">' + tt('Attention : plus de 12 leçons par jour.', 'تنبيه: أكثر من 12 درسًا في اليوم.') + '</p>' : '') +
    '<p style="margin-bottom:4px"><b>' + tt('Ordre conservé.', 'الترتيب محفوظ.') + '</b> ' + tt('Les 5 premières leçons :', 'أول 5 دروس:') + '</p><div class="sum"><ol>' + five + '</ol></div>' +
    '<p class="sub">' + tt('Aucune leçon terminée, tâche manuelle ni historique n’est touché.', 'لا يُمسّ أي درس منجز ولا مهمة يدوية ولا السجل.') + '</p>' +
    '<div class="row"><button class="ghost" data-act="planparams">' + tt('Modifier', 'تعديل') + '</button><button class="big" data-act="planapply">' + tt('Appliquer', 'تطبيق') + '</button></div>');
}
function readPlanForm(p) {
  var exam = ($('pExam') || {}).value || '', fin = parseInt(($('pFin') || {}).value, 10), off = parseInt(($('pOff') || {}).value, 10), ord = ($('pOrd') || {}).value || (p.plan && p.plan.order) || 'prog';
  if (!isDate(exam) || exam <= today()) { toast(tt('Saisissez une date d’examen future.', 'اكتبي تاريخ امتحان في المستقبل.')); return null; }
  var st = ($('pStart') || {}).value || ''; if (!isDate(st) || st < today()) st = today();
  if (st >= exam) { toast(tt('Le début doit précéder l’examen.', 'يجب أن يسبق البدء الامتحان.')); return null; }
  var lt = ($('pLt') || {}).value || '0', lk = parseInt(($('pLk') || {}).value, 10) || 1, pr = planParams(p), lte = '';
  if (lt === 'keep') { lte = pr.lte; lk = pr.lk; } else if (+lt > 0) lte = addDays(st, +lt); else lk = 0;
  return { exam: exam, start: st, fin: Math.max(0, Math.min(26, isFinite(fin) ? fin : 6)), off: isFinite(off) ? off : -1, order: ord, lk: lte ? lk : 0, lte: lte };
}
function addMinSheet() {
  sheet('<h3>' + tt('Ajouter du temps d’étude', 'إضافة وقت دراسة') + '</h3><p style="margin-bottom:4px">' + tt('Saisissez les minutes étudiées (à la main, sans chronomètre).', 'اكتبي عدد الدقائق التي درستِها (يدويًا، بلا مؤقّت).') + '</p>' +
    '<input id="minIn" type="text" inputmode="numeric" placeholder="45" aria-label="min" style="width:100%;height:50px;border-radius:14px;border:1.5px solid var(--bd);font:inherit;font-size:20px;padding:0 14px;margin:6px 0"><div class="chips" style="display:flex;gap:8px;flex-wrap:wrap;margin:4px 0 10px">' + [15, 30, 45, 60, 90].map(function (m) { return '<button class="btn sm" data-act="chip" data-m="' + m + '">' + m + ' min</button>'; }).join('') + '</div>' +
    '<label>' + tt('Jour', 'اليوم') + '</label><input type="date" id="minD" value="' + today() + '" max="' + today() + '">' +
    '<div id="minList">' + minListHtml(today()) + '</div>' +
    '<div class="row"><button class="ghost" data-act="close">' + tt('Annuler', 'إلغاء') + '</button><button class="big" data-act="savemin">' + tt('Enregistrer', 'حفظ') + '</button></div>');
}
function heavySheet() {
  sheet('<h3>' + tt('Jour chargé', 'يوم مزدحم') + '</h3><p>' + tt('Reporter les leçons non faites d’aujourd’hui à demain, en gardant leur ordre ? Les tâches suivantes sont décalées d’un jour avec elles.', 'تأجيل دروس اليوم غير المنجزة إلى الغد مع حفظ ترتيبها؟ وتُزاح المهام اللاحقة يومًا واحدًا معها.') + '</p><p class="sub">' + tt('Pour un grand retard, utilisez plutôt « Replanifier » dans l’onglet Plan.', 'للتأخر الكبير استعملي «إعادة الجدولة» في تبويب الخطة.') + '</p><div class="row"><button class="ghost" data-act="close">' + tt('Annuler', 'إلغاء') + '</button><button class="big" data-act="doheavy">' + tt('Reporter à demain', 'تأجيل إلى الغد') + '</button></div>');
}
/* Jour chargé : décale d'un jour (en gardant l'ordre) les tâches auto non faites d'aujourd'hui et toutes les suivantes ; sans toucher aux jours déjà passés */
function doHeavy() {
  var td = today(), tm = addDays(td, 1), n = 0;
  D.tasks.forEach(function (x) { if (x.st && !x.x && x.d >= td && findLesson(cur(), x.les)) { x.d = addDays(x.d, 1); x.w = mondayOf(x.d); n++; } });
  var p = cur(); if (p && p.plan && p.plan.exam) { /* garde la fin des leçons avant la révision finale : si dépassement, avertir */ var lim = addDays(p.plan.exam, -7 * (p.plan.fin || 0)); var over = D.tasks.some(function (x) { return x.st && !x.x && x.d >= lim; }); if (over) toast(tt('Attention : des leçons dépassent maintenant la révision finale.', 'تنبيه: صارت دروس تتجاوز المراجعة النهائية.')); }
  save(); closeSheet(); render(); if (!n) toast(tt('Rien à reporter.', 'لا شيء للتأجيل.'));
}

/* ================= Pomodoro (minuteur lié à une leçon ou à un QCM) ================= */
var SET = { focus: 25, brk: 5, lbrk: 15, snd: 1, vib: 1, wake: 1, bg: 1, ntf: 1, ovr: 1 }, SK = 'sf2_set';
function setLoad() { try { var r = JSON.parse(localStorage.getItem(SK) || 'null'); if (r && typeof r === 'object') { ['focus', 'brk', 'lbrk'].forEach(function (k) { var d = PDUR[k], v = +r[k]; if (d && v >= d.lim[0] && v <= d.lim[1]) SET[k] = Math.round(v); }); ['snd', 'vib', 'wake', 'bg', 'ntf', 'ovr'].forEach(function (k) { if (r[k] === 0 || r[k] === 1) SET[k] = r[k]; }); } } catch (e) { } PM.focus = SET.focus; PM.brk = SET.brk; PM.lbrk = SET.lbrk; }
function setStore() { try { localStorage.setItem(SK, JSON.stringify(SET)); } catch (e) { } }
var PM = { id: '', kind: 'lesson', focus: 25, brk: 5, lbrk: 15 }, PK = 'sf2_pomo', PR = null, PTM = 0, WL = null, AC = null, PCIRC = 2 * Math.PI * 92;
function pmLoad() { try { var r = JSON.parse(localStorage.getItem(PK) || 'null'); PR = r && typeof r === 'object' && r.id ? r : null; } catch (e) { PR = null; } }
function pmStore() { try { if (PR) localStorage.setItem(PK, JSON.stringify(PR)); else localStorage.removeItem(PK); } catch (e) { } }
function pmBeep() {
  try { if (SET.snd) { if (!AC) AC = new (window.AudioContext || window.webkitAudioContext)(); if (AC.state === 'suspended') AC.resume(); var t = AC.currentTime;
    [0, 0.28, 0.56].forEach(function (o, i) { var os = AC.createOscillator(), g = AC.createGain(); os.frequency.value = i === 2 ? 880 : 660; g.gain.setValueAtTime(0.0001, t + o); g.gain.exponentialRampToValueAtTime(0.25, t + o + 0.03); g.gain.exponentialRampToValueAtTime(0.0001, t + o + 0.24); os.connect(g); g.connect(AC.destination); os.start(t + o); os.stop(t + o + 0.26); });
  } } catch (e) { }
  try { if (SET.vib && navigator.vibrate) navigator.vibrate([250, 120, 250]); } catch (e) { }
}
/* ---- Minuterie en arrière-plan : audio silencieux + contrôle média + notification de fin ---- */
var PAU = null;
function pmSilence() {
  if (PAU) return PAU;
  var sr = 8000, n = sr * 10, b = new ArrayBuffer(44 + n * 2), v = new DataView(b), i, w = function (o, t) { for (var k = 0; k < t.length; k++) v.setUint8(o + k, t.charCodeAt(k)); };
  w(0, 'RIFF'); v.setUint32(4, 36 + n * 2, true); w(8, 'WAVE'); w(12, 'fmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true); v.setUint32(24, sr, true); v.setUint32(28, sr * 2, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true); w(36, 'data'); v.setUint32(40, n * 2, true);
  for (i = 0; i < n; i++) v.setInt16(44 + i * 2, (i % 3) - 1, true);   // bruit de ±1 sur 32768 : inaudible
  PAU = new Audio(URL.createObjectURL(new Blob([b], { type: 'audio/wav' }))); PAU.loop = true; PAU.volume = 1; return PAU;
}
function pmKeep(on) {
  try {
    var ms = navigator.mediaSession;
    if (!on || !SET.bg || !PR) { if (PAU) PAU.pause(); if (ms) { ms.playbackState = 'none'; ms.metadata = null; } return; }
    var a = pmSilence(), pr = a.play(); if (pr && pr.catch) pr.catch(function () { });
    if (ms && window.MediaMetadata) {
      var f = findLesson(cur(), PR.id), br = PR.phase === 'break' || PR.phase === 'break-done';
      ms.metadata = new MediaMetadata({ title: 'Pomodoro · ' + (br ? tt('Pause', 'استراحة') : 'Focus'), artist: f ? f.l.t : 'StudyFlow AI', album: 'StudyFlow AI', artwork: [{ src: ASSET + 'icon-192.png', sizes: '192x192', type: 'image/png' }] });
      ms.playbackState = 'playing';
      try { ms.setActionHandler('pause', function () { if (PR && PR.left == null && (PR.phase === 'focus' || PR.phase === 'break')) pmAction('pmpause'); }); ms.setActionHandler('play', function () { if (PR && PR.left != null) pmAction('pmpause'); }); } catch (e) { }
    }
  } catch (e) { }
}
function pmAskNotif() { try { if (SET.ntf && 'Notification' in window && Notification.permission === 'default') { var r = Notification.requestPermission(); if (r && r.catch) r.catch(function () { }); } } catch (e) { } }
function pmNotify(ov) {
  try {
    if (!SET.ntf || !('Notification' in window) || Notification.permission !== 'granted' || !document.hidden || !PR) return;
    var dn = PR.phase === 'focus-done', t = ov ? tt('Durée atteinte ⏰', 'انتهت المدة ⏰') : dn ? tt('Session terminée 🎉', 'انتهت الجلسة 🎉') : tt('Pause terminée', 'انتهت الاستراحة'), b = ov ? tt('Le chrono continue. Arrêtez-le quand vous avez fini.', 'العدّ مستمر. أوقفيه عندما تنتهين.') : dn ? tt('Prenez une pause ou continuez.', 'خذي استراحة أو تابعي.') : tt('Prête pour une nouvelle session ?', 'جاهزة لجلسة جديدة؟');
    var o = { body: b, tag: 'sf-pomo', renotify: true, vibrate: [250, 120, 250], icon: ASSET + 'icon-192.png', badge: ASSET + 'icon-192.png' };
    if (navigator.serviceWorker && navigator.serviceWorker.getRegistration) navigator.serviceWorker.getRegistration().then(function (r) { if (r && r.showNotification) r.showNotification(t, o); else new Notification(t, o); }).catch(function () { try { new Notification(t, o); } catch (x) { } });
    else new Notification(t, o);
  } catch (e) { }
}
function pmWake() { try { if (SET.wake && navigator.wakeLock && PR) navigator.wakeLock.request('screen').then(function (w) { WL = w; }).catch(function () { }); } catch (e) { } }
function pmSuggest(p) {
  var seen = {}, out = [], td = today(), add = function (l) { if (l && !seen[l.id] && l.s !== 'skip') { seen[l.id] = 1; out.push(l); } };
  allLessons(p).forEach(function (l) { if (l.sp && l.s !== 'done') add(l); });
  D.tasks.forEach(function (x) { if (x.st && x.les && x.d === td) { var f = findLesson(p, x.les); if (f && f.l.s !== 'done') add(f.l); } });
  lateQcm(p).slice(0, 4).forEach(add);
  return out.slice(0, 8);
}
function pmList(arr) { return arr.map(function (l) { return '<button class="btn sm" style="display:block;width:100%;text-align:start;margin:4px 0;height:auto;min-height:38px;padding:6px 12px" dir="auto" data-act="pmpick" data-id="' + esc(l.id) + '">' + esc(l.t) + (l.sp && l.s !== 'done' ? ' ⏳' : '') + '</button>'; }).join(''); }
var PMODE = 'setup';
function pmToday() { var n = 0, m = 0, td = today(); D.acts.forEach(function (a) { if (a.d === td && /#pomo/.test(a.n || '')) { n++; m += +a.m || 0; } }); return { n: n, m: m }; }
function pmKindTiles() {
  var t = function (v, ic, lab) { return '<button class="pm-kt' + (PM.kind === v ? ' on' : '') + '" data-act="pmkind" data-v="' + v + '"><span>' + ic + '</span><small>' + lab + '</small>' + (PM.kind === v ? '<i>✓</i>' : '') + '</button>'; };
  return '<div class="pm-lab">' + tt('Type d’activité', 'نوع النشاط') + '</div><div class="pm-kts">' + t('lesson', '📖', tt('Nouvelle leçon', 'درس جديد')) + t('rev', '🔁', tt('Révision', 'مراجعة')) + t('qcm', '✅', 'QCM') + '</div>';
}
function pmLessonPick(p, f) {
  if (f) return '<div class="pm-lab">' + tt('Leçon', 'الدرس') + '</div><div class="pm-sel"><span class="e">📖</span><b dir="auto">' + esc(f.l.t) + '</b><button data-act="pmchange">' + tt('Changer', 'تغيير') + '</button></div>';
  return '<div class="pm-lab">' + tt('Quelle leçon ?', 'أي درس؟') + '</div><input type="search" id="pmS" dir="auto" autocomplete="off" placeholder="' + tt('Chercher une leçon…', 'ابحثي عن درس…') + '" class="pm-in"><div id="pmR">' + pmList(pmSuggest(p)) + '</div>';
}
var PDUR = { focus: { st: 5, lim: [5, 99] }, brk: { st: 1, lim: [0, 30] }, lbrk: { st: 5, lim: [5, 60] } };
function pmDur(k, ic, lab) { return '<div class="pm-dur ' + k + '"><span class="e">' + ic + '</span><small>' + lab + '</small><b id="pmv-' + k + '">' + PM[k] + ' min</b><div><button data-act="pmstep" data-k="' + k + '" data-d="-1" aria-label="-">−</button><button data-act="pmstep" data-k="' + k + '" data-d="1" aria-label="+">+</button></div></div>'; }
function pmUpdateSetup() { ['focus', 'brk', 'lbrk'].forEach(function (k) { var e = $('pmv-' + k); if (e) e.textContent = PM[k] + ' min'; }); var t = $('pmPrevT'); if (t) t.textContent = pad(PM.focus) + ':00'; }
function pmRender() { if (PMODE === 'manual') { pmManRead(); pmManualSheet(); } else pmSetup(); }
function pmSetup() {
  var p = cur(); if (!p) return toast(tt('Chargez d’abord un programme.', 'حمّلي برنامجًا أولًا.')); PMODE = 'setup';
  var f = PM.id ? findLesson(p, PM.id) : null; if (!f) PM.id = ''; 
  var ts = pmToday();
  var h = '<div class="pm-sht"><span class="tm">' + icHtml('tomato', '🍅') + '</span>Pomodoro</div>';
  h += '<div class="pm-prev"><svg viewBox="0 0 200 200"><circle class="bg" cx="100" cy="100" r="92"/><circle class="fg" cx="100" cy="100" r="92"/></svg><div class="in"><b id="pmPrevT">' + pad(PM.focus) + ':00</b><small>' + tt('Prêt à étudier ?', 'مستعدة للدراسة؟') + ' ♡</small></div></div>';
  h += '<div class="pm-st"><div><b>' + ts.n + ' / 4</b><small>' + tt('Sessions aujourd’hui', 'جلسات اليوم') + '</small></div><div><b>' + (ts.m ? fmtTotal(ts.m) : '0 min') + '</b><small>' + tt('Temps pomodoro', 'وقت البومودورو') + '</small></div></div>';
  h += pmKindTiles() + pmLessonPick(p, f);
  h += '<div class="pm-lab">' + tt('Durées', 'المدد') + '</div><div class="pm-durs">' + pmDur('focus', icHtml('tomato', '🍅'), tt('Focus', 'تركيز')) + pmDur('brk', icHtml('tea', '☕'), tt('Pause courte', 'استراحة قصيرة')) + pmDur('lbrk', icHtml('moon', '🌙'), tt('Pause longue', 'استراحة طويلة')) + '</div>';
  h += '<button class="pm-go" data-act="pmstart">▶ ' + tt('Démarrer la session', 'ابدئي الجلسة') + '</button><button class="pm-alt" data-act="pmmanual">✏️ ' + tt('Enregistrer un temps d’étude', 'تسجيل وقت دراسة') + '</button>';
  sheet('<div class="pm-sh">' + h + '</div>');
}
function pmManRead() { var g = function (id) { return ($(id) || {}).value; }; if ($('mnH') || $('mnM')) PM.man = { h: g('mnH') || '', m: g('mnM') || '', d: g('mnD') || '', n: g('mnN') || '' }; }
function pmManualSheet() {
  var p = cur(); if (!p) return; PMODE = 'manual'; var f = PM.id ? findLesson(p, PM.id) : null; if (!f) PM.id = ''; var mv = PM.man || { h: '', m: '', d: today(), n: '' };
  var h = '<div class="pm-sht">✏️ ' + tt('Enregistrer un temps d’étude', 'تسجيل وقت دراسة') + '</div>' + pmKindTiles() + pmLessonPick(p, f);
  h += '<div class="pm-lab">' + tt('Durée', 'المدة') + '</div><div class="pm-hm"><input id="mnH" class="pm-in" type="text" inputmode="numeric" placeholder="0" value="' + esc(mv.h) + '"><span>h</span><input id="mnM" class="pm-in" type="text" inputmode="numeric" placeholder="45" value="' + esc(mv.m) + '"><span>min</span></div>';
  h += '<div class="pm-lab">Date</div><input id="mnD" class="pm-in" type="date" value="' + esc(isDate(mv.d) ? mv.d : today()) + '" max="' + today() + '">';
  h += '<div class="pm-lab">' + tt('Note (optionnelle)', 'ملاحظة (اختياري)') + '</div><input id="mnN" class="pm-in" type="text" maxlength="200" value="' + esc(mv.n) + '" placeholder="' + tt('Ajouter une note…', 'أضيفي ملاحظة…') + '">';
  h += '<button class="pm-go" data-act="pmmansave">✓ ' + tt('Enregistrer', 'حفظ') + '</button><button class="pm-alt" data-act="pomo" data-id="' + esc(PM.id) + '">← Pomodoro</button>';
  sheet('<div class="pm-sh">' + h + '</div>');
}
function pmManSave() {
  pmManRead(); var p = cur(), f = PM.id && p ? findLesson(p, PM.id) : null; if (!f) return toast(tt('Choisissez d’abord une leçon.', 'اختاري الدرس أولًا.'));
  var mv = PM.man || {}, hh = parseInt(mv.h, 10) || 0, mm = parseInt(mv.m, 10) || 0, tot = hh * 60 + mm, d = isDate(mv.d) ? mv.d : today();
  if (!(tot > 0 && tot <= 1440)) return toast(tt('Saisissez une durée valide.', 'اكتبي مدة صحيحة.'));
  if (d > today()) return toast(tt('Date invalide.', 'تاريخ غير صالح.'));
  var note = String(mv.n || '').trim();
  pushTimeAct(PM.kind === 'qcm' ? 'qcm' : 'lesson', PM.id, d, tot, '#man' + (PM.kind === 'rev' ? ' #rev' : '') + (note ? ' ' + note : ''));
  if (PM.kind === 'lesson' && f.l.s !== 'done') f.l.sp = 1;
  PM.man = null; save(); closeSheet(); render(); toast(tt('Temps enregistré ✓', 'تم تسجيل الوقت ✓'));
}
function pmSearch() {
  var p = cur(), q = (($('pmS') || {}).value || '').trim().toLowerCase(), box = $('pmR'); if (!box || !p) return;
  if (!q) { box.innerHTML = pmList(pmSuggest(p)); return; }
  var out = allLessons(p).filter(function (l) { return String(l.t).toLowerCase().indexOf(q) >= 0; }).slice(0, 8);
  box.innerHTML = out.length ? pmList(out) : '<p class="sub">' + tt('Aucune leçon trouvée.', 'لم يُعثر على درس.') + '</p>';
}
function pmStart() {
  var p = cur(), f = PM.id && p ? findLesson(p, PM.id) : null;
  if (!f) return toast(tt('Choisissez d’abord une leçon.', 'اختاري الدرس أولًا.'));
  var fo = PM.focus > 0 ? PM.focus : 25;
  PR = { id: PM.id, kind: PM.kind, focus: fo, brk: PM.brk, lbrk: PM.lbrk, n: 0, phase: 'focus', total: fo * 60000, endAt: Date.now() + fo * 60000, left: null, ovr: SET.ovr ? 1 : 0 };
  pmStore(); closeSheet(); pmAskNotif();
  try { if (!AC) AC = new (window.AudioContext || window.webkitAudioContext)(); if (AC.state === 'suspended') AC.resume(); } catch (e) { }
  try { var de = document.documentElement; if (de.requestFullscreen && !document.fullscreenElement) de.requestFullscreen().catch(function () { }); } catch (e) { }
  pmShow();
}
function pmRecord(m) {
  if (!PR || !(m > 0)) return; var f = findLesson(cur(), PR.id); if (!f) return;
  pushTimeAct(PR.kind === 'qcm' ? 'qcm' : 'lesson', PR.id, today(), m, '#pomo' + (PR.kind === 'rev' ? ' #rev' : ''));
  if (PR.kind === 'lesson' && f.l.s !== 'done') f.l.sp = 1;
  save(); render();
}
function pmShow() {
  var old = $('pomo'); if (old) old.remove(); if (!PR) return; var p = cur(), f = findLesson(p, PR.id); if (!f) { PR = null; pmStore(); return; }
  var el = document.createElement('div'); el.id = 'pomo'; el.className = 'pmo ' + (PR.phase === 'break' || PR.phase === 'break-done' ? 'b' : 'f');
  el.innerHTML = '<img class="pm-lf a" src="' + ASSET + 'feuille-1.webp" alt=""><img class="pm-lf b" src="' + ASSET + 'feuille-2.webp" alt=""><div class="pm-top"><span class="pm-ph" id="pmPh"></span><b dir="auto" class="pm-ti">' + esc(f.l.t) + '</b><span class="pm-kd">' + (PR.kind === 'qcm' ? '✅ QCM' : PR.kind === 'rev' ? '🔁 ' + tt('Révision', 'مراجعة') : '📖 ' + tt('Étude', 'دراسة')) + '</span></div>' +
    '<div class="pm-art" id="pmArt"></div><div class="pm-mid"><svg class="pm-ring" viewBox="0 0 200 200"><circle class="bg" cx="100" cy="100" r="92"/><circle class="fg" id="pmArc" cx="100" cy="100" r="92" stroke-dasharray="' + PCIRC.toFixed(2) + '" stroke-dashoffset="0"/></svg><div class="pm-dig" dir="ltr"><span class="pl">+</span><span class="d m"></span><span class="d m"></span><span class="c">:</span><span class="d"></span><span class="d"></span></div></div>' +
    '<div class="pm-ctl"><button class="pm-s" data-act="pmstop" aria-label="stop">✕</button><button class="pm-p" id="pmPause" data-act="pmpause" aria-label="pause"></button><button class="pm-s" data-act="pmfs" aria-label="fullscreen">⛶</button></div><div class="pm-card" id="pmCard" hidden></div>';
  document.body.appendChild(el); pmWake(); pmKeep(true); clearInterval(PTM); PTM = setInterval(pmTick, 250); pmTick(true);
  if (PR.phase === 'focus-done' || PR.phase === 'break-done' || PR.phase === 'stop-confirm') pmCard();
}
function pmDigits(sec) {
  var m = Math.floor(sec / 60), s = sec % 60, str = (m < 10 ? '0' : '') + m + (m >= 100 ? '' : '') + ':' + pad(s); if (m >= 100) str = String(m) + ':' + pad(s);
  var ds = document.querySelectorAll('#pomo .pm-dig .d'), chars = (str.replace(':', '')).slice(-4).padStart(4, '0'); if (ds.length !== 4) return;
  for (var i = 0; i < 4; i++) { if (ds[i].getAttribute('data-v') !== chars[i]) { var first = ds[i].getAttribute('data-v') === null; ds[i].setAttribute('data-v', chars[i]); ds[i].textContent = chars[i]; if (!first) { var cl = i < 2 ? 'rollm' : 'roll'; ds[i].classList.remove('roll', 'rollm'); void ds[i].offsetWidth; ds[i].classList.add(cl); } } }
}
function pmTick(force) {
  if (!PR || !$('pomo')) { clearInterval(PTM); return; }
  var running = PR.phase === 'focus' || PR.phase === 'break', left = PR.left != null ? PR.left : (running ? PR.endAt - Date.now() : 0), ov = PR.phase === 'focus' && PR.ovr && left <= 0;
  if (!ov && left < 0) left = 0;
  if (running && PR.left == null && left <= 0 && !ov) return pmPhaseEnd();
  if (ov && !PR.ov) { PR.ov = 1; pmStore(); pmBeep(); pmNotify(1); }   /* durée atteinte : on prévient une fois, le chrono continue */
  if (!running && PR.phase !== 'stop-confirm') left = 0;
  var pe = $('pomo'); if (pe) pe.classList.toggle('ov', !!ov);
  pmDigits(ov ? Math.floor(-left / 1000) : Math.ceil(left / 1000));
  var art = $('pmArt'), ak = PR.phase === 'break' || PR.phase === 'break-done' ? 'b' : 'f'; if (art && art.getAttribute('data-k') !== ak) { art.setAttribute('data-k', ak); art.innerHTML = ak === 'b' ? icHtml('tea', '☕') : '<img src="' + ASSET + 'banniere-livres.webp" alt="">'; }
  var arc = $('pmArc'); if (arc) arc.setAttribute('stroke-dashoffset', ov ? '0' : (PCIRC * (1 - (PR.total ? left / PR.total : 0))).toFixed(2));
  var ph = $('pmPh'); if (ph) ph.textContent = PR.phase === 'break' ? tt('Pause', 'استراحة') : PR.phase === 'break-done' ? tt('Pause terminée', 'انتهت الاستراحة') : PR.phase === 'focus-done' ? tt('Bravo !', 'أحسنتِ!') : PR.left != null ? tt('En pause', 'متوقّف مؤقتًا') : ov ? tt('Temps supplémentaire', 'وقت إضافي') : tt('Concentration', 'تركيز');
  var pb = $('pmPause'); if (pb) { pb.textContent = PR.left != null ? '▶' : '❚❚'; pb.style.visibility = running ? 'visible' : 'hidden'; }
}
function pmPhaseEnd() {
  if (PR.phase === 'focus') { pmRecord(PR.focus); PR.n = (PR.n || 0) + 1; PR.phase = 'focus-done'; delete PR.fm; } else PR.phase = 'break-done';
  PR.left = null; pmStore(); pmBeep(); pmNotify(); pmKeep(true); var e = $('pomo'); if (e) e.className = 'pmo ' + (PR.phase === 'break-done' ? 'b' : 'f'); pmTick(); pmCard();
}
function pmBrkLen() { return (PR.n || 0) % 4 === 0 ? (PR.lbrk || 15) : PR.brk; }
function pmCard() {
  var c = $('pmCard'); if (!c || !PR) return; var f = findLesson(cur(), PR.id), btn = function (act, lab, cls) { return '<button class="' + (cls || 'pm-b') + '" data-act="' + act + '">' + lab + '</button>'; }, h = '';
  if (PR.phase === 'focus-done') {
    var bl = pmBrkLen();
    h = '<div class="pm-tr">' + icHtml('trophy', '🏆') + '</div><div class="pm-ct">' + tt('Session terminée !', 'انتهت الجلسة!') + '</div><div class="pm-cm">' + (PR.fm || PR.focus) + ' min ' + tt('d’étude', 'دراسة') + '</div><div class="pm-lbx" dir="auto"><span>' + (PR.kind === 'qcm' ? '✅' : PR.kind === 'rev' ? '🔁' : '📖') + '</span><div><b>' + esc(f ? f.l.t : '') + '</b><small>' + (PR.kind === 'qcm' ? 'QCM' : PR.kind === 'rev' ? tt('Révision', 'مراجعة') : tt('Nouvelle leçon', 'درس جديد')) + '</small></div></div>';
    if (bl > 0) h += btn('pmbreak', '☕ ' + tt('Prendre une pause', 'استراحة') + ' (' + bl + ' min)', 'pm-b main');
    h += btn('pmagain', '▶ ' + tt('Nouvelle session', 'جلسة جديدة') + ' (' + PR.focus + ' min)', bl > 0 ? 'pm-b' : 'pm-b main');
    if (PR.kind === 'qcm') h += btn('pmqcm', '✅ ' + tt('Saisir mes QCM', 'تسجيل أسئلتي'));
    else if (PR.kind === 'rev') { if (!reviewedToday(cur()).some(function (x) { return x.id === PR.id; })) h += btn('pmrevdone', '✓ ' + tt('Marquer la révision faite', 'احتساب المراجعة منجزة')); }
    else if (f && f.l.s !== 'done') h += btn('pmdone', '✓ ' + tt('Leçon terminée', 'أنهيت الدرس'));
    h += btn('pmend', tt('Terminer', 'إنهاء'), 'pm-b ghost');
  } else if (PR.phase === 'break-done') {
    h = '<div class="pm-ct">☕ ' + tt('Pause terminée', 'انتهت الاستراحة') + '</div>' + btn('pmagain', '▶ ' + tt('Reprendre ', 'استئناف ') + PR.focus + ' min', 'pm-b main') + btn('pmend', tt('Terminer', 'إنهاء'), 'pm-b ghost');
  } else if (PR.phase === 'stop-confirm') {
    var es = PR.pes != null ? PR.pes : PR.pend * 60, mx = Math.max(1, Math.ceil(PR.total / 60000));
    h = '<div class="pm-ct">' + tt('Arrêter la séance ?', 'إيقاف الجلسة؟') + '</div><div class="pm-cs">' + tt('Temps écoulé : ', 'الوقت المنقضي: ') + '<b dir="ltr">' + Math.floor(es / 60) + ' min ' + pad(es % 60) + ' s</b></div>' +
      '<div class="pm-ed"><span>' + tt('Minutes à enregistrer', 'الدقائق التي ستُسجَّل') + '</span><button type="button" class="pm-pm" data-act="pmmin" data-d="-1" aria-label="-">−</button><input id="pmMin" type="number" inputmode="numeric" min="1" max="' + mx + '" value="' + PR.pend + '"><button type="button" class="pm-pm" data-act="pmmin" data-d="1" aria-label="+">+</button></div>' +
      btn('pmsavepart', '💾 ' + tt('Enregistrer et quitter', 'تسجيل الوقت والخروج'), 'pm-b main') + btn('pmdiscard', tt('Quitter sans enregistrer', 'خروج دون تسجيل'), 'pm-b') + btn('pmresume', '▶ ' + tt('Continuer la séance', 'متابعة الجلسة'), 'pm-b ghost');
  }
  c.innerHTML = h; c.hidden = !h;
}
function pmClose() {
  pmKeep(false); clearInterval(PTM); var e = $('pomo'); if (e) e.remove(); PR = null; pmStore();
  try { if (document.fullscreenElement && document.exitFullscreen) document.exitFullscreen().catch(function () { }); } catch (x) { }
  try { if (WL) { WL.release(); WL = null; } } catch (x) { } render();
}
function pmPhaseStart(phase, min) { pmKeep(true); PR.phase = phase; PR.total = min * 60000; PR.endAt = Date.now() + PR.total; PR.left = null; PR.pend = 0; delete PR.ov; delete PR.fm; if (phase === 'focus') PR.ovr = SET.ovr ? 1 : 0; pmStore(); var e = $('pomo'); if (e) e.className = 'pmo ' + (phase === 'break' ? 'b' : 'f'); var c = $('pmCard'); if (c) { c.hidden = true; c.innerHTML = ''; } pmTick(); }
function pmAction(a, el) {
  if (!PR) return;
  if (a === 'pmpause') { if (PR.left != null) { PR.endAt = Date.now() + PR.left; PR.left = null; } else PR.left = PR.phase === 'focus' && PR.ovr ? PR.endAt - Date.now() : Math.max(0, PR.endAt - Date.now()); pmStore(); pmTick(); }
  else if (a === 'pmstop' && PR.phase === 'focus' && PR.ovr && (PR.left != null ? PR.left : PR.endAt - Date.now()) <= 0) {
    /* arrêt pendant le temps supplémentaire : la séance compte durée + dépassement */
    var rl = PR.left != null ? PR.left : PR.endAt - Date.now(), fm = Math.max(1, Math.round((PR.total - rl) / 60000));
    pmRecord(fm); PR.fm = fm; PR.n = (PR.n || 0) + 1; PR.phase = 'focus-done'; PR.left = null; delete PR.ov; pmStore(); var pe2 = $('pomo'); if (pe2) pe2.className = 'pmo f'; pmTick(); pmCard();
  }
  else if (a === 'pmstop') { if (PR.phase === 'focus') { var cl = PR.left != null ? PR.left : Math.max(0, PR.endAt - Date.now()); PR.left = cl; PR.pes = Math.max(0, Math.floor((PR.total - cl) / 1000)); PR.pend = Math.round(PR.pes / 60); PR.phase = 'stop-confirm'; pmStore(); pmTick(); pmCard(); } else pmClose(); }
  else if (a === 'pmresume') { PR.phase = 'focus'; PR.endAt = Date.now() + PR.left; PR.left = null; pmStore(); $('pmCard').hidden = true; pmTick(); }
  else if (a === 'pmmin') { var mi = $('pmMin'); if (mi) { var mxv = +mi.max || 999; mi.value = Math.min(mxv, Math.max(1, (parseInt(mi.value, 10) || 0) + (+el.dataset.d))); } }
  else if (a === 'pmsavepart') { var mi2 = $('pmMin'), mv = mi2 ? parseInt(mi2.value, 10) : PR.pend, mxm = Math.max(1, Math.ceil(PR.total / 60000)); if (!(mv >= 1)) { toast(tt('Indiquez au moins 1 minute, ou quittez sans enregistrer.', 'أدخلي دقيقة واحدة على الأقل، أو اخرجي دون تسجيل.')); return; } mv = Math.min(mxm, mv); pmRecord(mv); pmClose(); toast(tt('Enregistré : ', 'تم تسجيل ') + mv + ' min'); }
  else if (a === 'pmdiscard' || a === 'pmend') pmClose();
  else if (a === 'pmbreak') pmPhaseStart('break', pmBrkLen());
  else if (a === 'pmrevdone') { var rid = PR.id; pmClose(); if (!reviewedToday(cur()).some(function (x) { return x.id === rid; })) toggleRev(rid); }
  else if (a === 'pmagain') pmPhaseStart('focus', PR.focus);
  else if (a === 'pmdone') { var id = PR.id; pmClose(); var f = findLesson(cur(), id); if (f && f.l.s !== 'done') { f.l.s = 'done'; f.l.d = today(); delete f.l.sp; D.tasks.forEach(function (x) { if (x.st && x.les === id) x.x = true; }); save(); render(); afterFinish(id); } }
  else if (a === 'pmqcm') { var id2 = PR.id; pmClose(); qcmSheet(id2); }
  else if (a === 'pmfs') { try { if (document.fullscreenElement) document.exitFullscreen(); else document.documentElement.requestFullscreen().catch(function () { toast(tt('Plein écran non disponible ici.', 'ملء الشاشة غير متاح هنا.')); }); } catch (e) { toast(tt('Plein écran non disponible ici.', 'ملء الشاشة غير متاح هنا.')); } }
}
function pmResume() { pmLoad(); if (PR) { var f = findLesson(cur(), PR.id); if (!f) { PR = null; pmStore(); } else pmShow(); } }
document.addEventListener('visibilitychange', function () { if (!document.hidden && PR) { pmWake(); pmTick(); } });

/* ================= événements ================= */
document.addEventListener('input', function (e) { if (e.target && e.target.id === 'planQ') planSearch(); if (e.target && e.target.id === 'cpQ') { CP.q = e.target.value; cpRefresh(); } if (e.target && e.target.id === 'qhQ') qhSearch(); });
document.addEventListener('input', function (e) { if (e.target && e.target.id === 'pmS') pmSearch(); });
document.addEventListener('input', function (e) { if (e.target && e.target.id === 'dsS') dsSearch(); });
document.addEventListener('input', function (e) { if (e.target && e.target.id === 'alS') { ANCH = ''; var c = $('alC'); if (c) c.textContent = ''; alSearch(); } });
document.addEventListener('change', function (e) { if (e.target && e.target.id === 'minD') { var ml = $('minList'), dv = e.target.value; if (ml) ml.innerHTML = isDate(dv) ? minListHtml(dv) : ''; } });
document.addEventListener('click', function (e) {
  var el = e.target.closest('[data-act]'), menu = $('menu');
  if (!el) { if (!e.target.closest('#menu')) menu.hidden = true; return; }
  var a = el.getAttribute('data-act'), id = el.getAttribute('data-id'), p = cur();
  if (a === 'celclose') { var cx = $('cel'); if (cx) cx.remove(); return; }
  if (PR && SET.bg && PAU && PAU.paused) pmKeep(true);
  if (NAVPUSH[a] && sheetOpen()) pushSheet();
  if (a === 'sback') { sheetBack(); return; }
  if (a === 'close') { if (el.classList.contains('ov') && e.target !== el) return; closeSheet(); return; }
  if (a !== 'menu') menu.hidden = true;
  if (a === 'lang') { D.lang = ar() ? 'fr' : 'ar'; save(); render(); }
  else if (a === 'menu') { menu.hidden = !menu.hidden; }
  else if (a === 'quote') { D.q = (D.q + 1) % QUOTES.length; save(); render(); }
  else if (a === 'study') studySheet(id);
  else if (a === 'studycont') studySave(id, false);
  else if (a === 'studyfin') studySave(id, true);
  else if (a === 'studyundo') { toggleStudy(id); closeSheet(); }
  else if (a === 'nqset') { var fnq = findLesson(p, id); if (fnq) { fnq.l.nq = 1; save(); closeSheet(); render(); toastUndo(tt('Leçon terminée sans QCM ✓', 'تم اعتبار الدرس منتهيًا دون QCM ✓'), tt('Annuler', 'تراجع'), function () { delete fnq.l.nq; save(); render(); }); } }
  else if (a === 'nqundo') { var fnu = findLesson(p, id); if (fnu) { delete fnu.l.nq; save(); render(); if (sheetOpen()) lesSheet(id); } }
  else if (a === 'mast') { var fmx = findLesson(p, id); if (fmx) { fmx.l.m = +el.getAttribute('data-v'); save(); render(); if (el.getAttribute('data-from') === 's') studySheet(id); else lesSheet(id); } }
  else if (a === 'pomo') { PM.id = id || ''; var pk0 = el.getAttribute('data-kind'); if (pk0) PM.kind = pk0; pmSetup(); }
  else if (a === 'pmkind') { PM.kind = el.getAttribute('data-v'); pmRender(); }
  else if (a === 'pmpick') { if (PMODE === 'manual') pmManRead(); PM.id = id; pmRender(); }
  else if (a === 'pmchange') { if (PMODE === 'manual') pmManRead(); PM.id = ''; pmRender(); }
  else if (a === 'pmstep') { var sk = el.getAttribute('data-k'), sd = PDUR[sk]; if (sd) { PM[sk] = Math.max(sd.lim[0], Math.min(sd.lim[1], PM[sk] + (+el.getAttribute('data-d')) * sd.st)); pmUpdateSetup(); } }
  else if (a === 'pmstart') pmStart();
  else if (a === 'pmmanual') { PM.man = null; pmManualSheet(); }
  else if (a === 'pmmansave') pmManSave();
  else if (a === 'plus') { menu.hidden = true; U.tab = 'set'; render(); window.scrollTo(0, 0); }
  else if (a === 'qa') { var qto = el.getAttribute('data-to'); if (qto === 'plan') { cpSheet(); } else if (qto === 'qcm') { qcmHub(); } else if (qto === 'act') { U.tab = 'act'; render(); window.scrollTo(0, 0); } else { U.tab = qto; render(); window.scrollTo(0, 0); } }
  else if (/^pm(pause|stop|resume|savepart|discard|end|break|again|done|qcm|fs|revdone|min)$/.test(a)) pmAction(a, el);
  else if (a === 'stdel') { D.acts = D.acts.filter(function (z) { return z.id !== id; }); save(); render(); if (SS.id) studySheet(SS.id); }
  else if (a === 'dayopen') { DS.pick = ''; daySheet(el.getAttribute('data-d')); }
  else if (a === 'dspick') { DS.pick = id; daySheet(DS.d); }
  else if (a === 'dsunstudy') { var fu = findLesson(p, id); if (fu) { fu.l.s = 'todo'; delete fu.l.d; if (studyMin(id) > 0) fu.l.sp = 1; D.tasks.forEach(function (t) { if (t.st && t.les === id) t.x = false; }); dayRefresh(); } }
  else if (a === 'dsmove') { var fm = findLesson(p, id), nd = ($('dl' + el.getAttribute('data-k')) || {}).value; if (fm && isDate(nd) && nd <= today()) { fm.l.d = nd; delete fm.l.rvAt; dayRefresh(); } else toast(tt('Date invalide.', 'تاريخ غير صالح.')); }
  else if (a === 'dsqsave') { var fq = findLesson(p, id), nq = dsNum('dq' + el.getAttribute('data-i'), 2000); if (fq && nq) { qcmMigrate(fq.l); var ee = fq.l.qh[+el.getAttribute('data-k')]; if (ee) { ee[1] = nq; qhFix(ee); fq.l.qn = qhSum(fq.l); dayRefresh(); } } else toast(tt('Saisissez un nombre valide.', 'اكتبي عددًا صحيحًا.')); }
  else if (a === 'dsqdel') { var fd = findLesson(p, id); if (fd) { qcmMigrate(fd.l); fd.l.qh.splice(+el.getAttribute('data-k'), 1); fd.l.qn = qhSum(fd.l); if (!(fd.l.qn > 0)) delete fd.l.qn; if (fd.l.q && !(fd.l.qn > 0) && fd.l.qd === DS.d) { delete fd.l.q; delete fd.l.qd; } dayRefresh(); } }
  else if (a === 'delmin2') { D.acts = D.acts.filter(function (z) { return z.id !== id; }); dayRefresh(); }
  else if (a === 'dsmsave') { var fm2 = D.acts.filter(function (z) { return z.id === id; })[0], nm2 = dsNum('dm' + el.getAttribute('data-i'), 900); if (fm2 && nm2) { fm2.m = nm2; dayRefresh(); } else toast(tt('Saisissez un nombre de minutes valide.', 'اكتبي عددًا صحيحًا من الدقائق.')); }
  else if (a === 'dsaddpart') { var fp = findLesson(p, DS.pick), mp = minRead('dsM'); if (fp && mp >= 0) { if (fp.l.s !== 'done') fp.l.sp = 1; pushTimeAct('lesson', DS.pick, DS.d, mp); DS.pick = ''; dayRefresh(); } else toast(tt('Saisissez un nombre de minutes valide.', 'اكتبي عددًا صحيحًا من الدقائق.')); }
  else if (a === 'dsaddmin') { var vm = dsNum('dsM', 900); if (vm) { D.acts.push({ id: uid(), pid: D.cur, ty: 'lesson', d: DS.d, m: vm, les: '', subj: '', lb: '', n: '' }); dayRefresh(); } else toast(tt('Saisissez un nombre de minutes valide.', 'اكتبي عددًا صحيحًا من الدقائق.')); }
  else if (a === 'dsaddstudy') { var fs = findLesson(p, DS.pick), ms = minRead('dsM'); if (fs && ms < 0) { toast(tt('Saisissez un nombre de minutes valide.', 'اكتبي عددًا صحيحًا من الدقائق.')); } else if (fs) { fs.l.s = 'done'; fs.l.d = DS.d; delete fs.l.sp; pushTimeAct('lesson', DS.pick, DS.d, ms); D.tasks.forEach(function (t) { if (t.st && t.les === DS.pick) t.x = true; }); DS.pick = ''; dayRefresh(); } }
  else if (a === 'dsaddrev') { var fr = findLesson(p, DS.pick); if (fr) { D.acts.push({ id: uid(), pid: D.cur, ty: 'revision', d: DS.d, m: 0, les: DS.pick, subj: '', lb: '', n: '' }); delete fr.l.rvAt; DS.pick = ''; dayRefresh(); } }
  else if (a === 'dsaddq') { var fa = findLesson(p, DS.pick), na = dsNum('dsN', 2000); var mqa = minRead('dsM'); if (fa && na && mqa >= 0) { dsAddQ(fa.l, DS.d, na); pushTimeAct('qcm', DS.pick, DS.d, mqa); DS.pick = ''; dayRefresh(); } else toast(tt('Saisissez un nombre valide.', 'اكتبي عددًا صحيحًا.')); }
  else if (a === 'les') lesSheet(id);
  else if (a === 'cpf') { CP.f = el.getAttribute('data-v'); cpRefresh(); }
  else if (a === 'cprand') cpRandom();
  else if (a === 'cpgo') cpAct(id);
  else if (a === 'cpback') cpSheet();
  else if (a === 'setlang') { var nl = el.getAttribute('data-v'); if (D.lang !== nl) { D.lang = nl; save(); render(); } }
  else if (a === 'settog') { var tk0 = el.getAttribute('data-k'); if (tk0 in SET) { SET[tk0] = SET[tk0] ? 0 : 1; setStore(); if (tk0 === 'ntf' && SET.ntf) pmAskNotif(); if (tk0 === 'bg') pmKeep(!!SET.bg && !!PR); renderSet(); } }
  else if (a === 'setpm') { var sk0 = el.getAttribute('data-k'), sd0 = PDUR[sk0]; if (sd0) { SET[sk0] = Math.max(sd0.lim[0], Math.min(sd0.lim[1], SET[sk0] + (+el.getAttribute('data-d')) * sd0.st)); PM[sk0] = SET[sk0]; setStore(); renderSet(); } }
  else if (a === 'cpqlist') { CP.f = 'qcm'; CP.q = ''; cpSheet(); }
  else if (a === 'qgedit') qgSheet();
  else if (a === 'qgback') qcmHub();
  else if (a === 'qgsave') { var qv = parseInt(($('qgIn') || {}).value, 10); if (p) { p.qg = isFinite(qv) && qv > 0 ? Math.min(2000, qv) : 0; save(); } qcmHub(); }
  else if (a === 'stmo') { var mm0 = ST.m || today().slice(0, 7), dd = new Date(+mm0.slice(0, 4), +mm0.slice(5, 7) - 1 + (+el.getAttribute('data-d')), 1); ST.m = dd.getFullYear() + '-' + (dd.getMonth() < 9 ? '0' : '') + (dd.getMonth() + 1); var sc = $('stCal'); if (sc) sc.innerHTML = stCal(); }
  else if (a === 'cpdel') cpDelAsk(id);
  else if (a === 'cpdelok') cpDelDo(id);
  else if (a === 'qtedit') { var qb = $('qtBox'), qr = $('qtRow'); if (qb) qb.hidden = false; if (qr) qr.hidden = true; }
  else if (a === 'qcm') qcmSheet(id);
  else if (a === 'qcmrv') qcmSheet(id, true);
  else if (a === 'qcmrvsave') saveQcmRv(id);
  else if (a === 'pstart') { var ps = $('pStart'); if (ps) ps.value = addDays(today(), +el.getAttribute('data-d')); }
  else if (a === 'crange') { U.cr = +el.getAttribute('data-n'); render(); }
  else if (a === 'cbar') { U.cs = el.getAttribute('data-d'); render(); }
  else if (a === 'addles') addLesSheet();
  else if (a === 'alpick') { ANCH = id; var q0 = findLesson(cur(), id); $('alR').innerHTML = ''; $('alS').value = q0 ? q0.l.t : ''; $('alC').textContent = tt('Après : ', 'بعد: ') + (q0 ? q0.l.t : ''); }
  else if (a === 'alsave') alSave();
  else if (a === 'resetask') resetSheet();
  else if (a === 'doreset') doReset();
  else if (a === 'qcmsave') saveQcm(id, 'fin');
  else if (a === 'qcmcont') saveQcm(id, 'cont');
  else if (a === 'qhdel') qcmDel(id, +el.getAttribute('data-k'));
  else if (a === 'qcmundo') { qcmReset(id); closeSheet(); }
  else if (a === 'revise') revSheet(id);
  else if (a === 'revsave') revSave(id);
  else if (a === 'simadd') simSheet('');
  else if (a === 'simedit') simSheet(id);
  else if (a === 'simsave') simSave(id);
  else if (a === 'simdel') simDel(id);
  else if (a === 'revundo') revUndo(id);
  else if (a === 'task') toggleTask(id);
  else if (a === 'tab') { if (sheetOpen()) closeSheet(); U.tab = el.getAttribute('data-tab'); render(); window.scrollTo(0, 0); }
  else if (a === 'qlate' || (a === 'late' && p && !lateLessons(p).length)) { U.tab = 'rev'; render(); setTimeout(function () { var sqq = $('revQcm'); if (sqq) sqq.scrollIntoView({ behavior: 'smooth', block: 'start' }); }, 60); }
  else if (a === 'late') lateSheet();
  else if (a === 'tasks') tasksSheet();
  else if (a === 'replan') { if (!p) return; if (!p.plan || !planParams(p).exam) planSheet(p); else planPreview(p, planParams(p)); }
  else if (a === 'heavy') { if (!p) return toast(tt('Importez d’abord un programme.', 'استوردي برنامجًا أولًا.')); heavySheet(); }
  else if (a === 'doheavy') doHeavy();
  else if (a === 'planparams') planSheet(p);
  else if (a === 'planprev') { var o = readPlanForm(p); if (o) planPreview(p, o); }
  else if (a === 'planapply') { if (PV) { applyPlan(PV.o, PV.g, p); closeSheet(); PV = null; } }
  else if (a === 'addmin') addMinSheet();
  else if (a === 'chip') { var i = $('minIn'); if (i) i.value = el.getAttribute('data-m'); }
  else if (a === 'savemin') { var v = parseInt(($('minIn') || {}).value, 10); if (v > 0 && v <= 900) { var dv = ($('minD') || {}).value, nid = uid(); D.acts.push({ id: nid, pid: D.cur, ty: 'lesson', d: (isDate(dv) && dv <= today() ? dv : today()), m: v, les: '', subj: '', lb: '', n: '' }); save(); closeSheet(); render(); toastUndo(tt(v + ' min enregistrées', v + ' د سُجّلت'), tt('Annuler', 'تراجع'), function () { D.acts = D.acts.filter(function (x) { return x.id !== nid; }); save(); render(); }); } else toast(tt('Saisissez un nombre de minutes valide.', 'اكتبي عددًا صحيحًا من الدقائق.')); }
  else if (a === 'delmin') { D.acts = D.acts.filter(function (x) { return x.id !== id; }); save(); render(); var ml = $('minList'); if (ml) ml.innerHTML = minListHtml((($('minD') || {}).value) || today()); }
  else if (a === 'delact') { D.acts = D.acts.filter(function (x) { return x.id !== id; }); save(); render(); }
  else if (a === 'backup') backupSheet();
  else if (a === 'savefile') saveFile();
  else if (a === 'shareexp') shareExp();
  else if (a === 'persistask') persistAsk(function (ok) { persistShow(); if (!ok) toast(tt('Le navigateur a refusé pour l’instant. Installer l’application aide souvent.', 'رفض المتصفح حاليًا. تثبيت التطبيق يساعد غالبًا.')); });
  else if (a === 'copyexp') { var t = $('expTxt'); if (t) { bkDone(); t.focus(); t.select(); try { navigator.clipboard.writeText(t.value).then(function () { toast(tt('Copié', 'تم النسخ')); }, function () { toast(tt('Sélectionné : copiez manuellement.', 'تم التحديد: انسخي يدويًا.')); }); } catch (x) { toast(tt('Sélectionné : copiez manuellement.', 'تم التحديد: انسخي يدويًا.')); } } }
  else if (a === 'doimport') { var raw = ($('impTxt') || {}).value || ''; var r = importData(raw.trim()); if (!r) toast(tt('Fichier non reconnu.', 'ملف غير معروف.')); else { U.tab = 'home'; closeSheet(); render(); toast(tt(r.lessons + ' leçons importées', r.lessons + ' درسًا مستوردًا')); } }
  else if (a === 'sample') { if (cur() && !confirmSample()) return; loadSample(); U.tab = 'home'; closeSheet(); render(); toast(tt('Exemple chargé', 'تم تحميل المثال')); }
  else if (a === 'pm') { U.pm = el.getAttribute('data-v'); render(); }
  else if (a === 'wk') { U.pw = addDays(U.pw || mondayOf(today()), 7 * parseInt(el.getAttribute('data-v'), 10)); render(); }
  else if (a === 'mn') { var f = new Date((U.pmo || today().slice(0, 7) + '-01') + 'T12:00:00'); f.setMonth(f.getMonth() + parseInt(el.getAttribute('data-v'), 10)); U.pmo = dstr(f).slice(0, 7) + '-01'; U.sel = ''; render(); }
  else if (a === 'md') { U.sel = el.getAttribute('data-d'); render(); }
  else if (a === 'wkflag') { var fw = findLesson(p, id); if (fw) { if (fw.l.rv) delete fw.l.rv; else fw.l.rv = 1; save(); render(); qcmHub(); } }
  else if (a === 'flag') { var ff = findLesson(p, id); if (ff) { if (ff.l.rv) delete ff.l.rv; else ff.l.rv = 1; save(); render(); } }
  else if (a === 'rvmove') rvMoveSheet(id);
  else if (a === 'rvchip') { var rd = $('rvD'); if (rd) rd.value = addDays(today(), +el.getAttribute('data-d')); }
  else if (a === 'rvsave') { var rv = ($('rvD') || {}).value, ff2 = findLesson(p, id); if (ff2 && isDate(rv) && rv >= today()) { ff2.l.rvAt = rv; save(); closeSheet(); render(); toast(tt('Révision déplacée au ' + fdate(rv), 'نُقلت المراجعة إلى ' + fdate(rv))); } else toast(tt('Choisissez une date valide.', 'اختاري تاريخًا صالحًا.')); }
  else if (a === 'rvclr') { var ff3 = findLesson(p, id); if (ff3) { delete ff3.l.rvAt; save(); closeSheet(); render(); toast(tt('Date d’origine rétablie', 'عاد الموعد الأصلي')); } }
  else if (a === 'spread') spreadSheet();
  else if (a === 'spreadok') { if (SP && p) { SP.forEach(function (x) { x.l.rvAt = x.day; }); var nsp = SP.length; SP = null; save(); closeSheet(); render(); toast(tt(nsp + ' révisions réparties', 'وُزّعت ' + nsp + ' مراجعة')); } }
  else if (a === 'wgedit') goalSheet();
  else if (a === 'hiedit') hiSheet();
  else if (a === 'aimedit') aimSheet();
  else if (a === 'qttog') { D.qtOff = D.qtOff ? 0 : 1; save(); render(); toast(D.qtOff ? tt('Pensée du jour masquée', 'تم إخفاء حكمة اليوم') : tt('Pensée du jour affichée', 'تم إظهار حكمة اليوم')); }
  else if (a === 'aimsave') { var cl1 = function (v, n) { return String(v || '').replace(/\s+/g, ' ').trim().slice(0, n); }; D.aim = cl1(($('aimIn') || {}).value, AIMMAX); D.aimR = cl1(($('aimRIn') || {}).value, AIMRMAX); D.aimOff = ($('aimOn') && !$('aimOn').checked) ? 1 : 0; save(); closeSheet(); render(); toast(tt('Objectif enregistré 🏆', 'تم حفظ هدفك 🏆')); }
  else if (a === 'pkall') { U.pkAll = !U.pkAll; render(); }
  else if (a === 'hichip') { var hin = $('hiIn'); if (hin) { hin.value = el.getAttribute('data-v') || ''; hin.focus(); } }
  else if (a === 'hisave') { var hv = (($('hiIn') || {}).value || '').replace(/\s+/g, ' ').trim().slice(0, HIMAX); D.hi = hv; D.hiOff = ($('hiOn') && !$('hiOn').checked) ? 1 : 0; save(); closeSheet(); render(); toast(tt('Message d’accueil enregistré', 'تم حفظ رسالة الترحيب')); }
  else if (a === 'wgchip') { var wi = $('wgIn'); if (wi) wi.value = el.getAttribute('data-m'); }
  else if (a === 'wgauto') { if (p) { delete p.wga; save(); closeSheet(); render(); toast(tt('L’objectif suit maintenant le plan', 'صار الهدف يتبع الخطة تلقائيًا')); } }
  else if (a === 'wgsave') { var wv = parseInt(($('wgIn') || {}).value, 10); if (p) { p.wg = isFinite(wv) && wv > 0 ? Math.min(200, wv) : 0; p.wga = 0; save(); closeSheet(); render(); } }
  else if (a === 'gotoles') { var gd = el.getAttribute('data-d'); if (gd) { U.pw = mondayOf(gd); U.pmo = gd.slice(0, 7) + '-01'; U.pm = 'w'; render(); window.scrollTo(0, 0); } }
  else if (a === 'offsheet') offSheet();
  else if (a === 'finalrev') finalSheet();
  else if (a === 'offadd') { var oa = ($('offA') || {}).value, ob = ($('offB') || {}).value || oa; if (!isDate(oa) || !isDate(ob) || ob < oa || ob < today()) return toast(tt('Dates invalides.', 'تواريخ غير صالحة.')); if (oa < today()) oa = today(); D.off.push({ a: oa, b: ob }); save(); afterOffChange(); }
  else if (a === 'offdel') { D.off.splice(+el.getAttribute('data-i'), 1); save(); afterOffChange(); }
  else if (a === 'bksnooze') { D.snooze = today(); save(); render(); }
  else if (a === 'progsheet') progSheet();
  else if (a === 'newprog') newProgSheet();
  else if (a === 'npsave') saveNewProg();
  else if (a === 'progpick') { D.cur = id; U.tab = 'home'; save(); closeSheet(); render(); }
  else if (a === 'progren') renameSheet();
  else if (a === 'rnsave') { var rn = (($('rnN') || {}).value || '').trim(); if (rn && p) { p.name = rn; save(); closeSheet(); render(); } }
  else if (a === 'progdel') deleteSheet();
  else if (a === 'progdelok') { if (p) { var mn = {}; myActs().forEach(function (x) { mn[x.id] = 1; }); D.acts = D.acts.filter(function (x) { return !mn[x.id]; }); D.tasks = D.tasks.filter(function (x) { return !findLesson(p, x.les); }); delete D.programs[D.cur]; var rest = Object.keys(D.programs); D.cur = rest.length ? rest[0] : ''; save(); closeSheet(); render(); toast(tt('Programme supprimé', 'تم حذف البرنامج')); } }
});
var sampleAsk = 0;
function confirmSample() { var now = Date.now(); if (now - sampleAsk < 6000) { sampleAsk = 0; return true; } sampleAsk = now; toast(tt('Cela remplace vos données : touchez encore une fois pour confirmer.', 'هذا يستبدل بياناتك: المسي مرة أخرى للتأكيد.')); return false; }
document.addEventListener('change', function (e) {
  if (e.target && e.target.id === 'impFile' && e.target.files && e.target.files[0]) {
    var fr = new FileReader(); fr.onload = function () { var t = $('impTxt'); if (t) t.value = String(fr.result || ''); }; fr.readAsText(e.target.files[0]);
  }
});
window.__sf = { revByDay: revByDay, celebrate: celebrate, studyStreak: studyStreak, D: D, importData: importData, exportData: exportData, remaining: remaining, lateLessons: lateLessons, pm: { get: function () { return PR; }, set: function (o) { PR = o; pmStore(); } }, genPlan: genPlan };
/* ---- Bouton « retour » du téléphone (application installée seulement) ---- */
var HEXIT = false;
function histInit() {
  try {
    var sa = (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches) || window.navigator.standalone;
    if (!sa || !history.pushState) return;
    history.replaceState({ sf: 0 }, ''); history.pushState({ sf: 1 }, '');
    window.addEventListener('popstate', function () {
      var again = function () { try { history.pushState({ sf: 1 }, ''); } catch (e) { } };
      if (sheetOpen()) { sheetBack(); again(); return; }
      var pm = $('pomo'); if (pm) { again(); if (PR && PR.phase === 'focus') { var sb = pm.querySelector('[data-act=pmstop]'); if (sb) sb.click(); } else if (!(PR && PR.phase === 'stop-confirm')) toast(tt('Utilisez ✕ pour arrêter la session.', 'استعملي ✕ لإيقاف الجلسة.')); return; }
      var mn = $('menu'); if (mn && !mn.hidden) { mn.hidden = true; again(); return; }
      if (U.tab !== 'home') { U.tab = 'home'; render(); window.scrollTo(0, 0); again(); return; }
      if (!HEXIT) { HEXIT = true; again(); toast(tt('Appuyez encore pour quitter.', 'اضغطي مرة أخرى للخروج.')); setTimeout(function () { HEXIT = false; }, 2000); return; }
      history.back();
    });
  } catch (e) { }
}
/* Réglages : se souvenir si la partie Pomodoro est ouverte (l'onglet se redessine à chaque changement) */
document.addEventListener('toggle', function (e) { if (e.target && e.target.id === 'setPomo') { U.pmSet = e.target.open ? 1 : 0; var c = e.target.querySelector('summary > span:last-child'); if (c) c.textContent = U.pmSet ? '⌄' : '›'; } }, true);
load(); setLoad(); fillIcons(); render(); cloudInit(); pmResume(); histInit(); persistAsk();
document.addEventListener('visibilitychange', function () { if (document.hidden && CL.ok && CL.dirty) { clearTimeout(CL.timer); cloudPush(); } });
})();
