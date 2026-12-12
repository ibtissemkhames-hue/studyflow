(function () {
'use strict';
/* ================= données ================= */
var KEY = 'sf2_state_v1';
var TYPES = ['lesson', 'qcm', 'annales', 'revision', 'other'];
var OFF = [3, 10, 30, 75], GAP = [2, 5, 14, 30], OFF_FLAG = [2, 5, 10, 21, 45, 90], GAP_FLAG = [1, 3, 7, 14, 30, 60], CAP = Infinity, REST_CAP = Infinity;  /* pas de plafond : chaque révision reste à sa date idéale */
var D = { lang: 'fr', q: 0, cur: '', programs: {}, tasks: [], acts: [], goals: [], off: [], bk: '', since: '', snooze: '' };
var U = { tab: 'home', pm: 'w', pw: '', pmo: '', sel: '' };
var T = {
  fr: { tag: 'Planifier · Réviser · Réussir', sample: '', menuNote: 'Menu', new: 'Nouveau', days: 'jours', before: 'avant l’examen', global: 'Progression globale', lessons: 'Leçons étudiées', qcmLbl: 'QCM terminés', todayCap: 'Aujourd\u2019hui', revLbl: 'Révisions faites', addTimeBtn: 'Temps d’étude', studyToday: 'Temps d\u2019étude', addMin: '+ Ajouter',
    lateSub: 'Voir le plan de rattrapage', today: 'Vos tâches d’aujourd’hui', newCourses: 'Nouveaux cours', reviews: 'Révisions du jour', qcmLate: 'QCM à faire (leçons étudiées)', heavy: 'Jour chargé', fullPlan: 'Voir le plan complet',
    nHome: 'Accueil', nPlan: 'Plan', nRev: 'Révisions', nAct: 'Productivité', again: 'Une autre pensée', addTime: 'Ajouter du temps d’étude' },
  ar: { tag: 'خطّط · راجع · انجح', sample: '', menuNote: 'القائمة', new: 'جديد', days: 'يومًا', before: 'قبل الامتحان', global: 'التقدم العام', lessons: 'الدروس المدروسة', qcmLbl: 'QCM المنجزة', todayCap: 'اليوم', revLbl: 'المراجعات المنجزة', addTimeBtn: 'وقت الدراسة', studyToday: 'وقت الدراسة', addMin: '+ إضافة',
    lateSub: 'عرض خطة التعويض', today: 'مهام اليوم', newCourses: 'دروس جديدة', reviews: 'مراجعات اليوم', qcmLate: 'QCM متأخرة (دروس مدروسة)', heavy: 'يوم مزدحم', fullPlan: 'عرض الخطة كاملة',
    nHome: 'الرئيسية', nPlan: 'الخطة', nRev: 'المراجعات', nAct: 'الإنتاجية', again: 'عبارة أخرى', addTime: 'إضافة وقت دراسة' }
};
var QUOTES = [
  { fr: 'Chaque petit effort vous rapproche de votre objectif.', ar: 'كل جهد صغير يقرّبك من هدفك.' },
  { fr: 'Un jour à la fois, une leçon à la fois.', ar: 'يومًا بيوم، ودرسًا بدرس.' },
  { fr: 'La régularité vaut mieux que l’intensité.', ar: 'الاستمرارية أهم من الشدّة.' },
  { fr: 'Aujourd’hui, fais simplement ce qui est prévu.', ar: 'اليوم، أنجزي ما هو مخطّط له فقط.' }
];

/* ================= utilitaires ================= */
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
  try { var r = localStorage.getItem(KEY); if (r) { var o = JSON.parse(r); if (o && typeof o === 'object') { ['lang', 'q', 'cur', 'programs', 'tasks', 'acts', 'goals', 'off', 'bk', 'since', 'snooze'].forEach(function (k) { if (o[k] != null) D[k] = o[k]; }); } } } catch (e) { }
  if (D.lang !== 'ar') D.lang = 'fr';
  if (!Array.isArray(D.off)) D.off = [];
  if (!D.since) { D.since = today(); }
}


/* ================= sauvegarde automatique en ligne (db) ================= */
var CL = { lf: {}, meta: null, db: null, uid: '', st: 'off', timer: 0, busy: false, dirty: false, last: '', ok: false };
var CHUNK = 90000, FIELDS = ['lang', 'q', 'cur', 'programs', 'tasks', 'acts', 'goals', 'off', 'bk', 'since', 'snooze'];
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
function scaleOf(l) { return l.m <= 1 ? 0.6 : l.m >= 4 ? 1.5 : 1; }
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
  var asg = ent.map(function (e, i) { return { e: e, d: days[Math.min(days.length - 1, Math.floor(i * days.length / ent.length))] }; });
  var old = D.tasks.filter(function (x) { return x.st && !x.x && findLesson(p, x.les); }).length;
  return { asg: asg, days: days.length, n: ent.length, per: ent.length / days.length, lastDay: asg[asg.length - 1].d, finStart: finStart, old: old, first: ent[0].l.t, last: ent[ent.length - 1].l.t };
}
function applyPlan(o, g, p) {
  D.tasks = D.tasks.filter(function (x) { return !(x.st && !x.x && findLesson(p, x.les)); });   // seules les tâches auto NON faites de CE programme sont remplacées
  g.asg.forEach(function (a) { D.tasks.push({ id: uid(), w: mondayOf(a.d), d: a.d, t: a.e.l.t, x: false, subj: a.e.sid, les: a.e.l.id, g: '', st: 1 }); });
  p.plan = { exam: o.exam, start: o.start, fin: o.fin, off: o.off, order: o.order || 'prog', gen: today() }; p.target = o.exam;
  save(); U.pw = mondayOf(today()); U.pm = 'w'; U.tab = 'plan'; render(); toast(tt(g.asg.length + ' leçons replanifiées', g.asg.length + ' درسًا أُعيدت جدولته'));
}
function planParams(p) { var pl = p.plan || {}; return { start: (pl.start && isDate(pl.start) && pl.start > today()) ? pl.start : today(), exam: pl.exam || p.target || '', fin: pl.fin != null ? pl.fin : 6, off: pl.off != null ? pl.off : 5, order: pl.order || 'prog' }; }

/* ================= import / export (format compatible avec l'ancienne version) ================= */
var IDRE = /^[A-Za-z0-9_-]{1,40}$/;
function cleanProg(x) {
  var q = { wg: Math.max(0, Math.min(200, Math.round(+x.wg || 0))), wga: x.wga === 0 ? 0 : undefined, id: IDRE.test(String(x.id || '')) ? String(x.id) : uid(), name: String(x.name || 'Programme'), goal: String(x.goal || ''), start: String(x.start || ''), target: String(x.target || ''), created: +x.created || Date.now(), blocs: [] };
  if (x.plan && typeof x.plan === 'object') q.plan = { exam: String(x.plan.exam || ''), start: String(x.plan.start || ''), fin: Math.max(0, Math.min(26, +x.plan.fin || 0)), off: isFinite(+x.plan.off) ? +x.plan.off : -1, order: x.plan.order === 'prio' ? 'prio' : x.plan.order === 'pack' ? 'pack' : 'prog', gen: String(x.plan.gen || '') };
  (x.blocs || []).forEach(function (b) {
    var nb = { id: IDRE.test(String(b.id || '')) ? String(b.id) : uid(), name: String(b.name || 'Pack'), subjects: [] };
    (b.subjects || []).forEach(function (s) {
      var ns = { id: IDRE.test(String(s.id || '')) ? String(s.id) : uid(), name: String(s.name || ''), lessons: [] };
      (s.lessons || []).forEach(function (l) {
        var y = { id: IDRE.test(String(l.id || '')) ? String(l.id) : uid(), t: String(l.t || ''), p: Math.min(4, Math.max(1, +l.p || 2)), m: Math.min(4, Math.max(0, +l.m || 0)), s: (l.s === 'done' || l.s === 'skip') ? l.s : 'todo' };
        if (isDate(l.d)) y.d = l.d; if (l.q) y.q = 1; if (l.q && isDate(l.qd)) y.qd = l.qd; if (l.qn > 0) y.qn = Math.round(+l.qn); if (l.rv) y.rv = 1; if (isDate(l.rvAt)) y.rvAt = l.rvAt; if (l.e > 0) y.e = +l.e; if (Array.isArray(l.qh)) y.qh = l.qh.filter(function (e) { return Array.isArray(e) && isDate(e[0]) && +e[1] > 0; }).map(function (e) { return [e[0], Math.round(+e[1])]; }); if (l.qt > 0) y.qt = Math.round(+l.qt); if (l.qp && !l.q) y.qp = 1;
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
  D.programs = progs; D.cur = first; D.tasks = tasks; D.acts = acts; D.goals = goals; save();
  return { programs: Object.keys(progs).length, lessons: nl, tasks: tasks.length, acts: acts.length };
}
function exportData() {
  var log = {};
  function mo(k) { return log[k] || (log[k] = { acts: [], ses: [], tasks: [], goals: [] }); }
  D.tasks.forEach(function (x) { var w = x.w && isDate(x.w) ? x.w : mondayOf(x.d || today()); mo(w.slice(0, 7)).tasks.push({ id: x.id, w: w, d: x.d, t: x.t, x: !!x.x, subj: x.subj || '', les: x.les || '', g: x.g || '', st: x.st ? 1 : 0 }); });
  D.acts.forEach(function (a) { var o = { id: a.id, pid: a.pid || '', ty: a.ty, d: a.d, mo: 'm', m: a.m || 0, subj: a.subj || '', les: a.les || '', lb: a.lb || '', n: a.n || '', st: '', lt: '' }; if (a.q != null) o.q = a.q; if (a.c != null) o.c = a.c; mo(a.d.slice(0, 7)).acts.push(o); });
  (D.goals || []).forEach(function (g) { var k = String(g.w || today()).slice(0, 7); mo(k).goals.push(g); });
  return JSON.stringify({ app: 'studyflow', v: 2, exported: new Date().toISOString(), programs: Object.keys(D.programs).map(function (k) { return D.programs[k]; }), off: D.off || [], log: log }, null, 1);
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
function toggleStudy(id) {
  var p = cur(), f = findLesson(p, id); if (!f) return; var l = f.l;
  if (l.s === 'done') { l.s = 'todo'; delete l.d; } else { l.s = 'done'; l.d = today(); }
  D.tasks.forEach(function (x) { if (x.st && x.les === id) x.x = l.s === 'done'; });
  save(); render();
}
function qhSum(l) { var n = 0; (l.qh || []).forEach(function (e) { n += +e[1] || 0; }); return n; }
function qcmMigrate(l) { if (!Array.isArray(l.qh) || !l.qh.length) { if (l.qn > 0) l.qh = [[isDate(l.qd) ? l.qd : today(), Math.round(+l.qn)]]; else l.qh = []; } }
function qcmSheet(id, rv) {
  var f = findLesson(cur(), id); if (!f) return; var l = f.l; qcmMigrate(l);
  var done = qhSum(l), prog = done > 0 ? '<p class="sub" style="margin:2px 0 8px"><b>' + tt('Déjà résolues : ', 'تم حلّ: ') + done + (l.qt > 0 ? ' / ' + l.qt : '') + '</b>' + (l.q ? ' ✓' : '') + '</p>' : '';
  var ses = l.qh.length ? '<div style="margin:0 0 8px">' + l.qh.map(function (e, k) { return '<div style="display:flex;align-items:center;gap:8px;font-size:14px;padding:3px 0"><span style="flex:1">' + esc(fshort(e[0])) + ' · <b>' + e[1] + '</b> QCM</span><button class="ghost" style="padding:2px 10px;min-height:0" data-act="qhdel" data-id="' + esc(id) + '" data-k="' + k + '" aria-label="x">×</button></div>'; }).join('') + '</div>' : '';
  var inp = 'style="width:100%;height:50px;border-radius:14px;border:1.5px solid var(--bd);font:inherit;font-size:20px;padding:0 14px;margin:6px 0 4px"';
  sheet('<h3>QCM</h3><p dir="auto" style="margin-bottom:4px"><b>' + esc(l.t) + '</b></p>' + prog + ses +
    '<label>' + tt('Questions résolues cette fois', 'عدد الأسئلة التي حللتها هذه المرة') + '</label><input id="qnIn" type="text" inputmode="numeric" placeholder="20" ' + inp + '>' +
    (l.qt > 0 ? '<div id="qtRow" style="display:flex;align-items:center;gap:10px;margin:6px 0 4px;font-size:14px"><span style="flex:1">' + tt('Total de la leçon : ', 'مجموع أسئلة الدرس: ') + '<b>' + l.qt + '</b>' + (qhSum(l) > 0 ? ' · ' + tt('reste ', 'بقي ') + '<b>' + Math.max(0, l.qt - qhSum(l)) + '</b>' : '') + '</span><button class="ghost" style="flex:none;height:34px;min-height:0;padding:0 14px" data-act="qtedit">' + tt('Modifier', 'تعديل') + '</button></div>' : '') +
    '<div id="qtBox"' + (l.qt > 0 ? ' hidden' : '') + '><label>' + tt('Total de QCM de la leçon (facultatif)', 'مجموع أسئلة الدرس (اختياري)') + '</label><input id="qtIn" type="text" inputmode="numeric" placeholder="40" value="' + (l.qt > 0 ? l.qt : '') + '" ' + inp + '></div>' +
    '<p class="sub" style="margin:0 0 10px">' + tt('Si le total est atteint, le QCM se termine tout seul.', 'إذا وصلتِ إلى المجموع يُغلق الـQCM تلقائيًا.') + '</p>' +
    (rv ? '<label style="display:flex;align-items:center;gap:8px;margin:2px 0 10px;color:var(--ink)"><input type="checkbox" id="rvAlso" checked style="width:22px;height:22px;margin:0"><span>' + tt('Compter aussi la révision comme faite', 'احتسبي المراجعة منجزة أيضًا') + '</span></label>' : '') +
    (rv ? '<div class="row"><button class="big" data-act="qcmrvsave" data-id="' + esc(id) + '">' + tt('Enregistrer', 'حفظ') + '</button></div>' : '') +
    (rv ? '' : '<div class="row"><button class="ghost" data-act="qcmcont" data-id="' + esc(id) + '">' + tt('Enregistrer, à continuer', 'حفظ، سأكمل لاحقًا') + '</button>' +
    '<button class="big" data-act="qcmsave" data-id="' + esc(id) + '">' + tt('Terminé ✓', 'انتهيت ✓') + '</button></div>') +
    ((!rv && (l.q || l.qh.length)) ? '<div class="row" style="margin-top:8px"><button class="ghost" data-act="qcmundo" data-id="' + esc(id) + '">' + tt('Réinitialiser le QCM', 'إعادة ضبط QCM') + '</button></div>' : ''));
}
/* mode: 'cont' (à continuer) ou 'fin' (terminé) */
function saveQcm(id, mode) {
  var f = findLesson(cur(), id); if (!f) return; var l = f.l; qcmMigrate(l);
  var raw = ($('qnIn') || {}).value || '', v = raw.trim() === '' ? 0 : parseInt(raw, 10);
  var rt = ($('qtIn') || {}).value || '', t = rt.trim() === '' ? 0 : parseInt(rt, 10);
  if (!(v >= 0 && v <= 2000) || !(t >= 0 && t <= 5000)) return toast(tt('Saisissez un nombre valide.', 'اكتبي عددًا صحيحًا.'));
  if (mode === 'cont' && v <= 0) return toast(tt('Indiquez combien de questions vous avez résolues.', 'اكتبي عدد الأسئلة التي حللتها.'));
  if (v > 0) { var td = today(), e = null; l.qh.forEach(function (x) { if (x[0] === td) e = x; }); if (e) e[1] += v; else l.qh.push([td, v]); }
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
  if (!(v > 0) && !also) return toast(tt('Indiquez combien de questions vous avez résolues.', 'اكتبي عدد الأسئلة التي حللتها.'));
  if (v > 0) { var td = today(), e = null; l.qh.forEach(function (x) { if (x[0] === td) e = x; }); if (e) e[1] += v; else l.qh.push([td, v]); }
  if (t > 0) l.qt = t; l.qn = qhSum(l); if (!(l.qn > 0)) delete l.qn;
  if (!l.q && l.qt > 0 && l.qn >= l.qt) { l.q = 1; l.qd = today(); delete l.qp; }
  if (also) { var done = reviewedToday(cur()).some(function (x) { return x.id === id; }); if (!done) toggleRev(id); }
  save(); closeSheet(); render();
  toast(v > 0 ? tt(v + ' QCM ajoutés', 'أُضيفت ' + v + ' QCM') : tt('Révision enregistrée', 'سُجّلت المراجعة'));
}
function lesSheet(id) {
  var p = cur(), f = findLesson(p, id); if (!f) return; var l = f.l; qcmMigrate(l);
  var td = today(), sec = function (t) { return '<div class="dh" style="padding:12px 0 4px">' + t + '</div>'; };
  var row = function (a, b) { return '<div style="display:flex;justify-content:space-between;gap:10px;padding:6px 0;border-top:1px solid var(--bd);font-size:14px"><span>' + a + '</span><b style="text-align:end">' + b + '</b></div>'; };
  var revs = D.acts.filter(function (a) { return a.ty === 'revision' && a.les === id; }).map(function (a) { return a.d; }).sort();
  var h = '<h3 dir="auto" style="font-size:17px">' + esc(l.t) + '</h3>';
  h += sec('📖 ' + tt('Étude', 'الدراسة'));
  h += l.s === 'done' && isDate(l.d) ? row(tt('Étudiée le', 'دُرست في'), esc(fdate(l.d))) : row(tt('Statut', 'الحالة'), l.s === 'skip' ? tt('Ignorée', 'متجاهَلة') : tt('Pas encore étudiée', 'لم تُدرس بعد'));
  if (l.rv) h += row('🚩', tt('À revoir (6 révisions)', 'للمراجعة (6 مراجعات)'));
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
    h += row(tt('Total résolues', 'المجموع المحلول'), tot2 + (l.qt > 0 ? ' / ' + l.qt : '')) + row(tt('Statut', 'الحالة'), l.q ? tt('Terminé ✓', 'منتهٍ ✓') : tt('À continuer', 'للمتابعة'));
    var rset = {}; revs.forEach(function (d) { rset[d] = 1; });
    l.qh.slice().sort(function (a, b) { return a[0] < b[0] ? -1 : 1; }).forEach(function (e) { h += row(esc(fdate(e[0])) + (rset[e[0]] ? ' · 🔁 ' + tt('révision', 'مراجعة') : ''), e[1] + ' QCM'); });
  } else h += '<p class="sub" style="margin:0 0 4px">' + tt('Aucun QCM enregistré.', 'لا توجد أسئلة QCM مسجّلة.') + '</p>';
  h += '<div class="row" style="margin-top:12px"><button class="ghost" data-act="close">' + tt('Fermer', 'إغلاق') + '</button><button class="big" data-act="qcm" data-id="' + esc(id) + '">QCM</button></div>';
  sheet(h);
}
function qcmDel(id, k) {
  var f = findLesson(cur(), id); if (!f) return; qcmMigrate(f.l); f.l.qh.splice(k, 1); f.l.qn = qhSum(f.l); if (!(f.l.qn > 0)) delete f.l.qn;
  save(); render(); qcmSheet(id);
}
function qcmReset(id) { var f = findLesson(cur(), id); if (!f) return; ['q', 'qd', 'qn', 'qh', 'qt', 'qp'].forEach(function (k) { delete f.l[k]; }); save(); render(); }
function toggleRev(id) {
  var td = today(), i = -1;
  D.acts.forEach(function (a, k) { if (a.ty === 'revision' && a.les === id && a.d === td) i = k; });
  if (i >= 0) D.acts.splice(i, 1); else { D.acts.push({ id: uid(), pid: D.cur, ty: 'revision', d: td, m: 0, les: id, subj: '', lb: '', n: '' }); var fr0 = findLesson(cur(), id); if (fr0) delete fr0.l.rvAt; }
  save(); render();
}
function toggleTask(id) {
  var x = null; D.tasks.forEach(function (t) { if (t.id === id) x = t; }); if (!x) return;
  if (x.st && x.les && cur() && findLesson(cur(), x.les)) { toggleStudy(x.les); return; }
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
  var dn = l.s === 'done';
  return '<div class="it' + (dn ? ' done' : '') + (l.q ? ' qdone' : '') + '"><span class="dot"></span><div class="ti"><div class="trow"><b dir="auto" class="lk" data-act="les" data-id="' + esc(l.id) + '">' + esc(l.t) + '</b>' + flagBtn(l) + '</div><div class="meta"><span class="pl' + (late ? ' lt' : '') + '">' + (late ? tt('En retard', 'متأخر') : tt('Nouvelle leçon', 'درس جديد')) + '</span><div class="acts">' +
    '<button class="bt nv" data-act="study" data-id="' + esc(l.id) + '">' + (dn ? '<svg class="i"><use href="#i-check"/></svg>' : '<svg class="i"><use href="#i-book"/></svg>') + tt('Étudier', 'ادرس') + '</button>' +
    '<button class="bt qc" data-act="qcm" data-id="' + esc(l.id) + '">QCM' + (l.qn > 0 ? ' · ' + l.qn : '') + '</button></div></div></div></div>';
}
/* leçons étudiées avant aujourd'hui dont le QCM n'est pas encore fait */
function lateQcm(p) {
  var td = today(); return allLessons(p).filter(function (l) { return !l.q && ((l.s === 'done' && isDate(l.d) && l.d < td) || l.qp); }).sort(function (a, b) { return (a.d||'') < (b.d||'') ? -1 : (a.d||'') > (b.d||'') ? 1 : 0; });
}
function rowQcmLate(l) {
  return '<div class="it"><span class="dot"></span><div class="ti"><div class="trow"><b dir="auto" class="lk" data-act="les" data-id="' + esc(l.id) + '">' + esc(l.t) + '</b>' + flagBtn(l) + '</div><div class="meta"><span class="pl lt">' + (l.qp ? (l.qt > 0 ? (l.qn || 0) + ' / ' + l.qt + tt(' · reste ', ' · بقي ') + Math.max(0, l.qt - (l.qn || 0)) : (l.qn || 0) + tt(' résolues · à continuer', ' محلولة · للمتابعة')) : tt('Étudiée le ', 'دُرست في ') + esc(fshort(l.d))) + '</span><div class="acts"><button class="bt qc" data-act="qcm" data-id="' + esc(l.id) + '">QCM</button></div></div></div></div>';
}
function rowRev(l, pill, dn) {
  return '<div class="it' + (dn ? ' done' : '') + '"><span class="dot"></span><div class="ti"><div class="trow"><b dir="auto" class="lk" data-act="les" data-id="' + esc(l.id) + '">' + esc(l.t) + '</b>' + flagBtn(l) + '</div><div class="meta"><span class="pl">' + esc(pill) + '</span><div class="acts"><button class="bt qc" data-act="qcmrv" data-id="' + esc(l.id) + '">QCM</button><button class="bt gr" data-act="revise" data-id="' + esc(l.id) + '"><svg class="i"><use href="#i-check"/></svg>' + tt('Réviser', 'راجع') + '</button></div></div></div></div>';
}
/* ajuste la taille du grand nombre de jours pour qu'il ne dépasse jamais (même avec une police agrandie sur le téléphone) */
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
function renderHome() {
  var p = cur(), td = today(), now = new Date();
  $('todayDate').textContent = fmt(td, { weekday: 'long', day: 'numeric', month: 'long' });
  $('quoteTxt').textContent = QUOTES[D.q % QUOTES.length][D.lang];
  var tm = minutesOn(td, td);
  $('nMin').textContent = ar() ? fmtTotal(tm) : fmtMin(tm); $('minU').textContent = '';
  var sk = studyStreak(), mt = minutesOn(td, td);
  $('fsV').textContent = sk; $('fsL').textContent = ar() ? (sk === 1 ? 'يوم متواصل' : sk === 2 ? 'يومان متواصلان' : sk >= 3 && sk <= 10 ? 'أيام متواصلة' : 'يومًا متواصلًا') : (sk > 1 ? 'jours de suite' : 'jour de suite');
  var tt0 = totalMinutes();
  var qt = qcmTotals(p); $('fmV').textContent = ar() ? fmtTotal(tt0) : fmtMin(tt0); $('fmL').textContent = ar() ? 'إجمالي الوقت' : 'temps au total';
  $('fqV').textContent = qt.qs > 0 ? qt.qs : qt.done; $('fqL').textContent = ar() ? 'إجمالي QCM' : 'QCM au total';
  $('progName').textContent = p ? p.name : tt('Aucun programme', 'لا يوجد برنامج');
  var exam = p ? ((p.plan && p.plan.exam) || p.target || '') : '';
  $('days').textContent = exam ? Math.max(0, daysBetween(td, exam)) : '—'; $('examDate').textContent = exam ? fdate(exam) : '—';
  var np = $('noProg'), lateBtn = $('lateBtn');
  if (!p) {
    $('pace').hidden = true; $('bkBanner').hidden = true; $('wgCard').hidden = true;
    $('ringSub').textContent = ''; $('nLec').textContent = '0'; $('nQcm').textContent = '0'; $('sbLec').textContent = ''; $('sbQcm').textContent = ''; $('pct').textContent = '0%'; $('ringArc').setAttribute('stroke-dashoffset', '263.9');
    $('sampleNote').hidden = true; lateBtn.hidden = true; if ($('secQcm')) $('secQcm').hidden = true; $('secNew').hidden = true; $('secRev').hidden = true; $('empty').hidden = true; $('cnt').textContent = '0';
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
  $('ringSub').textContent = ar() ? (st.std + ' / ' + st.total + ' درسًا') : (st.std + ' / ' + st.total + ' leçons');
  $('pct').textContent = (pct > 0 && pct < 10 ? Math.round(pct * 10) / 10 : Math.round(pct)) + '%'; $('ringArc').setAttribute('stroke-dashoffset', (263.9 * (1 - pct / 100)).toFixed(1));
  var late = lateLessons(p), lq = lateQcm(p); lateBtn.hidden = !(late.length || lq.length);
  var lt1 = late.length ? (ar() ? (late.length + ' درسًا متأخرًا') : (late.length + ' leçon(s) en retard')) : '', lt2 = lq.length ? (ar() ? (lq.length + ' QCM متأخرة') : (lq.length + ' QCM en retard')) : '';
  $('lateTitle').textContent = lt1 && lt2 ? lt1 + (ar() ? ' و' : ' · ') + lt2 : (lt1 || lt2);
  var sq = $('secQcm'); if (sq) { sq.hidden = !lq.length; $('listQcm').innerHTML = lq.slice(0, 8).map(rowQcmLate).join('') + (lq.length > 8 ? '<div class="sub" style="padding:6px 2px 8px">' + tt('+ ' + (lq.length - 8) + ' autres QCM à faire', '+ ' + (lq.length - 8) + ' QCM أخرى') + '</div>' : ''); }
  // leçons du jour (tâches auto prévues aujourd'hui)
  var seen = {}, news = [], pend = 0;
  D.tasks.forEach(function (x) { if (x.st && x.les && x.d === td && !seen[x.les]) { var f = findLesson(p, x.les); if (f && f.l.s !== 'skip') { seen[x.les] = 1; news.push(f.l); } } });
  var h = '';
  news.forEach(function (l) { if (l.s !== 'done') pend++; h += rowNew(l, false); });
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
    h += '<div class="tk' + (x.x ? ' dn' : '') + '"><button class="ck" data-act="task" data-id="' + esc(x.id) + '" aria-label="ok"><svg class="i"><use href="#i-check"/></svg></button><div class="tt' + (x.st && x.les ? ' lk' : '') + '" dir="auto"' + (x.st && x.les ? ' data-act="les" data-id="' + esc(x.les) + '"' : '') + '>' + esc(x.t) + '</div>' + (late ? '<span class="tag">' + tt('En retard', 'متأخر') + '</span>' : '') + '</div>';
  });
  return h;
}
function revRows(list) {
  if (!list || !list.length) return '';
  var h = list.slice(0, 30).map(function (l) { return '<div class="tk rvw"><svg class="i"><use href="#i-refresh"/></svg><div class="tt lk" dir="auto" data-act="les" data-id="' + esc(l.id) + '">' + esc(l.t) + '</div><span class="tag rg">' + tt('Révision', 'مراجعة') + '</span><button class="mvb" data-act="rvmove" data-id="' + esc(l.id) + '" aria-label="' + tt('Déplacer', 'نقل') + '">⇄</button></div>'; }).join('');
  if (list.length > 30) h += '<div class="sub" style="padding:0 6px 6px">' + tt('+ ' + (list.length - 30) + ' autres révisions', '+ ' + (list.length - 30) + ' مراجعات أخرى') + '</div>';
  return h;
}
function planHead(p, late) {
  var h = planSearchHtml() + '<div class="seg"><div class="chips"><button data-act="pm" data-v="w" class="' + (U.pm === 'w' ? 'on' : '') + '">' + tt('Semaine', 'أسبوع') + '</button><button data-act="pm" data-v="m" class="' + (U.pm === 'm' ? 'on' : '') + '">' + tt('Mois', 'شهر') + '</button></div></div>';
  if (late.length) {
    h += '<div class="warnc"><b>' + (ar() ? late.length + ' درسًا متأخرًا' : late.length + ' leçon(s) en retard') + '</b><div class="sub" style="margin-bottom:8px">' + tt('Les leçons non faites seront décalées vers l’avant, dans le même ordre. Vous verrez un aperçu avant toute modification.', 'ستُزاح الدروس غير المنجزة إلى الأمام بنفس الترتيب. سترين معاينة قبل أي تعديل.') + '</div><button class="btn pr wide" data-act="replan">' + tt('Replanifier depuis aujourd’hui (ordre conservé)', 'إعادة الجدولة من اليوم (مع حفظ الترتيب)') + '</button></div>';
  } else {
    h += '<div style="margin-bottom:12px"><button class="btn wide" data-act="replan">' + (p.plan ? tt('Replanifier (ordre conservé)', 'إعادة الجدولة (مع حفظ الترتيب)') : tt('Générer le plan', 'إنشاء الخطة')) + '</button></div>';
  }
  h += '<div style="margin:-4px 0 12px"><button class="btn wide" data-act="offsheet">' + tt('Jours sans étude (gardes, voyage…)', 'أيام بلا دراسة (حراسة، سفر…)') + (D.off && D.off.length ? ' · ' + D.off.length : '') + '</button></div>';
  return h;
}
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
      h += '<div class="dh' + (d === td ? ' td' : '') + '">' + esc(fmt(d, { weekday: 'long', day: 'numeric', month: 'short' })) + (d === td ? ' · ' + tt('aujourd’hui', 'اليوم') : '') + (isRestDay(p, d) ? ' · <span class="rdy">' + tt('révisions seulement', 'مراجعات فقط') + '</span>' : '') + '<span class="sub">' + (nl ? nl + ' ' + tt('leçon(s)', 'دروس') : '') + (rev[d] ? (nl ? ' · ' : '') + 'R' + rev[d] : '') + '</span></div>' + (ts.length || rl[d] ? dayRows(p, d, ts) + revRows(rl[d]) : '<div class="sub" style="padding:0 6px 4px">—</div>');
    }
  } else {
    var first = new Date(U.pmo + 'T12:00:00'), nd = new Date(first.getFullYear(), first.getMonth() + 1, 0).getDate(), lead = (first.getDay() + 6) % 7, pre = U.pmo.slice(0, 7);
    var mts = D.tasks.filter(function (x) { return x.st && x.d && x.d.slice(0, 7) === pre; }), mdn = mts.filter(function (x) { return x.x; }).length;
    h += '<div class="nv"><button data-act="mn" data-v="-1">' + (ar() ? '›' : '‹') + '</button><b>' + esc(first.toLocaleDateString(loc(), { month: 'long', year: 'numeric' })) + '<div class="sub">' + (ar() ? mdn + '/' + mts.length + ' درسًا' : mdn + '/' + mts.length + ' leçon(s) faites') + '</div></b><button data-act="mn" data-v="1">' + (ar() ? '‹' : '›') + '</button></div><div class="cal">';
    for (var w = 0; w < 7; w++) h += '<div class="w">' + esc(new Date(2024, 0, 1 + w).toLocaleDateString(ar() ? 'ar-DZ' : 'fr-FR', { weekday: 'narrow' })) + '</div>';
    for (w = 0; w < lead; w++) h += '<div></div>';
    for (var k = 1; k <= nd; k++) {
      var ds = pre + '-' + pad(k), tk = mts.filter(function (x) { return x.d === ds; }), dn = tk.filter(function (x) { return x.x; }).length;
      h += '<button data-act="md" data-d="' + ds + '" class="' + (ds === td ? 't ' : '') + (U.sel === ds ? 's' : '') + '"><b>' + k + '</b>' + (tk.length ? '<span class="' + (dn === tk.length ? 'ok' : 'pd') + '">' + dn + '/' + tk.length + '</span>' : '<span>&nbsp;</span>') + (rev[ds] ? '<span class="rv">R' + rev[ds] + '</span>' : '<span>&nbsp;</span>') + '</button>';
    }
    h += '</div>';
    if (U.sel && U.sel.slice(0, 7) === pre) { var st = D.tasks.filter(function (x) { return x.d === U.sel; }); h += '<div class="dh">' + esc(fmt(U.sel, { weekday: 'long', day: 'numeric', month: 'long' })) + '</div>' + (st.length || rl[U.sel] ? dayRows(p, U.sel, st) + revRows(rl[U.sel]) : '<div class="sub" style="padding:0 6px">—</div>'); }
    else h += '<div class="sub" style="text-align:center">' + tt('Touchez un jour pour voir ses leçons.', 'المسي يومًا لرؤية دروسه.') + '</div>';
  }
  box.innerHTML = h;
}

/* ================= rendu : révisions ================= */
function renderRev() {
  var p = cur(), box = $('tab-rev'); if (!p) { box.innerHTML = noProgCard(); return; }
  var td = today(), rd = reviewsDue(p), done = reviewedToday(p).length, byd = revByDay(p), h = '';
  h += '<h2 style="margin:6px 4px 10px;color:var(--navy);font-size:20px">' + tt('Calendrier des révisions', 'جدول المراجعات') + '</h2>';
  h += '<p class="sub" style="margin:0 4px 10px">' + tt('4 révisions par leçon (J+3, 10, 30, 75), 6 pour les leçons marquées 🚩 (2 de plus, plus rapprochées). Sans limite par jour. Une révision manquée n’est jamais supprimée : elle est reprise le jour de repos.', '4 مراجعات لكل درس (بعد 3 و10 و30 و75 يومًا)، و6 للدروس المعلَّمة 🚩 (مراجعتان إضافيتان أقرب موعدًا). دون حدّ يومي. المراجعة التي فاتتك لا تُحذف أبدًا: تُستأنف في يوم الراحة.') + '</p>';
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
  var ds = Object.keys(byd).filter(function (d) { return d > td && d <= addDays(td, 7); }).sort();
  ds.forEach(function (d) {
    h += '<div class="dh">' + esc(fmt(d, { weekday: 'long', day: 'numeric', month: 'short' })) + ' · ' + byd[d].length + '</div>' + revRows(byd[d]);
  });
  if (!rd.length && !ds.length && !done) h += '<section class="card pg emptyp"><p>' + tt('Aucune révision pour l’instant. Elles apparaissent après la première étude d’une leçon : J+3, 10, 30, 75.', 'لا توجد مراجعات الآن. تظهر بعد أول دراسة للدرس: بعد 3 و10 و30 و75 يومًا.') + '</p></section>';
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
  return '<h2 style="margin:6px 4px 10px;color:var(--navy);font-size:20px">' + tt('Productivité', 'الإنتاجية') + '</h2>' +
    '<div class="chips2">' + [7, 14, 30].map(function (v) { return '<button data-act="crange" data-n="' + v + '" class="' + (v === n ? 'on' : '') + '">' + v + ' ' + tt('jours', 'يومًا') + '</button>'; }).join('') + '</div>' +
    '<div class="chart"><div class="bars">' + bars + '</div><div class="xl">' + xl + '</div>' +
    '<div class="lg"><span><b style="background:#0E8F63"></b>' + tt('au-dessus de la moyenne', 'فوق المعدّل') + '</span><span><b style="background:#F2A03A"></b>' + tt('en dessous', 'دون المعدّل') + '</span><span><b style="background:#E3E9F7"></b>' + tt('aucune étude', 'بلا دراسة') + '</span></div>' +
    '<div class="selinfo">' + esc(fmt(sel, { weekday: 'long', day: 'numeric', month: 'long' })) + ' · ' + fmtTotal(sm) + '</div></div>' +
    '<div class="sumrow" style="grid-template-columns:repeat(2,1fr)">' +
    q(tt('moyenne par jour étudié', 'المعدّل لكل يوم دراسة'), studied ? fmtTotal(avgS) : '—') +
    q(tt('jours étudiés', 'أيام الدراسة'), studied + ' / ' + n) +
    q(tt('meilleur jour', 'أفضل يوم'), best ? esc(fshort(best.d)) + '<small style="display:block;font-size:12px;font-weight:600;color:var(--muted)">' + fmtTotal(best.m) + '</small>' : '—') +
    q(tt('jour le plus faible', 'أضعف يوم'), worst && best && worst.d !== best.d ? esc(fshort(worst.d)) + '<small style="display:block;font-size:12px;font-weight:600;color:var(--muted)">' + fmtTotal(worst.m) + '</small>' : '—') + '</div>' +
    (bwName ? '<p class="sub" style="margin:-2px 4px 12px">' + tt('Jour de la semaine le plus productif en moyenne : ', 'أكثر أيام الأسبوع إنتاجية في المتوسط: ') + '<b style="text-transform:capitalize">' + esc(bwName) + '</b></p>' : '');
}
function renderAct() {
  $('tab-act').innerHTML = prodCard();
}
function noProgCard() { return '<section class="card pg emptyp" style="margin-top:20px"><p>' + tt('Aucun programme pour l’instant.', 'لا يوجد برنامج بعد.') + '</p><button class="btn pr" data-act="backup">' + tt('Importer ma sauvegarde', 'استيراد نسختي الاحتياطية') + '</button><button class="btn" data-act="sample">' + tt('Essayer avec un exemple', 'تجربة بمثال') + '</button></section>'; }

/* ================= rendu général ================= */
function applyLang() {
  var a = ar();
  document.documentElement.setAttribute('lang', a ? 'ar' : 'fr'); document.documentElement.setAttribute('dir', a ? 'rtl' : 'ltr');
  $('langLbl').textContent = a ? 'Français' : 'عربي';
  document.querySelectorAll('[data-t]').forEach(function (e) { var v = T[D.lang][e.getAttribute('data-t')]; if (v != null) e.textContent = v; });
  document.querySelectorAll('[data-t-aria]').forEach(function (e) { e.setAttribute('aria-label', T[D.lang][e.getAttribute('data-t-aria')] || ''); });
  $('menuNote').textContent = cloudNote(); $('menuBtns').innerHTML = '<button data-act="backup">' + tt('Sauvegarde (exporter / importer)', 'النسخ الاحتياطي (تصدير / استيراد)') + '</button>' + (cur() ? '<button data-act="offsheet">' + tt('Jours sans étude', 'أيام بلا دراسة') + '</button><button data-act="addles">' + tt('Ajouter une leçon', 'إضافة درس') + '</button>' : '') + '<button data-act="sample">' + tt('Charger l’exemple', 'تحميل المثال') + '</button>';
}
function render() {
  applyLang();
  ['home', 'plan', 'rev', 'act'].forEach(function (t) { $('tab-' + t).hidden = U.tab !== t; });
  document.querySelectorAll('#nav button').forEach(function (b) { b.classList.toggle('on', b.getAttribute('data-tab') === U.tab); });
  try {
    if (U.tab === 'home') { renderHome(); fitHome(); } else if (U.tab === 'plan') renderPlan(); else if (U.tab === 'rev') renderRev(); else renderAct();
  } catch (e) { toast('Erreur : ' + e.message); if (window.console) console.error(e); }
}
function toastUndo(m, label, fn) {
  var t = document.createElement('div'); t.className = 'toast'; t.appendChild(document.createTextNode(m));
  var b = document.createElement('button'); b.textContent = label; b.onclick = function () { fn(); t.remove(); }; t.appendChild(b);
  document.body.appendChild(t); setTimeout(function () { t.remove(); }, 8000);
}
function minListHtml(d) {
  var rows = myActs().filter(function (x) { return x.d === d && x.m > 0; });
  if (!rows.length) return '';
  return '<div style="margin:2px 0 10px"><div class="sub" style="margin-bottom:4px">' + tt('Déjà saisi ce jour-là', 'المُدخَل مسبقًا في هذا اليوم') + '</div>' + rows.map(function (x) { return '<div class="ar" style="display:flex;align-items:center;gap:8px;padding:6px 0;border-top:1px solid var(--bd)"><div style="flex:1;min-width:0" dir="auto">' + esc(fmtTotal(x.m) + ' · ' + actLabel(x, cur())) + '</div><button class="x" data-act="delmin" data-id="' + esc(x.id) + '" aria-label="x" style="width:28px;height:28px;border-radius:50%;background:#F1F3FA">×</button></div>'; }).join('') + '</div>';
}
function toast(m) { var t = document.createElement('div'); t.className = 'toast'; t.textContent = m; document.body.appendChild(t); setTimeout(function () { t.remove(); }, 2600); }
function sheet(html) { $('layer').innerHTML = '<div class="ov" data-act="close"><div class="sh" role="dialog">' + html + '</div></div>'; }
function closeSheet() { $('layer').innerHTML = ''; }

/* ================= fenêtres ================= */
function backupSheet() {
  var has = !!cur(), json = has ? exportData() : '';
  sheet('<h3>' + tt('Sauvegarde', 'النسخ الاحتياطي') + '</h3>' +
    (has ? '<p style="margin-bottom:6px"><b>' + tt('Exporter', 'تصدير') + '</b> — ' + tt('copiez ce texte et conservez-le (notes, e-mail). Il se réimporte ici et dans l’ancienne version.', 'انسخي هذا النص واحتفظي به (ملاحظات، بريد). يمكن استيراده هنا وفي النسخة القديمة.') + '</p><textarea id="expTxt" readonly>' + esc(json) + '</textarea><div class="row" style="display:flex;gap:8px;margin:8px 0 14px"><button class="btn sm" data-act="copyexp">' + tt('Copier', 'نسخ') + '</button></div>' : '') +
    '<p style="margin-bottom:6px"><b>' + tt('Importer', 'استيراد') + '</b> — ' + tt('collez la sauvegarde exportée depuis l’ancienne version, ou choisissez le fichier.', 'الصقي النسخة المصدّرة من الإصدار القديم، أو اختاري الملف.') + '</p>' +
    '<textarea id="impTxt" placeholder="{ &quot;app&quot;: &quot;studyflow&quot; … }"></textarea><input type="file" id="impFile" accept=".json,.txt,application/json,text/plain" style="margin:8px 0;max-width:100%">' +
    (has ? '<p class="sub">' + tt('Attention : l’import remplace les données actuelles de cette page.', 'تنبيه: الاستيراد يستبدل بيانات هذه الصفحة الحالية.') + '</p>' : '') +
    '<div class="row"><button class="ghost" data-act="close">' + tt('Fermer', 'إغلاق') + '</button><button class="big" data-act="doimport">' + tt('Importer', 'استيراد') + '</button></div>' +
    (has ? '<hr style="border:0;border-top:1px solid var(--bd);margin:16px 0 10px"><p style="margin-bottom:6px"><b>' + tt('Recommencer à zéro', 'البدء من الصفر') + '</b> — ' + tt('garde la liste et l’ordre des leçons, efface tout l’avancement.', 'يُبقي قائمة الدروس وترتيبها ويمسح كل التقدّم.') + '</p><button class="btn wide" data-act="resetask">' + tt('Recommencer à zéro…', 'البدء من الصفر…') + '</button>' : ''));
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
/* ---- projection : à quel rythme je finis ? ---- */
function paceInfo(p) {
  var box = $('pace'); if (!box) return;
  if (!p) { box.hidden = true; return; }
  var ls = allLessons(p).filter(function (l) { return l.s !== 'skip'; }), td = today(), done = ls.filter(function (l) { return l.s === 'done'; }), left = ls.length - done.length;
  var cls = 'pace', html = '';
  if (!ls.length) { box.hidden = true; return; }
  var ds = done.filter(function (l) { return isDate(l.d); }), first = ds.reduce(function (m, l) { return !m || l.d < m ? l.d : m; }, ''), rec = ds.filter(function (l) { var k = daysBetween(l.d, td); return k >= 0 && k <= 13; }).length;
  var span = first ? Math.min(14, daysBetween(first, td) + 1) : 0;
  if (!left) { html = tt('🎉 Toutes les leçons sont terminées.', '🎉 أنهيتِ كل الدروس.'); }
  else if (rec < 2 || span < 3) { cls += ' hint'; html = tt('📈 Après quelques jours d’étude, vous verrez ici la date prévue de fin de vos leçons à votre rythme réel.', '📈 بعد بضعة أيام من الدراسة سيظهر هنا تاريخ إنهاء دروسك حسب إيقاعك الفعلي.'); }
  else {
    var rate = rec / span, end = addDays(td, Math.ceil(left / rate)), pl = p.plan || {}, ex = pl.exam || p.target || '', le = ex ? addDays(ex, -7 * (pl.fin != null ? pl.fin : 6) - 1) : '', rt = (Math.round(rate * 10) / 10).toLocaleString(loc());
    var head = ar() ? ('بإيقاعك الحالي (' + rt + ' درس/يوم) تنهين الدروس يوم <b>' + esc(fdate(end)) + '</b>.') : ('À votre rythme actuel (' + rt + ' leçon/jour), vous finissez les leçons le <b>' + esc(fdate(end)) + '</b>.');
    var tail = '';
    if (le) {
      var diff = daysBetween(end, le);
      if (diff >= 0) tail = ar() ? (' ✅ قبل الموعد المقرر بـ ' + diff + ' يومًا.') : (' ✅ ' + diff + (diff > 1 ? ' jours' : ' jour') + ' avant la date prévue.');
      else if (end <= ex) { cls += ' warn'; tail = ar() ? (' ⚠️ بعد الموعد المقرر بـ ' + (-diff) + ' يومًا، لكن قبل الامتحان.') : (' ⚠️ ' + (-diff) + (-diff > 1 ? ' jours' : ' jour') + ' après la date prévue, mais avant l’examen.'); }
      else { cls += ' bad'; tail = ar() ? ' 🚨 بعد تاريخ الامتحان: ارفعي الإيقاع أو أعيدي الجدولة.' : ' 🚨 Après l’examen : augmentez le rythme ou replanifiez.'; }
    }
    html = head + tail;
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
  allLessons(p).forEach(function (l) { l.s = 'todo'; delete l.d; delete l.q; delete l.qd; delete l.qn; delete l.qh; delete l.qt; delete l.qp; delete l.rvAt; delete l.e; });
  var mine = {}; myActs().forEach(function (x) { mine[x.id] = 1; }); D.acts = D.acts.filter(function (x) { return !mine[x.id]; }); D.tasks = D.tasks.filter(function (x) { return !findLesson(p, x.les); }); delete p.plan;
  save(); render(); planSheet(p);
  toast(tt('Avancement effacé. Choisissez les paramètres du plan.', 'تم مسح التقدّم. اختاري إعدادات الخطة.'));
}
function planSheet(p) {
  var pr = planParams(p), wd = '';
  for (var i = -1; i < 7; i++) wd += '<option value="' + i + '"' + (pr.off === i ? ' selected' : '') + '>' + (i < 0 ? tt('Aucun', 'لا يوجد') : new Date(2024, 0, 7 + i).toLocaleDateString(ar() ? 'ar-DZ' : 'fr-FR', { weekday: 'long' })) + '</option>';
  sheet('<h3>' + tt('Paramètres du plan', 'إعدادات الخطة') + '</h3>' +
    '<label>' + tt('Début du plan', 'بداية الخطة') + '</label><input type="date" id="pStart" value="' + esc(pr.start) + '" min="' + esc(today()) + '"><div style="display:flex;gap:8px;margin:0 0 8px"><button class="btn sm" data-act="pstart" data-d="0">' + tt('Aujourd’hui', 'اليوم') + '</button><button class="btn sm" data-act="pstart" data-d="1">' + tt('Demain', 'غدًا') + '</button></div>' +
    '<label>' + tt('Date de l’examen', 'تاريخ الامتحان') + '</label><input type="date" id="pExam" value="' + esc(pr.exam) + '">' +
    '<label>' + tt('Semaines de révision finale', 'أسابيع المراجعة النهائية') + '</label><input type="text" inputmode="numeric" id="pFin" value="' + pr.fin + '">' +
    '<label>' + tt('Jour de repos', 'يوم الراحة') + '</label><select id="pOff">' + wd + '</select>' +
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
    tt('Leçons restantes', 'الدروس المتبقية') + ' : <b>' + g.n + '</b><br>' + tt('Jours d’étude', 'أيام الدراسة') + ' : <b>' + g.days + '</b><br>' + tt('≈ Leçons par jour', '≈ دروس في اليوم') + ' : <b>' + (Math.round(g.per * 10) / 10) + '</b><br>' + tt('Fin des leçons', 'نهاية الدروس') + ' : <b>' + esc(fdate(g.lastDay)) + '</b><br>' + tt('Révision finale', 'المراجعة النهائية') + ' : <b>' + esc(fdate(g.finStart)) + ' → ' + esc(fdate(o.exam)) + '</b><br>' + tt('Anciennes tâches remplacées', 'مهام قديمة ستُستبدل') + ' : <b>' + g.old + '</b>' +
    '</div>' + (g.per > 12 ? '<p class="red">' + tt('Attention : plus de 12 leçons par jour.', 'تنبيه: أكثر من 12 درسًا في اليوم.') + '</p>' : '') +
    '<p style="margin-bottom:4px"><b>' + tt('Ordre conservé.', 'الترتيب محفوظ.') + '</b> ' + tt('Les 5 premières leçons :', 'أول 5 دروس:') + '</p><div class="sum"><ol>' + five + '</ol></div>' +
    '<p class="sub">' + tt('Aucune leçon terminée, tâche manuelle ni historique n’est touché.', 'لا يُمسّ أي درس منجز ولا مهمة يدوية ولا السجل.') + '</p>' +
    '<div class="row"><button class="ghost" data-act="planparams">' + tt('Modifier', 'تعديل') + '</button><button class="big" data-act="planapply">' + tt('Appliquer', 'تطبيق') + '</button></div>');
}
function readPlanForm(p) {
  var exam = ($('pExam') || {}).value || '', fin = parseInt(($('pFin') || {}).value, 10), off = parseInt(($('pOff') || {}).value, 10), ord = ($('pOrd') || {}).value || (p.plan && p.plan.order) || 'prog';
  if (!isDate(exam) || exam <= today()) { toast(tt('Saisissez une date d’examen future.', 'اكتبي تاريخ امتحان في المستقبل.')); return null; }
  var st = ($('pStart') || {}).value || ''; if (!isDate(st) || st < today()) st = today();
  if (st >= exam) { toast(tt('Le début doit précéder l’examen.', 'يجب أن يسبق البدء الامتحان.')); return null; }
  return { exam: exam, start: st, fin: Math.max(0, Math.min(26, isFinite(fin) ? fin : 6)), off: isFinite(off) ? off : -1, order: ord };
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

/* ================= événements ================= */
document.addEventListener('input', function (e) { if (e.target && e.target.id === 'planQ') planSearch(); });
document.addEventListener('input', function (e) { if (e.target && e.target.id === 'alS') { ANCH = ''; var c = $('alC'); if (c) c.textContent = ''; alSearch(); } });
document.addEventListener('change', function (e) { if (e.target && e.target.id === 'minD') { var ml = $('minList'), dv = e.target.value; if (ml) ml.innerHTML = isDate(dv) ? minListHtml(dv) : ''; } });
document.addEventListener('click', function (e) {
  var el = e.target.closest('[data-act]'), menu = $('menu');
  if (!el) { if (!e.target.closest('#menu')) menu.hidden = true; return; }
  var a = el.getAttribute('data-act'), id = el.getAttribute('data-id'), p = cur();
  if (a === 'celclose') { var cx = $('cel'); if (cx) cx.remove(); return; }
  if (a === 'close') { if (el.classList.contains('ov') && e.target !== el) return; closeSheet(); return; }
  if (a !== 'menu') menu.hidden = true;
  if (a === 'lang') { D.lang = ar() ? 'fr' : 'ar'; save(); render(); }
  else if (a === 'menu') { menu.hidden = !menu.hidden; }
  else if (a === 'quote') { D.q = (D.q + 1) % QUOTES.length; save(); render(); }
  else if (a === 'study') toggleStudy(id);
  else if (a === 'les') lesSheet(id);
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
  else if (a === 'revise') toggleRev(id);
  else if (a === 'task') toggleTask(id);
  else if (a === 'tab') { U.tab = el.getAttribute('data-tab'); render(); window.scrollTo(0, 0); }
  else if (a === 'late' && p && !lateLessons(p).length) { var sqq = $('secQcm'); if (sqq) sqq.scrollIntoView({ behavior: 'smooth', block: 'center' }); }
  else if (a === 'late' || a === 'replan') { if (!p) return; if (!p.plan || !planParams(p).exam) planSheet(p); else planPreview(p, planParams(p)); }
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
  else if (a === 'copyexp') { var t = $('expTxt'); if (t) { D.bk = today(); save(); var bb = $('bkBanner'); if (bb) bb.hidden = true; t.focus(); t.select(); try { navigator.clipboard.writeText(t.value).then(function () { toast(tt('Copié', 'تم النسخ')); }, function () { toast(tt('Sélectionné : copiez manuellement.', 'تم التحديد: انسخي يدويًا.')); }); } catch (x) { toast(tt('Sélectionné : copiez manuellement.', 'تم التحديد: انسخي يدويًا.')); } } }
  else if (a === 'doimport') { var raw = ($('impTxt') || {}).value || ''; var r = importData(raw.trim()); if (!r) toast(tt('Fichier non reconnu.', 'ملف غير معروف.')); else { U.tab = 'home'; closeSheet(); render(); toast(tt(r.lessons + ' leçons importées', r.lessons + ' درسًا مستوردًا')); } }
  else if (a === 'sample') { if (cur() && !confirmSample()) return; loadSample(); U.tab = 'home'; closeSheet(); render(); toast(tt('Exemple chargé', 'تم تحميل المثال')); }
  else if (a === 'pm') { U.pm = el.getAttribute('data-v'); render(); }
  else if (a === 'wk') { U.pw = addDays(U.pw || mondayOf(today()), 7 * parseInt(el.getAttribute('data-v'), 10)); render(); }
  else if (a === 'mn') { var f = new Date((U.pmo || today().slice(0, 7) + '-01') + 'T12:00:00'); f.setMonth(f.getMonth() + parseInt(el.getAttribute('data-v'), 10)); U.pmo = dstr(f).slice(0, 7) + '-01'; U.sel = ''; render(); }
  else if (a === 'md') { U.sel = el.getAttribute('data-d'); render(); }
  else if (a === 'flag') { var ff = findLesson(p, id); if (ff) { if (ff.l.rv) delete ff.l.rv; else ff.l.rv = 1; save(); render(); } }
  else if (a === 'rvmove') rvMoveSheet(id);
  else if (a === 'rvchip') { var rd = $('rvD'); if (rd) rd.value = addDays(today(), +el.getAttribute('data-d')); }
  else if (a === 'rvsave') { var rv = ($('rvD') || {}).value, ff2 = findLesson(p, id); if (ff2 && isDate(rv) && rv >= today()) { ff2.l.rvAt = rv; save(); closeSheet(); render(); toast(tt('Révision déplacée au ' + fdate(rv), 'نُقلت المراجعة إلى ' + fdate(rv))); } else toast(tt('Choisissez une date valide.', 'اختاري تاريخًا صالحًا.')); }
  else if (a === 'rvclr') { var ff3 = findLesson(p, id); if (ff3) { delete ff3.l.rvAt; save(); closeSheet(); render(); toast(tt('Date d’origine rétablie', 'عاد الموعد الأصلي')); } }
  else if (a === 'spread') spreadSheet();
  else if (a === 'spreadok') { if (SP && p) { SP.forEach(function (x) { x.l.rvAt = x.day; }); var nsp = SP.length; SP = null; save(); closeSheet(); render(); toast(tt(nsp + ' révisions réparties', 'وُزّعت ' + nsp + ' مراجعة')); } }
  else if (a === 'wgedit') goalSheet();
  else if (a === 'wgchip') { var wi = $('wgIn'); if (wi) wi.value = el.getAttribute('data-m'); }
  else if (a === 'wgauto') { if (p) { delete p.wga; save(); closeSheet(); render(); toast(tt('L’objectif suit maintenant le plan', 'صار الهدف يتبع الخطة تلقائيًا')); } }
  else if (a === 'wgsave') { var wv = parseInt(($('wgIn') || {}).value, 10); if (p) { p.wg = isFinite(wv) && wv > 0 ? Math.min(200, wv) : 0; p.wga = 0; save(); closeSheet(); render(); } }
  else if (a === 'gotoles') { var gd = el.getAttribute('data-d'); if (gd) { U.pw = mondayOf(gd); U.pmo = gd.slice(0, 7) + '-01'; U.pm = 'w'; render(); window.scrollTo(0, 0); } }
  else if (a === 'offsheet') offSheet();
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
window.__sf = { revByDay: revByDay, celebrate: celebrate, studyStreak: studyStreak, D: D, importData: importData, exportData: exportData, remaining: remaining, lateLessons: lateLessons, genPlan: genPlan };
load(); render(); cloudInit();
document.addEventListener('visibilitychange', function () { if (document.hidden && CL.ok && CL.dirty) { clearTimeout(CL.timer); cloudPush(); } });
})();
