/* অ্যাপ: সূচি (মেট্রো লাইন), হোম, পড়ার পাতা, প্র্যাকটিস ও ফলাফল */
(function () {
  "use strict";
  var U = window.U, R = window.R, $ = U.$, bn = U.bn, esc = U.esc;
  var IDX = window.BCS_INDEX || { groups: [], topics: [], subtopics: [], files: [], v: '1' };

  /* ---------- কনটেন্ট ---------- */
  var G = IDX.groups.slice().sort(U.by('order', 'name'));
  var T = IDX.topics.slice();
  var SUBS = IDX.subtopics.slice();
  var byId = {}, topicOf = {}, groupOf = {};
  T.forEach(function (t) { topicOf[t.id] = t; });
  G.forEach(function (g) { groupOf[g.id] = g; });
  SUBS.forEach(function (s) { byId[s.id] = s; });
  function topicsOf(gid) { return T.filter(function (t) { return t.groupId === gid; }).sort(U.by('order', 'name')); }
  function subsOf(tid) { return SUBS.filter(function (s) { return s.topicId === tid; }).sort(U.by('order', 'name')); }
  var ORDER = [];
  G.forEach(function (g) { topicsOf(g.id).forEach(function (t) { subsOf(t.id).forEach(function (s) { ORDER.push(s.id); }); }); });
  var hashMap = {}; SUBS.forEach(function (s) { hashMap[U.toHash(s.id)] = s.id; });
  /* একসঙ্গে করা সাবটপিক: পুরোনো লিংক ও অগ্রগতি নতুন নোটে যায় */
  var ALIAS = (window.BCS_INDEX && BCS_INDEX.alias) || {}, AGRP = {};
  for (var ak in ALIAS) { hashMap[U.toHash(ak)] = ALIAS[ak]; (AGRP[ALIAS[ak]] = AGRP[ALIAS[ak]] || [ALIAS[ak]]).push(ak); }
  function fixP(d) {
    if (!d || d.mg1) return d; d.mg1 = 1; d.done = d.done || {}; d.seen = d.seen || {}; d.res = d.res || {};
    for (var id in AGRP) {
      var ids = AGRP[id], all = true, any = false, R = null;
      ids.forEach(function (x) { if (!d.done[x]) all = false; if (d.done[x] || d.seen[x]) any = true; var r = d.res[x]; if (r) { R = R || { ok: 0, wrong: 0, tot: 0, at: 0 }; R.ok += r.ok || 0; R.wrong += r.wrong || 0; R.tot += r.tot || 0; R.at = Math.max(R.at, r.at || 0); } });
      ids.forEach(function (x) { delete d.done[x]; delete d.seen[x]; delete d.res[x]; });
      if (all) d.done[id] = 1; if (any) d.seen[id] = 1; if (R) d.res[id] = R;
    }
    if (ALIAS[d.last]) d.last = ALIAS[d.last]; return d;
  }

  var FILES = {}; (IDX.files || []).forEach(function (f) { FILES[f] = 1; });
  var BODY = {}, LOADED = {}, LOADING = {};
  window.BCSDATA = window.BCSDATA || {};
  function loadTopic(tid) {
    if (LOADED[tid] || !FILES[tid]) return Promise.resolve();
    if (LOADING[tid]) return LOADING[tid];
    LOADING[tid] = new Promise(function (res, rej) {
      var sc = document.createElement('script');
      sc.src = 'data/' + tid + '.js?v=' + encodeURIComponent(IDX.v || '1');
      sc.onload = function () { var d = window.BCSDATA[tid] || {}, k; for (k in d) BODY[k] = d[k]; LOADED[tid] = 1; res(); };
      sc.onerror = function () { delete LOADING[tid]; sc.remove(); rej(new Error('load')); };
      document.head.appendChild(sc);
    });
    return LOADING[tid];
  }

  /* ---------- বিষয়ের রং ও চিহ্ন ---------- */
  var MARK = { g_nsi: 'NSI', g_iba: 'IBA', g_past: 'প্র', g_bd: 'বা', g_intl: 'আ', g_geo: 'ভূ', g_bank: '৳', g_sci: 'বি', g_eng: 'En', g_bangla: 'অ', g_math: 'গ', g_ethics: 'নৈ', g_law: 'আই', g_current: 'সা', g_sports: 'খে' };
  /* প্রতিটি বিষয়ের নিজের রঙের জগৎ: [পটভূমি, লেখা, ভরাট বৃত্ত, সাদার ওপর অ্যাকসেন্ট] */
  var PAL = { g_past: ['#0E5FD8', '#FFFFFF', '#FFD84A', '#0E5FD8'], g_nsi: ['#1B1F23', '#FFFFFF', '#FF5C8A', '#2B3238'], g_bd: ['#00805E', '#FFFFFF', '#FF6B62', '#00704F'], g_intl: ['#0A7FA8', '#FFFFFF', '#FFE08A', '#08688A'],
    g_geo: ['#9BE3D3', '#07302A', '#07302A', '#0B6B63'], g_bank: ['#FFD84A', '#1B1A05', '#1B1A05', '#8A6400'], g_iba: ['#12405E', '#FFFFFF', '#6FE0C8', '#12405E'], g_sci: ['#D1401A', '#FFFFFF', '#FFE08A', '#B93312'],
    g_eng: ['#C81E5E', '#FFFFFF', '#FFD3E2', '#C81E5E'], g_bangla: ['#8F1027', '#FFFFFF', '#FFD84A', '#8F1027'], g_math: ['#FFB3CC', '#4A0822', '#C81E5E', '#A81650'], g_ethics: ['#CBE6F8', '#0B2C44', '#0E5FD8', '#0B5FA0'],
    g_law: ['#3A2417', '#FFFFFF', '#F2B705', '#6B3F22'], g_current: ['#FF7A45', '#2B0E02', '#2B0E02', '#B9440F'], g_sports: ['#C6EA5A', '#1E2A04', '#1E2A04', '#4E6B0A'] };
  function pal(gid) { var p = PAL[gid] || PAL.g_past; return '--cb:' + p[0] + ';--ci:' + p[1] + ';--cf:' + p[2] + ';--cg:' + (lum(p[2]) > .32 ? '#053B33' : '#FFFFFF') + ';--ca:' + p[3]; }
  function lum(h) { var n = parseInt(h.slice(1), 16), f = function (v) { v /= 255; return v <= .03928 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4); }; return .2126 * f(n >> 16) + .7152 * f(n >> 8 & 255) + .0722 * f(n & 255); }
  function gHash(gid) { return '#' + U.toHash(gid); }
  function gIdx(gid) { for (var i = 0; i < G.length; i++) if (G[i].id === gid) return i; return 0; }
  function gMark(g) { return MARK[g.id] || String(g.name || '?').slice(0, 1); }

  /* ---------- অগ্রগতি (এই ব্রাউজারে) ---------- */
  /* ---------- প্রোফাইল: নাম দিয়ে ঢোকা; অগ্রগতি নাম অনুযায়ী এই ব্রাউজারে + ডেটাবেসে ---------- */
  function hashId(str) { var h = 5381, h2 = 52711; for (var i = 0; i < str.length; i++) { var c = str.charCodeAt(i); h = (h * 33) ^ c; h2 = (h2 * 31) ^ c; } return 'p_' + (h >>> 0).toString(36) + (h2 >>> 0).toString(36); }
  function blankP() { return { done: {}, seen: {}, res: {}, last: '', upd: 0, exams: [], st: {}, mg1: 0 }; }
  var ME = U.store.get('bcsn-profile', null), P = blankP(), pdb = null, saveT = null;
  function loadLocal() {
    P = blankP(); if (!ME || ME.admin) return;
    var d = U.store.get('bcsn-p-' + ME.id, null);
    if (!d && !U.store.get('bcsn-migrated', 0)) { /* আগের (নামহীন) অগ্রগতি প্রথম প্রোফাইলে নিয়ে আসা */
      d = { done: U.store.get('bcsn-done', {}), seen: U.store.get('bcsn-seen', {}), res: U.store.get('bcsn-res', {}), last: U.store.get('bcsn-last', ''), upd: 1 };
      U.store.set('bcsn-migrated', 1);
    }
    fixP(d); if (d) for (var k in P) if (d[k] != null) P[k] = d[k]; P.mg1 = 1;
  }
  function mergeP(r) {
    if (!r) return false; fixP(r);
    var ch = false, k;
    ['done', 'seen'].forEach(function (f) { for (k in (r[f] || {})) if (!P[f][k]) { P[f][k] = 1; ch = true; } });
    for (k in (r.res || {})) { var a = P.res[k], b = r.res[k]; if (!a || (b.at || 0) > (a.at || 0)) { P.res[k] = b; ch = true; } }
    if (r.exams && r.exams.length) { var seenAt = {}; (P.exams || []).forEach(function (e) { seenAt[e.at] = e; }); r.exams.forEach(function (e) { if (!seenAt[e.at]) { (P.exams = P.exams || []).push(e); ch = true; } else if (e.d && !seenAt[e.at].d) { seenAt[e.at].d = e.d; ch = true; } }); P.exams.sort(function (a, b) { return b.at - a.at; }); }
    for (k in (r.st || {})) { var x = P.st[k], y = r.st[k], al = (x && x.all) || y.all ? 1 : 0; if (!x || (y.at || 0) > (x.at || 0)) { P.st[k] = y; ch = true; } P.st[k].all = al; }
    if ((r.upd || 0) > (P.upd || 0) && r.last && r.last !== P.last) { P.last = r.last; ch = true; }
    return ch;
  }
  function save() {
    if (!ME || ME.admin) return;
    P.upd = Date.now(); U.store.set('bcsn-p-' + ME.id, P);
    if (!pdb) return;
    clearTimeout(saveT);
    saveT = setTimeout(function () {
      try { pdb.doc('profiles/' + ME.id).set({ name: ME.name, done: P.done, seen: P.seen, res: P.res, last: P.last, upd: P.upd, exams: P.exams || [], st: P.st, mg1: 1 }).catch(function () {}); } catch (e) {}
    }, 1500);
  }
  function loadRemote() {
    if (!pdb || !ME || ME.admin) return;
    var id = ME.id, tm = setTimeout(function () { tm = null; }, 10000);
    try {
      pdb.doc('profiles/' + id).get().then(function (snap) {
        if (!tm || !ME || ME.id !== id) return; clearTimeout(tm);
        var r = snap && (typeof snap.data === 'function' ? snap.data() : snap);
        if (r && mergeP(r)) { U.store.set('bcsn-p-' + id, P); route(); U.toast('আপনার আগের অগ্রগতি ফিরিয়ে আনা হয়েছে'); }
        save();
      }, function () { if (tm) clearTimeout(tm); });
    } catch (e) {}
  }
  function login(name) {
    name = String(name || '').replace(/\s+/g, ' ').trim().slice(0, 40); if (!name) return false;
    ME = { id: hashId(name.toLowerCase()), name: name }; U.store.set('bcsn-profile', ME);
    var known = U.store.get('bcsn-known', []); if (known.indexOf(name) < 0) { known.unshift(name); U.store.set('bcsn-known', known.slice(0, 6)); }
    loadLocal(); loadEx(); loadRemote(); return true;
  }
  loadLocal();
  if (window.claude && claude.use) claude.use('db').then(function (db) { if (!db) return; pdb = db; loadRemote(); }, function () {});
  function status(sid) {
    if (P.done[sid]) return 'done';
    if (level(sid) === 'w') return 'weak';
    if (P.seen[sid]) return 'part';
    return 'none';
  }

  /* ---------- সাবটপিকের দখল: শক্তিশালী · মাঝারি · দুর্বল ----------
     P.st[sid] = { n: মোট প্রশ্ন, c: টেস্টে এসেছে, r: শেষবার সঠিক, all: সব প্রশ্ন টেস্টে এসে গেছে } */
  var LV = { s: ['শক্তিশালী', 3], a: ['মাঝারি', 2], w: ['দুর্বল', 1] };
  function lvOf(pc) { return pc >= 80 ? 's' : pc >= 50 ? 'a' : 'w'; }
  /* কমপক্ষে ৫টি প্রশ্ন না দেখে রায় দেওয়া হয় না */
  function grasp(sid) {
    var t = P.st[sid], r = P.res[sid];
    if (t && t.c && t.c >= Math.min(5, t.n)) return { ok: t.r, n: t.c, pc: Math.round(t.r / t.c * 100), test: true };
    if (r && r.ok + r.wrong > 0 && r.ok + r.wrong >= Math.min(5, r.tot || 5)) return { ok: r.ok, n: r.ok + r.wrong, pc: Math.round(r.ok / (r.ok + r.wrong) * 100), test: false };
    return null;
  }
  function level(sid) { var g = grasp(sid); return g ? lvOf(g.pc) : ''; }
  function complete(sid) { return !!(P.done[sid] && P.st[sid] && P.st[sid].all); }
  function lvDots(l) { var h = ''; for (var i = 0; i < 3; i++) h += '<u' + (i < LV[l][1] ? ' class="f"' : '') + '></u>'; return '<span class="lvd" aria-hidden="true">' + h + '</span>'; }
  function lvTag(l) { return '<span class="lvt lv-' + l + '">' + lvDots(l) + LV[l][0] + '</span>'; }
  var TICK2 = '<svg class="tk2" viewBox="0 0 20 14" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M1.5 7.5l4 4L13 3"/><path d="M9 10.7l.8.8L18.5 3"/></svg>';

  /* ---------- অবস্থা ---------- */
  var S = { topen: {}, view: 'home', sel: null, q: '', filter: 0, open: {}, mode: 'read', ans: {}, peek: {}, subset: null, start: 0, mapF: 0 };
  var FILT = [['সব', null], ['চলমান', 'part'], ['বাকি', 'none'], ['দুর্বল', 'weak']];

  /* ---------- সাইডবার ---------- */
  function ring(p, size, stroke, label) {
    var r = (size - stroke) / 2, c = 2 * Math.PI * r, d = (p * c).toFixed(1);
    return '<svg class="ring" width="' + size + '" height="' + size + '" viewBox="0 0 ' + size + ' ' + size + '" role="img" aria-label="' + esc(label) + '">'
      + '<circle cx="' + size / 2 + '" cy="' + size / 2 + '" r="' + r + '" fill="none" class="rt" stroke-width="' + stroke + '"/>'
      + '<circle cx="' + size / 2 + '" cy="' + size / 2 + '" r="' + r + '" fill="none" class="rv" stroke-width="' + stroke + '"' + (p > 0 ? ' stroke-linecap="round"' : '') + ' stroke-dasharray="' + d + ' ' + c.toFixed(1) + '" transform="rotate(-90 ' + size / 2 + ' ' + size / 2 + ')"/></svg>';
  }
  var ICON = {
    done: '<svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true"><circle cx="8" cy="8" r="7" class="i-done"/><path d="M5 8.3l2 2 4-4.3" fill="none" stroke="#fff" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    part: '<svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true"><circle cx="8" cy="8" r="6.5" fill="none" class="i-part" stroke-width="1.6"/><path d="M8 1.5a6.5 6.5 0 0 1 0 13z" class="i-partf"/></svg>',
    weak: '<svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true"><circle cx="8" cy="8" r="7" class="i-weak"/><path d="M8 4.5v4M8 11.2h.01" stroke="#fff" stroke-width="1.9" stroke-linecap="round"/></svg>',
    none: '<svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true"><circle cx="8" cy="8" r="6.5" fill="none" class="i-none" stroke-width="1.6"/></svg>'
  };

  function renderMe() {
    var n = 0; ORDER.forEach(function (id) { if (P.done[id]) n++; });
    var p = ORDER.length ? n / ORDER.length : 0;
    if (ME && ME.admin) { $('me').innerHTML = '<a class="mlog" href="#admin"><span class="mav">অ</span><span class="mt"><b>অ্যাডমিন</b><small>সব ইউজারের অগ্রগতি দেখুন</small></span></a>'; return; }
    if (!ME) { $('me').innerHTML = '<a class="mlog" href="#profile"><span class="mav">?</span><span class="mt"><b>নাম দিয়ে ঢুকুন</b><small>অগ্রগতি জমা রাখতে</small></span></a>'; return; }
    $('me').innerHTML = '<a class="mlog" href="#profile" title="আমার প্রোফাইল">' + ring(p, 52, 6, bn(Math.round(p * 100)) + '% সম্পন্ন')
      + '<span class="mt"><b>' + esc(ME.name) + '</b><small>' + bn(n) + '/' + bn(ORDER.length) + ' সাবটপিক শেষ · প্রোফাইল</small></span><span class="pct">' + bn(Math.round(p * 100)) + '%</span></a>';
  }
  function renderFilt() {
    $('filt').innerHTML = FILT.map(function (f, i) {
      return '<button type="button" data-f="' + i + '" aria-pressed="' + (S.filter === i) + '">' + f[0] + '</button>';
    }).join('');
  }
  function renderTree() {
    var q = S.q.trim().toLowerCase(), want = FILT[S.filter][1], html = '', shown = 0;
    G.forEach(function (g) {
      var gi = gIdx(g.id), tps = topicsOf(g.id), all = 0, dn = 0, tHtml = '';
      tps.forEach(function (t) {
        var ss = subsOf(t.id), tdn = 0, tpart = false;
        ss.forEach(function (s) { all++; var st = status(s.id); if (st === 'done') { dn++; tdn++; } else if (st !== 'none') tpart = true; });
        var vis = ss.filter(function (s) {
          if (want && (want === 'weak' ? level(s.id) !== 'w' : status(s.id) !== want)) return false;
          if (!q) return true;
          return (s.name || '').toLowerCase().indexOf(q) > -1 || (t.name || '').toLowerCase().indexOf(q) > -1 || (g.name || '').toLowerCase().indexOf(q) > -1;
        });
        if (!vis.length) return;
        shown += vis.length;
        var node = tdn === ss.length ? 'full' : (tdn || tpart) ? 'some' : 'zero';
        var has = S.view !== 'home' && ss.some(function (s) { return s.id === S.sel; });
        var to = q || want ? true : S.topen[t.id] === undefined ? has || tps.length === 1 : S.topen[t.id];
        tHtml += '<div class="tp' + (to ? ' on' : '') + (has ? ' has' : '') + '"><span class="node ' + node + '" aria-hidden="true">' + (node === 'full' ? '✓' : '') + '</span>'
          + '<button type="button" class="tph" data-t="' + esc(t.id) + '" aria-expanded="' + !!to + '"><span>' + esc(t.name) + '</span><span class="tc' + (node === 'full' ? ' ok' : '') + '">' + bn(tdn) + '/' + bn(ss.length) + '</span></button>'
          + (!to ? '' : '<div class="subs">' + vis.map(function (s) {
            var st = status(s.id), cur = S.sel === s.id && S.view !== 'home', lv = level(s.id), fin = complete(s.id);
            return '<a class="sub ' + st + (fin ? ' fin' : '') + (lv ? ' lv-' + lv : '') + (cur ? ' cur' : '') + '" href="#' + U.toHash(s.id) + '"' + (cur ? ' aria-current="page"' : '') + '>'
              + (fin ? '<span class="fseal" title="পড়া ও সব টেস্ট শেষ">' + TICK2 + '</span>' : ICON[st]) + '<span class="sn">' + esc(s.name) + (s.hot === 2 ? '<span class="hs" title="সবচেয়ে বেশি আসে">★</span>' : '') + '</span><span class="badge' + (lv ? ' lvb' : '') + '">' + (lv ? LV[lv][0] : bn(s.nq || 0)) + '</span></a>';
          }).join('') + '</div>') + '</div>';
      });
      if (!tHtml) return;
      var open = q || want ? true : !!S.open[g.id];
      var p = all ? dn / all : 0;
      html += '<div class="grp c' + (gi % 6) + (open ? ' open' : '') + '">'
        + '<button type="button" class="gh" data-g="' + esc(g.id) + '" aria-expanded="' + open + '">'
        + '<span class="gm">' + esc(gMark(g)) + '</span>'
        + '<span class="gn"><b>' + esc(g.name) + '</b><small>' + bn(tps.length) + ' টপিক</small></span>'
        + '<span class="gr">' + ring(p, 34, 4, bn(Math.round(p * 100)) + '% সম্পন্ন') + '<i>' + bn(Math.round(p * 100)) + '%</i></span></button>'
        + (open ? '<div class="line">' + tHtml + '</div>' : '') + '</div>';
    });
    $('tree').innerHTML = html || '<p class="empty">কিছু পাওয়া যায়নি।</p>';
    var nq = 0; SUBS.forEach(function (s) { nq += s.nq || 0; });
    $('count').textContent = bn(G.length) + ' বিষয় · ' + bn(T.length) + ' টপিক · ' + bn(SUBS.length) + ' সাবটপিক · ' + bn(nq.toLocaleString('en-IN')) + ' প্রশ্ন';
  }

  /* ---------- হোম ---------- */
  function renderHome() {
    var n = 0, nq = 0; ORDER.forEach(function (id) { if (P.done[id]) n++; });
    SUBS.forEach(function (s) { nq += s.nq || 0; });
    var p = ORDER.length ? n / ORDER.length : 0;
    var last = byId[P.last] || byId[ORDER[0]];
    var lt = last && topicOf[last.topicId], lg = lt && groupOf[lt.groupId];
    var weak = ORDER.filter(function (id) { return level(id) === 'w'; }).slice(0, 4);
    var np = SUBS.filter(function (s) { return s.paper || s.topicId === 't_past_bcs'; }).length;
    var fs = function (tid) { var a = subsOf(tid); return a.length ? '#' + U.toHash(a[0].id) : '#home'; };
    var pcT = bn(Math.round(p * 100)) + '%';
    var h = '<div class="home"><section class="hero2"><div class="omrf" data-omr aria-hidden="true"></div><div class="h2in">'
      + '<h1>' + (ME ? '<span class="nm">' + esc(ME.name) + ',</span>আজ কোন বৃত্তটা ভরাট হবে?' : 'আজ কোন বৃত্তটা ভরাট হবে?') + '</h1>'
      + '<p class="h2s"><b>' + bn(nq.toLocaleString('en-IN')) + '</b> প্রশ্ন, <b>' + bn(np) + '</b>টি আসল প্রশ্নপত্র আর <b>' + bn(SUBS.length) + '</b>টি সাবটপিকের নোট। বিসিএস, ব্যাংক ও NSI এক জায়গায়।</p>'
      + '<button type="button" class="h2f" data-find><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="6.5"/><path d="M16 16l4.5 4.5"/></svg><span>কোন টপিক পড়বেন? খুঁজুন</span></button>'
      + '<div class="h2a">' + (last ? '<a class="h2go" href="#' + U.toHash(last.id) + '"><span><small>' + (P.last ? 'যেখানে ছিলেন' : 'এখান থেকে শুরু করুন') + '</small><b>' + esc(last.name) + '</b></span><i aria-hidden="true">→</i></a>' : '')
      + '<a class="h2pr" href="#profile">' + ring(p, 54, 6, pcT + ' সম্পন্ন') + '<span><b>' + pcT + '</b><small>' + bn(n) + '/' + bn(ORDER.length) + ' শেষ</small></span></a></div></div></section>';
    h += '<section class="duo"><div class="daily" id="daily"></div><nav class="quick" aria-label="দ্রুত প্রবেশ">'
      + '<a class="qk k-ex" href="#exam"><b>মডেল টেস্ট</b><small>প্রশ্নের নিচেই অপশন, ঘড়ি ধরে</small><span class="qk-o" aria-hidden="true"><u></u><u class="f"></u><u></u><u></u></span></a>'
      + '<a class="qk k-nsi" href="#g-nsi"><b>NSI AD</b><small>২২টি বিগত প্রশ্নপত্র ও কৌশল</small></a>'
      + '<a class="qk k-ms" href="' + fs('t_mshort') + '" data-gopen="g_math"><b>গণিত শর্টকাট</b><small>২০ অধ্যায়, ধাপে ধাপে</small></a>'
      + '<a class="qk k-es" href="' + fs('t_eshort') + '" data-gopen="g_eng"><b>English শর্টকাট</b><small>Tense থেকে Literature</small></a>'
      + '<a class="qk k-psc" href="' + fs('t_psc11') + '" data-gopen="g_bangla"><b>পিএসসির ১১ জন</b><small>বিদ্যাসাগর থেকে ফররুখ, সব একসঙ্গে</small></a>'
      + '<a class="qk k-chr" href="' + fs('t_chars') + '" data-gopen="g_bangla"><b>সাহিত্যের চরিত্র</b><small>উপন্যাস, নাটক, মহাকাব্য</small></a></nav></section>';
    h += '<a class="sp-ban" href="#bcs52"><span><small>বিজ্ঞপ্তি হয়েছে ২৯ ডিসেম্বর</small><b>৫২তম বিশেষ বিসিএস</b><span>৫ বিষয়, ১৫০ প্রশ্ন, ৯০ মিনিট। ২০টি মডেল টেস্ট</span></span><i aria-hidden="true">→</i></a>';
    if (weak.length) {
      h += '<section class="weakbox"><h2>আবার দেখা দরকার</h2><div class="wl">' + weak.map(function (id) {
        var s = byId[id], r = grasp(id);
        return '<a href="#' + U.toHash(id) + '"><b>' + esc(s.name) + '</b><small>শেষবার ' + bn(r.ok) + '/' + bn(r.n) + ' সঠিক</small></a>';
      }).join('') + '</div></section>';
    }
    h += '<h2 class="h2">বিষয় বেছে নিন</h2><div class="mosaic">' + G.map(function (g) {
      var all = 0, dn = 0, q = 0;
      topicsOf(g.id).forEach(function (t) { subsOf(t.id).forEach(function (s) { all++; q += s.nq || 0; if (P.done[s.id]) dn++; }); });
      var row = ''; for (var k = 0; k < 10; k++) row += '<u' + (all && k < Math.round(dn / all * 10) ? ' class="f"' : '') + '></u>';
      return '<a class="mz" style="' + pal(g.id) + '" href="' + gHash(g.id) + '"><span class="mz-g" aria-hidden="true">' + esc(gMark(g)) + '</span><b>' + esc(g.name) + '</b><small>' + bn(q.toLocaleString('en-IN')) + ' প্রশ্ন</small><span class="mz-p" role="img" aria-label="' + bn(all ? Math.round(dn / all * 100) : 0) + '% শেষ">' + row + '</span></a>';
    }).join('') + '</div>';
    h += '<a class="mapcard" href="#map"><span class="mi" aria-hidden="true">🗺️</span><span><b>বিশ্ব মানচিত্র</b><small>দেশ-রাজধানী, সাগর, প্রণালী, নদী ও পর্বত; চাপ দিলেই তথ্য</small></span><span class="go">দেখুন →</span></a><div class="mapmore">' + window.SMAP.link('s_rivmap_01') + window.SMAP.link('s_civmap_01') + '</div>'
      + '<p class="fine">' + (ME ? 'অগ্রগতি “' + esc(ME.name) + '” নামে জমা থাকে' + (window.claude ? '। অন্য ডিভাইসে একই নাম দিয়ে ঢুকলে ফিরে পাবেন।' : ' (এই ব্রাউজারে)।') : '') + '</p></div>';
    $('main').innerHTML = h;
    if (window.OMRF) window.OMRF.mount($('main').querySelector('[data-omr]'));
    renderDaily();
  }

  /* কোন সাবটপিক পরীক্ষায় বেশি আসে (index.js-এর px/pb/hot) */
  function hotTag(s) {
    return s.hot ? '<em class="hot' + s.hot + '">' + (s.hot === 2 ? '★ সবচেয়ে বেশি আসে' : 'বেশি আসে') + ' · ' + bn(s.px) + ' বার</em>' : '';
  }
  function topHot(tps) {
    var a = []; tps.forEach(function (t) { subsOf(t.id).forEach(function (s) { if (s.hot) a.push(s); }); });
    a.sort(function (x, y) { return y.px - x.px; }); a = a.slice(0, 6); if (a.length < 3) return '';
    return '<section class="topx"><h2>আগে এগুলো পড়ুন</h2><p>বিগত পরীক্ষায় সবচেয়ে বেশি প্রশ্ন এসেছে এই সাবটপিকগুলো থেকে।</p><ol>' + a.map(function (s) {
      return '<li><a href="#' + U.toHash(s.id) + '"><b>' + esc(s.name) + '</b><span class="tx-b" aria-hidden="true"><i style="width:' + Math.max(8, Math.round(s.px / a[0].px * 100)) + '%"></i></span><small>' + bn(s.px) + ' বার এসেছে' + (s.pb ? ', বিসিএসে ' + bn(s.pb) : '') + '</small></a></li>';
    }).join('') + '</ol></section>';
  }

  function topLast(tid) { var e = tests().filter(function (x) { return x.top === tid; }).sort(function (a, b) { return b.at - a.at; })[0]; return e ? '<small>শেষ ফল ' + bn(pcOf(e)) + '%</small>' : ''; }
  /* ---------- বিষয়ের নিজের পাতা ---------- */
  function renderSubject() {
    var g = groupOf[S.gid]; if (!g) return renderHome();
    var tps = topicsOf(g.id), all = 0, dn = 0, q = 0, next = null, first = null;
    tps.forEach(function (t) { subsOf(t.id).forEach(function (s) { all++; q += s.nq || 0; if (P.done[s.id]) dn++; else if (!next) next = s; if (!first) first = s; }); });
    var last = byId[P.last], lt = last && topicOf[last.topicId]; if (last && lt && lt.groupId === g.id && !P.done[last.id]) next = last;
    var go = next || first, i = G.indexOf(g), pv = G[(i + G.length - 1) % G.length], nx = G[(i + 1) % G.length];
    $('main').innerHTML = '<div class="subj" style="' + pal(g.id) + '"><header class="sj-c"><div class="omrf" data-omr aria-hidden="true"></div><div class="sj-in"><p class="crumb"><a href="#home">হোম</a></p><h1>' + esc(g.name) + '</h1>'
      + '<p class="sj-s"><b>' + bn(q.toLocaleString('en-IN')) + '</b> প্রশ্ন · <b>' + bn(tps.length) + '</b> টপিক · <b>' + bn(dn) + '/' + bn(all) + '</b> সাবটপিক শেষ</p>'
      + (go ? '<a class="sj-go" href="#' + U.toHash(go.id) + '"><span><small>' + (dn || (last && go === last) ? 'চালিয়ে যান' : 'শুরু করুন') + '</small><b>' + esc(go.name) + '</b></span><i aria-hidden="true">→</i></a>' : '') + '</div></header>'
      + '<div class="sj-b">' + topHot(tps) + '<div class="sj-t">' + tps.map(function (t) {
        var ss = subsOf(t.id), d = ss.filter(function (s) { return P.done[s.id]; }).length, tq = ss.reduce(function (x, s) { return x + (s.nq || 0); }, 0);
        return '<section class="tcol" id="tc-' + t.id + '"><header><h2>' + esc(t.name) + '</h2><small>' + bn(tq.toLocaleString('en-IN')) + ' প্রশ্ন · ' + bn(d) + '/' + bn(ss.length) + ' শেষ</small></header><ol>' + ss.map(function (s, k) {
          var st = status(s.id), lv = level(s.id), fin = complete(s.id);
          return '<li class="sr-l"><a class="srow ' + st + (fin ? ' fin' : '') + (lv ? ' lv-' + lv : '') + (s.hot ? ' hot' + s.hot : '') + '" href="#' + U.toHash(s.id) + '"><i>' + (fin ? TICK2 : st === 'done' ? '✓' : bn(k + 1)) + '</i><span>' + esc(s.name) + hotTag(s) + '</span><small>' + (lv ? lvTag(lv) : s.nq ? bn(s.nq) : '') + '</small></a>' + (s.nq ? '<button type="button" class="sr-t" data-tt="' + s.id + '" aria-label="' + esc(s.name) + ': টেস্ট দিন">টেস্ট</button>' : '') + '</li>';
        }).join('') + '</ol>' + (tq ? '<button type="button" class="tc-all" data-tt="' + t.id + '"><b>' + (ss.length > 1 ? 'সব ' + bn(ss.length) + 'টি মিলিয়ে টেস্ট দিন' : 'টেস্ট দিন') + '</b>' + topLast(t.id) + '</button>' : '') + '</section>';
      }).join('') + '</div></div><nav class="sj-n"><a style="' + pal(pv.id) + '" href="' + gHash(pv.id) + '"><small>আগের বিষয়</small><b>' + esc(pv.name) + '</b></a><a style="' + pal(nx.id) + '" href="' + gHash(nx.id) + '"><small>পরের বিষয়</small><b>' + esc(nx.name) + '</b></a></nav></div>';
    if (window.OMRF) window.OMRF.mount($('main').querySelector('[data-omr]'), false, { words: [gMark(g)], pal: PAL[g.id] });
    if (S.toTop) { var tc = $('tc-' + S.toTop); S.toTop = null; if (tc) setTimeout(function () { tc.scrollIntoView({ block: 'center' }); }, 60); }
  }

  /* ---------- আজকের ৫: প্রতিদিন নতুন পাঁচটি প্রশ্ন, টানা কত দিন তা জমা থাকে ---------- */
  var DT = ['t_mukti', 't_eprep', 't_countries', 't_bbanan', 't_sangbidhan', 't_etense', 't_orgs', 't_bd_brit', 't_ecorr', 't_bdhist', 't_award', 't_esva', 't_geo_phys', 't_bd_pak', 't_eshort', 't_env', 't_earticle', 't_energy'], DQ = null;
  function dayNo(d) { d = d || new Date(); return Math.floor((d.getTime() - d.getTimezoneOffset() * 6e4) / 864e5); }
  function dStore(v) { var k = 'bcsn-daily-' + (ME ? ME.id : 'x'); if (v) U.store.set(k, v); return v || U.store.get(k, { day: 0, ans: [], streak: 0, lastDone: 0 }); }
  function renderDaily() {
    var el = $('daily'); if (!el) return; var td = dayNo();
    if (!DQ || DQ.day !== td) {
      el.innerHTML = '<div class="dl-h"><b>আজকের ৫</b></div><p class="muted">প্রশ্ন আনা হচ্ছে…</p>';
      var ts = [DT[td % DT.length], DT[(td * 5 + 3) % DT.length]].filter(function (t) { return topicOf[t]; });
      Promise.all(ts.map(function (t) { return loadTopic(t); })).then(function () {
        var pool = mcqsOf(ts).filter(function (c) { return c.o.q.length < 130 && c.o.opts.length === 4 && c.o.opts.every(function (x) { return x.length < 60; }); }), s = td * 7919 + 13, out = [];
        while (out.length < 5 && pool.length) { s = (s * 1103515245 + 12345) & 0x7fffffff; out.push(pool.splice(s % pool.length, 1)[0].o); }
        DQ = { day: td, qs: out }; renderDaily();
      }, function () { el.innerHTML = '<div class="dl-h"><b>আজকের ৫</b></div><p class="muted">ইন্টারনেট সংযোগ দেখে পাতাটি আবার খুলুন।</p>'; });
      return;
    }
    var d = dStore(); if (d.day !== td) { d.day = td; d.ans = []; }
    var i = d.view != null && d.view < d.ans.length ? d.view : d.ans.length, done = i >= DQ.qs.length, ok = 0;
    d.ans.forEach(function (a, k) { if (DQ.qs[k] && DQ.qs[k].opts[a] === DQ.qs[k].a) ok++; });
    var st = d.lastDone >= td - 1 ? d.streak : 0;
    var dots = DQ.qs.map(function (q, k) { var a = d.ans[k]; return '<u class="' + (a === undefined ? (k === i ? 'cur' : '') : q.opts[a] === q.a ? 'ok' : 'no') + '"></u>'; }).join('');
    var h = '<div class="dl-h"><b>আজকের ৫</b><span class="dl-d" aria-label="' + bn(d.ans.length) + '/৫ উত্তর দেওয়া">' + dots + '</span>' + (st ? '<span class="dl-s">টানা ' + bn(st) + ' দিন</span>' : '') + '</div>';
    if (done) h += '<div class="dl-e"><strong>' + bn(ok) + '/' + bn(DQ.qs.length) + '</strong><p>' + (ok === DQ.qs.length ? 'নিখুঁত! কাল আবার আসুন, ধারাটা ভাঙবেন না।' : ok >= 3 ? 'ভালো শুরু। কাল নতুন পাঁচটি আসবে।' : 'ভুলগুলোই কাল কাজে লাগবে। আজ একটা নোট পড়ে নিন।') + '</p></div>';
    else {
      var q = DQ.qs[i], a = d.ans[i], an = a !== undefined;
      h += '<p class="dl-q">' + U.inl(q.q) + '</p><div class="dl-o">' + q.opts.map(function (o, k) {
        var c = !an ? '' : o === q.a ? ' ok' : k === a ? ' no' : ' rest';
        return '<button type="button" class="' + c + '" data-dq="' + k + '"' + (an ? ' disabled' : '') + '><i>' + 'কখগঘ'[k] + '</i><span>' + esc(o) + '</span></button>';
      }).join('') + '</div>' + (an ? '<button type="button" class="dl-n" data-dn="1">' + (i + 1 < DQ.qs.length ? 'পরের প্রশ্ন →' : 'ফলাফল দেখুন →') + '</button>' : '');
    }
    el.innerHTML = h;
  }
  document.addEventListener('click', function (e) {
    var b = e.target.closest('[data-dq]'), n = e.target.closest('[data-dn]'); if (!b && !n) return;
    var d = dStore(), td = dayNo(); if (d.day !== td) { d.day = td; d.ans = []; }
    if (b) { d.view = d.ans.length; d.ans.push(+b.getAttribute('data-dq')); if (DQ && d.ans.length === DQ.qs.length && d.lastDone !== td) { d.streak = d.lastDone === td - 1 ? d.streak + 1 : 1; d.lastDone = td; } }
    else d.view = null;
    dStore(d); renderDaily();
  });

  /* ---------- পড়ার পাতা ---------- */
  function full(s) { var b = BODY[s.id]; if (!b) return null; var o = {}, k; for (k in s) o[k] = s[k]; for (k in b) o[k] = b[k]; return o; }
  function list(f) { var qs = f.questions || []; return S.subset ? S.subset.map(function (i) { return { o: qs[i], i: i }; }) : qs.map(function (o, i) { return { o: o, i: i }; }); }
  function scoreOf(f) {
    var ok = 0, wrong = 0, tot = 0;
    list(f).forEach(function (x) { if (!R.isMcq(x.o)) return; tot++; var p = S.ans[x.i]; if (p === undefined) return; if (x.o.opts[p] === x.o.a) ok++; else wrong++; });
    return { ok: ok, wrong: wrong, tot: tot, skip: tot - ok - wrong };
  }
  function neighbours(sid) { var i = ORDER.indexOf(sid); return { prev: i > 0 ? byId[ORDER[i - 1]] : null, next: i > -1 && i < ORDER.length - 1 ? byId[ORDER[i + 1]] : null }; }

  function renderStudy() {
    var s = byId[S.sel]; if (!s) return renderHome();
    var t = topicOf[s.topicId], g = t && groupOf[t.groupId], f = full(s);
    var sib = t ? subsOf(t.id) : [], nqs = s.nq || 0;
    var head = '<header class="cov" style="' + pal(g && g.id) + '"><div class="cov-in"><p class="crumb"><a href="#home">হোম</a> › ' + (g ? '<a href="' + gHash(g.id) + '">' + esc(g.name) + '</a>' : '') + ' › ' + esc(t ? t.name : '') + '</p><h1>' + esc(s.name) + '</h1>' + (level(s.id) ? '<p class="cov-lv">' + lvTag(level(s.id)) + (complete(s.id) ? '<span class="cov-fin">' + TICK2 + 'পড়া ও সব টেস্ট শেষ</span>' : '') + '</p>' : '')
      + '<nav class="sibs" aria-label="এই টপিকের সাবটপিক">' + sib.map(function (x, k) { return '<a class="' + status(x.id) + (complete(x.id) ? ' fin' : '') + (level(x.id) ? ' lv-' + level(x.id) : '') + (x.id === s.id ? ' cur' : '') + (x.hot === 2 ? ' hx' : '') + '" href="#' + U.toHash(x.id) + '" title="' + esc(x.name + (level(x.id) ? ' (' + LV[level(x.id)][0] + ')' : '')) + '" aria-label="' + esc(x.name + (level(x.id) ? ' (' + LV[level(x.id)][0] + ')' : '')) + '"' + (x.id === s.id ? ' aria-current="page"' : '') + '>' + (complete(x.id) ? TICK2 : P.done[x.id] ? '✓' : bn(k + 1)) + '</a>'; }).join('') + '</nav></div></header>'
      + '<div class="stabs" style="' + pal(g && g.id) + '"><div class="stabs-in"><button type="button" data-qsheet="close" class="st-n">নোট</button>' + (nqs ? '<button type="button" data-qsheet="open" class="st-q">প্রশ্ন ও টেস্ট <b>' + bn(nqs) + '</b></button>' : '') + '<span class="sp1"></span><button type="button" class="st-d' + (P.done[s.id] ? ' on' : '') + '" data-act="done">' + (P.done[s.id] ? '✓ পড়া শেষ' : 'পড়া শেষ?') + '</button></div></div>';
    if (!f) {
      $('main').innerHTML = head + '<div class="loading"><span class="sp"></span>লোড হচ্ছে…</div>';
      var sid = s.id;
      loadTopic(s.topicId).then(function () { if (S.sel === sid && S.view === 'study') renderStudy(); }, function () {
        if (S.sel === sid) $('main').innerHTML = head + '<div class="state"><h3>কনটেন্ট লোড করা যায়নি</h3><p>ইন্টারনেট সংযোগ দেখে পাতাটি আবার খুলুন।</p></div>';
      });
      return;
    }
    var qs = f.questions || [], words = String(f.detail || '').split(/\s+/).length, mins = Math.max(2, Math.round(words / 160));
    var nb = neighbours(s.id), hot = qs.filter(function (o) { return R.tagKey(o.tag) === 'hot'; }).length;
    var notes = '<article class="notes"><div class="chips">' + (s.hot ? '<span class="chip hotc">' + (s.hot === 2 ? '★ সবচেয়ে বেশি আসে' : 'বেশি আসে') + ': ' + bn(s.px) + ' বার' + (s.pb ? ', বিসিএসে ' + bn(s.pb) : '') + '</span>' : '') + '<span class="chip t"' + (qs.length ? '' : ' hidden') + '>' + bn(qs.length) + 'টি প্রশ্ন</span>'
      + (hot ? '<span class="chip a">' + bn(hot) + 'টি বহুবার এসেছে</span>' : '') + '<span class="chip">~' + bn(mins) + ' মিনিটের পড়া</span></div>'
      + window.SMAP.link(s.id)
      + (R.detail(f.detail) || '<p class="muted">এই সাবটপিকে এখনো বিস্তারিত লেখা হয়নি।</p>')
      + graspCard(s.id)
      + testCard(s.id)
      + (t && sib.length > 1 ? '<button type="button" class="tc-all nt" data-tt="' + t.id + '"><b>“' + esc(t.name) + '” পুরোটার টেস্ট দিন</b><small>' + bn(sib.length) + 'টি সাবটপিক মিলিয়ে</small></button>' : '')
      + '<nav class="pn">' + (nb.prev ? '<a href="#' + U.toHash(nb.prev.id) + '"><small>আগের</small><b>← ' + esc(nb.prev.name) + '</b></a>' : '<span></span>')
      + (nb.next ? '<a class="nx" href="#' + U.toHash(nb.next.id) + '"><small>পরের</small><b>' + esc(nb.next.name) + ' →</b></a>' : '') + '</nav></article>';
    $('main').innerHTML = head + '<div class="panes" style="' + pal(g && g.id) + '"><aside class="toc" aria-label="সূচি"></aside>' + notes + '<section class="qs" id="qs" aria-label="প্রশ্ন"></section></div>'
      + (qs.length ? '<button type="button" class="qfab" data-qsheet="open"><span>প্রশ্ন অনুশীলন</span><b>' + bn(qs.length) + '</b></button>' : '');
    renderQs(f); qsheet(S.qopen); toc();
  }
  function renderQs(f) {
    var sc = scoreOf(f), prac = S.mode === 'prac', items = list(f);
    var h = '<div class="qbar"><button type="button" class="qclose" data-qsheet="close" aria-label="বন্ধ করুন">← নোটে ফিরুন</button><span class="qbt">' + esc((byId[S.sel] || {}).name || '') + '</span></div><div class="qhead"><h2>প্রশ্ন</h2><span class="cnt">' + bn(items.length) + 'টি</span>' + (S.subset ? '<span class="chip a">শুধু ভুলগুলো</span>' : '') + '<span class="sp1"></span><div class="seg" role="group" aria-label="মোড"><button type="button" data-act="read" aria-pressed="' + (S.mode === 'read') + '">উত্তরসহ পড়া</button><button type="button" data-act="prac" aria-pressed="' + (S.mode === 'prac') + '">প্র্যাকটিস মোড</button></div></div>';
    if (!S.subset && S.sel) h += testCard(S.sel);
    if (prac && sc.tot) {
      var done = sc.ok + sc.wrong;
      h += '<div class="score"><span>স্কোর ' + bn(sc.ok) + '/' + bn(done) + '</span><span class="sb"><i style="width:' + (done ? sc.ok / done * 100 : 0) + '%"></i></span>'
        + '<span class="sm">' + bn(done) + '/' + bn(sc.tot) + ' উত্তর</span><button type="button" data-act="result"' + (done ? '' : ' disabled') + '>ফলাফল দেখুন</button></div>';
    }
    h += items.map(function (x) { return R.q(x.o, x.i, S.mode, S.ans[x.i], S.peek[x.i]); }).join('') || '<p class="muted">এই সাবটপিকে কোনো প্রশ্ন নেই।</p>';
    $('qs').innerHTML = h;
  }

  /* বড় নোটে সূচি হয় ভাগ (h2.part) ধরে, ছোট নোটে শিরোনাম ধরে */
  function tocHeads() { var p = document.querySelectorAll('.notes h2.part'); return p.length ? p : document.querySelectorAll('.notes h3.sec'); }
  function toc() {
    var el = document.querySelector('.toc'), hs = tocHeads(); if (!el) return;
    if (hs.length < 3) { el.hidden = true; return; }
    el.innerHTML = '<b>এই পাতায়</b>' + [].map.call(hs, function (h, i) { return '<button type="button" data-toc="' + i + '">' + esc(h.textContent) + '</button>'; }).join('');
  }
  /* মোবাইলে প্রশ্নগুলো নোটের নিচে নয়, উপরে আলাদা পর্দায় খোলে */
  function qsheet(on) {
    S.qopen = !!on; document.documentElement.classList.toggle('qopen', S.qopen);
    var q = $('qs'); if (q && on) q.scrollTop = 0;
    var tb = document.querySelector('.stabs'); if (tb && window.innerWidth > 1000 && window.scrollY > tb.offsetTop) window.scrollTo(0, tb.offsetTop);
  }

  function topMain() {
    if (window.innerWidth > 1000) return;
    window.scrollTo(0, 0);
  }

  /* ---------- ফলাফল ---------- */
  function renderResult() {
    var s = byId[S.sel], f = s && full(s); if (!f) return renderStudy();
    var sc = scoreOf(f), done = sc.ok + sc.wrong, acc = done ? Math.round(sc.ok / done * 100) : 0;
    var marks = sc.ok - sc.wrong * 0.5, secs = Math.max(0, Math.round((Date.now() - S.start) / 1000));
    var items = list(f).filter(function (x) { return R.isMcq(x.o); });
    var tagStat = function (k) { var a = 0, b = 0; items.forEach(function (x) { if (R.tagKey(x.o.tag) !== k) return; b++; var p = S.ans[x.i]; if (p !== undefined && x.o.opts[p] === x.o.a) a++; }); return [a, b]; };
    var hot = tagStat('hot'), trap = tagStat('trap');
    var wrongs = items.filter(function (x) { var p = S.ans[x.i]; return p !== undefined && x.o.opts[p] !== x.o.a; });
    var C = 2 * Math.PI * 74, okL = sc.tot ? sc.ok / sc.tot * C : 0, wL = sc.tot ? sc.wrong / sc.tot * C : 0;
    var msg = acc >= 80 ? 'দারুণ! এই সাবটপিক আপনার দখলে।' : acc >= 60 ? 'ভালো হয়েছে — ভুলগুলো একবার দেখে নিন।' : 'আরেকবার নোটটা পড়ে নিন, তারপর আবার চেষ্টা করুন।';
    var MF = [['সব', null], ['ভুল', 'w'], ['সঠিক', 'r'], ['ফাঁকা', 's']], want = MF[S.mapF][1];
    var tiles = items.map(function (x, n) {
      var p = S.ans[x.i], k = p === undefined ? 's' : x.o.opts[p] === x.o.a ? 'r' : 'w';
      return '<span class="tile ' + k + (want && want !== k ? ' dim' : '') + '">' + bn(n + 1) + '<i>' + (k === 'r' ? '✓' : k === 'w' ? '✕' : '—') + '</i></span>';
    }).join('');
    var nb = neighbours(s.id);
    var h = '<header class="top"><div class="tl"><p class="crumb"><a href="#' + U.toHash(s.id) + '">← পড়ার পাতায় ফিরুন</a></p><h1>ফলাফল · ' + esc(s.name) + '</h1></div></header>'
      + '<div class="res"><section class="rhero"><svg width="180" height="180" viewBox="0 0 180 180" role="img" aria-label="নম্বর ' + bn(marks) + '">'
      + '<circle cx="90" cy="90" r="74" fill="none" stroke="rgba(255,255,255,.16)" stroke-width="16"/>'
      + '<circle cx="90" cy="90" r="74" fill="none" stroke="#FFD84A" stroke-width="16" stroke-linecap="round" stroke-dasharray="' + okL.toFixed(1) + ' ' + C.toFixed(1) + '" transform="rotate(-90 90 90)"/>'
      + '<circle cx="90" cy="90" r="74" fill="none" stroke="#FCA5A5" stroke-width="16" stroke-dasharray="' + wL.toFixed(1) + ' ' + C.toFixed(1) + '" stroke-dashoffset="-' + okL.toFixed(1) + '" transform="rotate(-90 90 90)"/>'
      + '<text x="90" y="94" text-anchor="middle" font-weight="800" font-size="42" fill="#fff">' + bn(marks) + '</text><text x="90" y="122" text-anchor="middle" font-size="15" fill="#D5F2E8">' + bn(sc.tot) + ' নম্বরের মধ্যে</text></svg>'
      + '<div><p class="rk">' + esc(s.name) + (S.subset ? ' · শুধু ভুলগুলো' : '') + '</p><h2>' + msg + '</h2><div class="pills">'
      + '<span>✓ ' + bn(sc.ok) + ' সঠিক</span><span>✕ ' + bn(sc.wrong) + ' ভুল (−' + bn(sc.wrong * 0.5) + ')</span><span>○ ' + bn(sc.skip) + ' ফাঁকা</span><span>সময় ' + bn(Math.floor(secs / 60)) + ':' + bn(String(secs % 60).padStart(2, '0')) + '</span></div></div></section>'
      + '<div class="kpis"><div class="kpi"><small>নির্ভুলতা</small><b>' + bn(acc) + '%</b><span>যতগুলোর উত্তর দিয়েছেন</span></div>'
      + '<div class="kpi"><small>প্রতি প্রশ্নে গড়</small><b>' + bn(done ? Math.round(secs / done) : 0) + ' সে.</b><span>প্রিলিতে লক্ষ্য ৩৬ সে.</span></div>'
      + '<div class="kpi a"><small>“বহুবার এসেছে” প্রশ্নে</small><b>' + bn(hot[0]) + '/' + bn(hot[1]) + '</b><span>পরীক্ষার জন্য সবচেয়ে জরুরি</span></div>'
      + '<div class="kpi r"><small>“ট্র্যাপ” প্রশ্নে</small><b>' + bn(trap[0]) + '/' + bn(trap[1]) + '</b><span>ফাঁদ চেনার দক্ষতা</span></div></div>'
      + '<section class="card"><div class="ch"><h2>প্রশ্নের মানচিত্র</h2><div class="seg" role="group" aria-label="ফিল্টার">' + MF.map(function (m, i) { return '<button type="button" data-mf="' + i + '" aria-pressed="' + (S.mapF === i) + '">' + m[0] + '</button>'; }).join('') + '</div></div><div class="tiles">' + tiles + '</div></section>'
      + '<div class="ra"><button type="button" class="btn pri" data-act="retry-wrong"' + (wrongs.length ? '' : ' disabled') + '>ভুল ' + bn(wrongs.length) + 'টি আবার প্র্যাকটিস করুন</button><button type="button" class="btn" data-act="retry-all">পুরো সেট আবার</button>'
      + (wrongs.length ? '<button type="button" class="btn" data-rv="' + S.start + '">ভুলগুলো একটি একটি করে দেখুন</button>' : '')
      + (nb.next ? '<a class="btn" href="#' + U.toHash(nb.next.id) + '">পরের সাবটপিক: ' + esc(nb.next.name) + ' →</a>' : '') + '</div>'
      + (wrongs.length ? '<h2 class="h2">ভুল প্রশ্নগুলো — ব্যাখ্যাসহ</h2><div class="wq">' + wrongs.map(function (x) { return R.q(x.o, x.i, 'prac', S.ans[x.i]); }).join('') + '</div>' : '')
      + '</div>';
    $('main').innerHTML = h;
  }

  /* ---------- টেস্টের ইতিহাস: প্রতিটি টেস্ট এই ইউজারের P.exams-এ ----------
     kind: t একটি সাবটপিক · c পুরো টপিক, সব সাবটপিক মিলিয়ে (top: টপিক) · s নোটের একটি অংশ (পুরোনো) · m মডেল টেস্ট (sp: ৫২তম বিশেষের টেস্ট নম্বর) · p প্র্যাকটিস
     d = { s: [সাবটপিক], q: "সাবটপিক.প্রশ্নের চাবি.উত্তর;…" } — প্রশ্নের লেখা নয়, শুধু ঠিকানা রাখা হয় */
  var KIND = { t: 'সাবটপিকের টেস্ট', c: 'পুরো টপিকের টেস্ট', s: 'অংশের টেস্ট', m: 'মডেল টেস্ট', p: 'প্র্যাকটিস' }, HF = [['সব', ''], ['সাবটপিক', 't'], ['পুরো টপিক', 'c'], ['মডেল টেস্ট', 'm'], ['প্র্যাকটিস', 'p']];
  var RVN = { r: 'সঠিক', w: 'ভুল', s: 'ফাঁকা' };
  var RZ = { lv: '', kind: '', more: 20, lmore: 9 }, NAMESID = null;
  function skey(o) { return qkey(o).slice(2, 9); }
  function packD(qs, ans) {
    var sids = [], ix = {};
    return { q: qs.map(function (q, n) {
      if (ix[q.sid] === undefined) { ix[q.sid] = sids.length; sids.push(q.sid); }
      return ix[q.sid] + '.' + skey(q) + '.' + (ans[n] === undefined ? '' : ans[n]);
    }).join(';'), s: sids };
  }
  function unpackD(d) { return d.q.split(';').map(function (x) { var a = x.split('.'); return { sid: d.s[+a[0]], key: a[1], p: a[2] === '' ? undefined : +a[2] }; }); }
  /* ব্রাউজারের জায়গা সীমিত: খুব বেশি জমলে সবচেয়ে পুরোনোর প্রশ্ন-তালিকা বাদ যায়, নম্বর থাকে */
  function trimHist() {
    P.exams.sort(function (a, b) { return b.at - a.at; }); P.exams = P.exams.slice(0, 1000);
    var n = 0; P.exams.forEach(function (e) { if (!e.d) return; n += e.d.q.length + e.d.s.length * 14; if (n > 600000) delete e.d; });
  }
  function kindOf(e) {
    if (e.kind) return e.kind;
    if (!NAMESID) { NAMESID = {}; SUBS.forEach(function (s) { NAMESID[s.name] = s.id; }); }
    return NAMESID[e.title] && !byId[NAMESID[e.title]].paper && byId[NAMESID[e.title]].topicId !== 't_past_bcs' ? 't' : 'm';
  }
  function tests() { return (P.exams || []).filter(function (e) { return e.kind !== 'p'; }); }
  function pcOf(e) { return e.n ? Math.round(e.ok / e.n * 100) : 0; }
  function logPractice(s, f, sc) {
    var qs = [], ans = {};
    list(f).forEach(function (x) { if (!R.isMcq(x.o) || S.ans[x.i] === undefined) return; ans[qs.length] = S.ans[x.i]; qs.push({ q: x.o.q, a: x.o.a, sid: s.id }); });
    if (!qs.length) return;
    P.exams = (P.exams || []).filter(function (e) { return e.at !== S.start; });   /* একই প্র্যাকটিস দুবার জমা হয় না */
    P.exams.push({ title: s.name, kind: 'p', sub: s.id, only: S.subset ? 1 : 0, n: qs.length, ok: sc.ok, wrong: sc.wrong, marks: sc.ok - sc.wrong * 0.5, secs: Math.round((Date.now() - S.start) / 1000), at: S.start, d: packD(qs, ans) });
    trimHist(); save();
  }
  /* কোন সাবটপিকের কতটা প্রশ্ন টেস্টে এসেছে ও শেষবার কতটা ঠিক হয়েছে */
  function recalc(sids) {
    var tids = {}, me = ME && ME.id; sids = sids.filter(function (x) { return byId[x]; });
    sids.forEach(function (x) { tids[byId[x].topicId] = 1; });
    return Promise.all(Object.keys(tids).map(function (t) { return loadTopic(t).catch(function () {}); })).then(function () {
      if (!ME || ME.id !== me) return;
      var got = {}; sids.forEach(function (x) { if (BODY[x]) got[x] = {}; });
      tests().sort(function (a, b) { return a.at - b.at; }).forEach(function (e) {
        if (!e.d || !e.d.s.some(function (x) { return got[x]; })) return;
        unpackD(e.d).forEach(function (x) { if (got[x.sid]) got[x.sid][x.key] = x.p === undefined ? -1 : x.p; });
      });
      Object.keys(got).forEach(function (sid) {
        var seen = {}, n = 0, c = 0, r = 0, old = P.st[sid] || {};
        subPool(sid).forEach(function (o) { var k = skey(o), p = got[sid][k]; if (seen[k]) return; seen[k] = 1; n++; if (p === undefined) return; c++; if (o.opts[p] === o.a) r++; });
        if (c) P.st[sid] = { n: n, c: c, r: r, all: old.all || c >= n ? 1 : 0, at: Date.now() };
      });
      save();
    });
  }

  /* প্রতিটি প্রশ্নের নিজের হিসাব: কতবার টেস্টে এসেছে, কতবার সঠিক */
  function qStats(qs) {
    var want = {}, sids = {}; qs.forEach(function (q) { want[q.sid + skey(q)] = { q: q, n: 0, ok: 0, sk: 0 }; sids[q.sid] = 1; });
    tests().forEach(function (e) {
      if (!e.d || !e.d.s.some(function (x) { return sids[x]; })) return;
      unpackD(e.d).forEach(function (x) { var w = want[x.sid + x.key]; if (!w) return; w.n++; if (x.p === undefined) w.sk++; else if (w.q.opts[x.p] === w.q.a) w.ok++; });
    });
    return want;
  }
  function qStatTxt(w) { return !w || w.n < 2 ? '' : '<p class="qst">এই প্রশ্ন আপনার ' + bn(w.n) + 'টি টেস্টে এসেছে: ' + bn(w.ok) + ' বার সঠিক, ' + bn(w.n - w.ok - w.sk) + ' বার ভুল' + (w.sk ? ', ' + bn(w.sk) + ' বার ফাঁকা' : '') + '</p>'; }

  /* সময়ের লেখা */
  function dayTxt(at) {
    var k = dayNo() - dayNo(new Date(at)), d = new Date(at);
    if (k === 0) return 'আজ'; if (k === 1) return 'গতকাল';
    return d.toLocaleDateString('bn-BD', { day: 'numeric', month: 'long', year: d.getFullYear() === new Date().getFullYear() ? undefined : 'numeric' });
  }
  function timeTxt(at) { return new Date(at).toLocaleTimeString('bn-BD', { hour: 'numeric', minute: '2-digit' }); }
  function durTxt(s) { return s < 60 ? bn(s) + ' সেকেন্ড' : bn(Math.round(s / 60)) + ' মিনিট'; }

  function histRow(e) {
    var pc = pcOf(e), l = lvOf(pc), sk = e.n - e.ok - e.wrong, f = e.wrong ? 'w' : sk ? 's' : 'a';
    return '<button type="button" class="hl-r" data-rv="' + e.at + '" data-rvf="' + f + '"><span class="hl-p lv-' + l + '"><b>' + bn(pc) + '%</b></span>'
      + '<span class="hl-t"><b>' + esc(e.title) + (e.only ? ' (শুধু ভুলগুলো)' : '') + '</b><small>' + KIND[kindOf(e)] + ', ' + dayTxt(e.at) + ' ' + timeTxt(e.at) + ', ' + durTxt(e.secs || 0) + '</small></span>'
      + '<span class="hl-b"><span class="hl-s" aria-hidden="true">' + (e.ok ? '<i class="r" style="flex:' + e.ok + '"></i>' : '') + (e.wrong ? '<i class="w" style="flex:' + e.wrong + '"></i>' : '') + (sk ? '<i class="s" style="flex:' + sk + '"></i>' : '') + '</span>'
      + '<small>' + bn(e.ok) + ' সঠিক, ' + bn(e.wrong) + ' ভুল' + (sk ? ', ' + bn(sk) + ' ফাঁকা' : '') + '</small></span>'
      + '<span class="hl-g">' + (e.wrong ? 'ভুল দেখুন' : 'খুলুন') + '</span></button>';
  }
  /* টেস্টের চার্ট: প্রতি টেস্ট একটি কলাম, প্রতি বৃত্ত ১০% */
  function testChart(es) {
    return '<div class="oc" role="group" aria-label="শেষ ' + bn(es.length) + 'টি টেস্টে সঠিকের হার"><div class="oc-y" aria-hidden="true"><span>১০০%</span><span>৫০%</span><span>০%</span></div><div class="oc-c">' + es.map(function (e) {
      var pc = pcOf(e), f = Math.round(pc / 10), h = ''; for (var i = 10; i > 0; i--) h += '<u' + (i <= f ? ' class="f"' : '') + '></u>';
      return '<button type="button" data-rv="' + e.at + '" data-rvf="' + (e.wrong ? 'w' : 'a') + '" aria-label="' + esc(e.title) + ', ' + dayTxt(e.at) + ', ' + bn(pc) + '% সঠিক">' + h + '<small>' + bn(new Date(e.at).getDate()) + '/' + bn(new Date(e.at).getMonth() + 1) + '</small><span class="oc-tip" aria-hidden="true"><b>' + bn(pc) + '% সঠিক</b>' + esc(e.title) + '</span></button>';
    }).join('') + '</div></div>';
  }
  function avgPc(es) { var a = 0, b = 0; es.forEach(function (e) { a += e.ok; b += e.n; }); return b ? Math.round(a / b * 100) : 0; }

  /* সাবটপিকের পাতায়: এই সাবটপিকে আমি কেমন */
  function graspCard(sid) {
    var g = grasp(sid), t = P.st[sid], al = tests().filter(function (e) { return e.sub === sid; }), es = al.slice(0, 6); if (!g && !t && !al.length) return '';
    var l = level(sid), fin = complete(sid), N = t ? t.n : 0;
    var say = !l ? 'রায় দেওয়ার মতো যথেষ্ট প্রশ্নের উত্তর এখনো নেই।' : l === 's' ? 'এই সাবটপিক আপনার দখলে।' : l === 'a' ? 'মোটামুটি পারেন, ভুলগুলো ঝালাই করলেই শক্ত হবে।' : 'নোটটা আবার পড়ে ভুলগুলো দেখুন।';
    var step = function (on, txt) { return '<li class="' + (on ? 'on' : '') + '"><i aria-hidden="true">' + (on ? '✓' : '') + '</i>' + txt + '</li>'; };
    return '<section class="gc' + (l ? ' lv-' + l : '') + (fin ? ' fin' : '') + '" aria-label="এই সাবটপিকে আমার অবস্থা"><div class="gc-l">' + (l ? lvDots(l) : '') + '<div><h3>' + (l ? LV[l][0] : 'এখনো যাচাই হয়নি') + '</h3><p>' + say + '</p></div>' + (fin ? '<span class="gc-f">' + TICK2 + 'সম্পূর্ণ</span>' : '') + '</div>'
      + '<ul class="gc-s">' + step(P.done[sid], P.done[sid] ? 'নোট পড়া শেষ' : 'নোট পড়া বাকি') + step(t && t.all, t && t.all ? 'সব প্রশ্নে টেস্ট দেওয়া শেষ' : t ? bn(N) + 'টির মধ্যে ' + bn(t.c) + 'টি প্রশ্নে টেস্ট দিয়েছেন' : 'টেস্ট দেওয়া বাকি')
      + (g ? step(l === 's', bn(g.n) + 'টির মধ্যে ' + bn(g.ok) + 'টি সঠিক (' + bn(g.pc) + '%)') : '') + '</ul>'
      + (t && !t.all ? '<div class="gc-b" aria-hidden="true"><i style="width:' + Math.round(t.c / t.n * 100) + '%"></i></div>' : '')
      + (es.length ? '<div class="gc-h"><span>আগের টেস্ট</span>' + es.map(function (e) { var p = pcOf(e); return '<button type="button" class="lv-' + lvOf(p) + '" data-rv="' + e.at + '" data-rvf="' + (e.wrong ? 'w' : 'a') + '"><b>' + bn(p) + '%</b><small>' + dayTxt(e.at) + '</small></button>'; }).join('') + '</div>' : '') + '</section>';
  }

  /* ---------- আমার ফলাফল ---------- */
  function renderResults() {
    var all = P.exams || [], ts = tests(), by = { s: [], a: [], w: [] };
    ORDER.forEach(function (id) { var l = level(id); if (l) by[l].push(id); });
    var nlv = by.s.length + by.a.length + by.w.length;
    var h = '<header class="top"><div class="tl"><p class="crumb"><a href="#home">হোম</a> › আমার ফলাফল</p><h1>আমার ফলাফল</h1></div></header><div class="res rz">';
    if (!all.length && !nlv) {
      $('main').innerHTML = h + '<div class="state"><h3>এখনো কোনো টেস্ট দেননি</h3><p>বিষয়ের তালিকায় যেকোনো সাবটপিকের পাশে “টেস্ট” চাপুন। প্রতিটি টেস্টের ফল ও ভুলগুলো এখানে জমা থাকবে।</p><a class="btn pri" href="#exam">মডেল টেস্ট দিন</a></div></div>'; return;
    }
    if (all.length) {
      var src = ts.length ? ts : all, ch = src.slice(0, 14).reverse(), now5 = avgPc(src.slice(0, 5)), old5 = avgPc(src.slice(5, 10)), df = now5 - old5;
      h += '<section class="rz-h"><div class="rz-s"><h2>' + bn(src.length) + 'টি ' + (ts.length ? 'টেস্ট' : 'প্র্যাকটিস') + ' দিয়েছেন, ' + bn(avgPc(src)) + '% সঠিক</h2><p>'
        + (src.length > 5 ? 'শেষ ৫টিতে ' + bn(now5) + '%, তার আগেরগুলোতে ' + bn(old5) + '%। ' + (df > 2 ? 'উন্নতি হচ্ছে।' : df < -2 ? 'একটু পিছিয়েছেন, ভুলগুলো দেখে নিন।' : 'একই জায়গায় আছেন।') : 'আরও টেস্ট দিলে এখানে উন্নতির ধারা দেখা যাবে।') + '</p><p class="rz-n">প্রতি কলাম একটি টেস্ট, প্রতি ঘর ১০%। কলামে চাপলে সেই টেস্ট খুলবে।</p></div>' + testChart(ch) + '</section>';
    }
    if (ts.length) {
      h += '<section class="rz-k" aria-label="ধরন অনুযায়ী টেস্ট">' + ['t', 'c', 'm'].map(function (k) {
        var a = ts.filter(function (e) { return kindOf(e) === k; });
        return '<div><small>' + KIND[k] + '</small><b>' + (a.length ? bn(avgPc(a)) + '%' : '—') + '</b><span>' + (a.length ? bn(a.length) + 'টি টেস্ট' : 'এখনো দেননি') + '</span></div>';
      }).join('') + '</section>';
    }
    if (nlv) {
      var cur = RZ.lv && by[RZ.lv].length ? RZ.lv : by.w.length ? 'w' : by.a.length ? 'a' : 's', ids = by[cur].slice();
      ids.sort(function (a, b) { return grasp(a).pc - grasp(b).pc; }); if (cur === 's') ids.reverse();
      h += '<section class="rz-l"><h2 class="h2">কোন সাবটপিকে কেমন</h2><div class="rz-tabs" role="group" aria-label="দখল অনুযায়ী">' + ['w', 'a', 's'].map(function (l) {
        return '<button type="button" class="lv-' + l + '" data-rzl="' + l + '" aria-pressed="' + (cur === l) + '"' + (by[l].length ? '' : ' disabled') + '>' + lvDots(l) + '<span>' + LV[l][0] + '</span><b>' + bn(by[l].length) + '</b></button>';
      }).join('') + '</div><div class="rz-g">' + ids.slice(0, RZ.lmore).map(function (id) {
        var g = grasp(id), t = topicOf[byId[id].topicId], st = P.st[id];
        return '<a class="rz-c lv-' + cur + (complete(id) ? ' fin' : '') + '" href="#' + U.toHash(id) + '"><span class="rz-ct"><b>' + esc(byId[id].name) + '</b><small>' + esc(t ? t.name : '') + '</small></span><strong>' + bn(g.pc) + '%</strong><span class="rz-cb" aria-hidden="true"><i style="width:' + g.pc + '%"></i></span>'
          + '<small class="rz-cn">' + (complete(id) ? '<em>' + TICK2 + 'পড়া ও সব টেস্ট শেষ</em>' : bn(g.n) + 'টির মধ্যে ' + bn(g.ok) + 'টি সঠিক' + (st && g.test && !st.all ? ', মোট প্রশ্ন ' + bn(st.n) : g.test ? '' : ' (প্র্যাকটিস)')) + '</small></a>';
      }).join('') + '</div>' + (ids.length > RZ.lmore ? '<button type="button" class="btn rz-m" data-rzmore="l">আরও ' + bn(ids.length - RZ.lmore) + 'টি দেখুন</button>' : '') + '</section>';
    }
    if (all.length) {
      var es = all.filter(function (e) { return !RZ.kind || kindOf(e) === RZ.kind; }).sort(function (a, b) { return b.at - a.at; }), day = '';
      h += '<section class="rz-hist"><div class="ch"><h2 class="h2">সব টেস্টের ইতিহাস</h2><div class="seg" role="group" aria-label="টেস্টের ধরন">' + HF.map(function (f) { return '<button type="button" data-rzk="' + f[1] + '" aria-pressed="' + (RZ.kind === f[1]) + '">' + f[0] + '</button>'; }).join('') + '</div></div><div class="card hl">'
        + (es.slice(0, RZ.more).map(function (e) { var d = dayTxt(e.at), x = d !== day ? '<h3 class="hl-d">' + d + '</h3>' : ''; day = d; return x + histRow(e); }).join('') || '<p class="muted">এই ধরনের কোনো টেস্ট নেই।</p>') + '</div>'
        + (es.length > RZ.more ? '<button type="button" class="btn rz-m" data-rzmore="h">আরও ' + bn(es.length - RZ.more) + 'টি দেখুন</button>' : '') + '</section>';
    }
    $('main').innerHTML = h + '</div>';
  }
  document.addEventListener('click', function (e) {
    var t;
    if ((t = e.target.closest('[data-rzl]'))) { RZ.lv = t.getAttribute('data-rzl'); RZ.lmore = 9; keep('[data-rzl="' + RZ.lv + '"]'); }
    else if ((t = e.target.closest('[data-rzk]'))) { RZ.kind = t.getAttribute('data-rzk'); RZ.more = 20; keep('[data-rzk="' + RZ.kind + '"]'); }
    else if ((t = e.target.closest('[data-rzmore]'))) { if (t.getAttribute('data-rzmore') === 'l') RZ.lmore += 30; else RZ.more += 40; keep(''); }
    else if ((t = e.target.closest('[data-rv]'))) openReview(+t.getAttribute('data-rv'), t.getAttribute('data-rvf') || 'w', t.getAttribute('data-rvn'));
  });
  function keep(sel) { var y = window.scrollY; renderResults(); window.scrollTo(0, y); var b = sel && document.querySelector(sel); if (b) b.focus({ preventScroll: true }); }

  /* ---------- ভুল দেখার জানালা: একবারে একটি প্রশ্ন ---------- */
  var RV = null;
  function closeReview() { var d = $('rv'); if (d) d.close(); }
  function openReview(at, f, n) {
    var e = (P.exams || []).filter(function (x) { return x.at === at; })[0]; if (!e) return;
    closeReview();
    var d = document.createElement('dialog'); d.id = 'rv'; d.className = 'rv'; d.setAttribute('aria-labelledby', 'rvT'); document.body.appendChild(d);
    var back = document.activeElement;
    d.addEventListener('close', function () { d.remove(); RV = null; document.documentElement.classList.remove('rvopen'); if (back && back.isConnected) back.focus({ preventScroll: true }); });
    d.addEventListener('click', onReview);
    d.addEventListener('keydown', function (x) { if (!RV || !RV.items) return; if (x.key === 'ArrowRight') stepReview(1); else if (x.key === 'ArrowLeft') stepReview(-1); });
    RV = { e: e, f: f, i: 0, items: null }; paintReview(); d.showModal(); document.documentElement.classList.add('rvopen');
    if (!e.d) return;
    var mine = RV, raw = unpackD(e.d), tids = {}; raw.forEach(function (x) { if (byId[x.sid]) tids[byId[x.sid].topicId] = 1; });
    Promise.all(Object.keys(tids).map(loadTopic)).then(function () {
      if (RV !== mine) return; var maps = {};
      mine.items = raw.map(function (x, k) {
        var m = maps[x.sid]; if (!m) { m = maps[x.sid] = {}; ((BODY[x.sid] || {}).questions || []).forEach(function (o) { m[skey(o)] = o; }); }
        var o = m[x.key]; return { n: k, sid: x.sid, key: x.key, p: x.p, o: o, st: x.p === undefined ? 's' : !o ? '?' : o.opts[x.p] === o.a ? 'r' : 'w' };
      });
      mine.st = qStats(mine.items.filter(function (x) { return x.o; }).map(function (x) { return { q: x.o.q, a: x.o.a, opts: x.o.opts, sid: x.sid }; }));
      if (n != null) mine.i = +n; paintReview();
    }, function () { if (RV === mine) { mine.err = true; paintReview(); } });
  }
  function rvList() { return RV.items.filter(function (x) { return RV.f === 'a' || x.st === RV.f; }); }
  function stepReview(k) { var L = rvList().length, i = RV.i + k; if (i < 0 || i >= L) return; RV.i = i; paintReview(true); }
  function paintReview(go) {
    var d = $('rv'), e = RV.e, body, tabs = '', foot = '', rail = '';
    if (!e.d) body = '<div class="rv-m"><h3>এই টেস্টের প্রশ্নগুলো জমা নেই</h3><p>এটি পুরোনো টেস্ট, তখন শুধু নম্বর জমা থাকত। নতুন সব টেস্টের প্রশ্ন ও উত্তর জমা থাকবে।</p></div>';
    else if (RV.err) body = '<div class="rv-m"><h3>প্রশ্নগুলো আনা যায়নি</h3><p>ইন্টারনেট সংযোগ দেখে জানালাটি আবার খুলুন।</p></div>';
    else if (!RV.items) body = '<div class="rv-m"><span class="sp"></span><p>প্রশ্ন আনা হচ্ছে…</p></div>';
    else {
      var c = { w: 0, s: 0, r: 0, a: RV.items.length }; RV.items.forEach(function (x) { if (c[x.st] !== undefined) c[x.st]++; });
      if (!c[RV.f]) RV.f = 'a';
      tabs = '<div class="rv-f" role="group" aria-label="কোন প্রশ্নগুলো">' + [['w', 'ভুল'], ['s', 'ফাঁকা'], ['r', 'সঠিক'], ['a', 'সব']].map(function (t) { return '<button type="button" class="' + t[0] + '" data-rf2="' + t[0] + '" aria-pressed="' + (RV.f === t[0]) + '"' + (c[t[0]] ? '' : ' disabled') + '>' + t[1] + ' <b>' + bn(c[t[0]]) + '</b></button>'; }).join('') + '</div>';
      var L = rvList(), x = L[RV.i] || L[RV.i = 0], s = byId[x.sid];
      rail = '<div class="rv-r">' + L.map(function (y, k) { return '<button type="button" class="' + (y.st === '?' ? 's' : y.st) + '" data-ri="' + k + '"' + (k === RV.i ? ' aria-current="true"' : '') + ' aria-label="প্রশ্ন ' + bn(y.n + 1) + (RVN[y.st] ? ', ' + RVN[y.st] : '') + '">' + bn(y.n + 1) + '</button>'; }).join('') + '</div>';
      body = '<div class="rv-q">' + (x.st === 's' ? '<p class="rv-b">এই প্রশ্নটি ফাঁকা রেখেছিলেন</p>' : '')
        + (x.o ? R.q(x.o, x.n, x.p === undefined ? 'read' : 'prac', x.p) : '<div class="rv-m"><p>প্রশ্নটি পরে সংশোধন করা হয়েছে, তাই আগের রূপ দেখানো যাচ্ছে না।</p></div>')
        + (x.o ? qStatTxt(RV.st[x.sid + x.key]) : '') + (s ? '<a class="rv-l" href="#' + U.toHash(s.id) + '">নোট পড়ুন: ' + esc(s.name) + '</a>' : '') + '</div>';
      foot = '<footer class="rv-n"><button type="button" class="btn" data-rs="-1"' + (RV.i ? '' : ' disabled') + '>আগেরটি</button><span aria-live="polite">' + bn(L.length) + 'টির মধ্যে ' + bn(RV.i + 1) + ' নম্বর</span>'
        + (RV.i < L.length - 1 ? '<button type="button" class="btn pri" data-rs="1">পরেরটি</button>' : '<button type="button" class="btn pri" data-rx>দেখা শেষ</button>') + '</footer>';
    }
    var old = d.querySelector('.rv-r'), y0 = old ? [old.scrollLeft, old.scrollTop] : null;
    d.innerHTML = '<div class="rv-w"><header class="rv-h"><div><h2 id="rvT">' + esc(e.title) + '</h2><p>' + dayTxt(e.at) + ' ' + timeTxt(e.at) + ', নম্বর ' + bn(e.marks) + '/' + bn(e.n) + '</p></div><button type="button" class="rv-x" data-rx aria-label="বন্ধ করুন">✕</button></header>' + tabs + '<div class="rv-c">' + rail + body + '</div>' + foot + '</div>';
    var r = d.querySelector('.rv-r'), cu = r && r.querySelector('[aria-current]');
    if (r) { if (y0) { r.scrollLeft = y0[0]; r.scrollTop = y0[1]; } cu.scrollIntoView({ block: 'nearest', inline: 'nearest' }); }
    if (go) { var nb = d.querySelector('[data-rs="1"],.rv-n .pri'); if (nb) nb.focus({ preventScroll: true }); }
  }
  function onReview(e) {
    var t;
    if (e.target.id === 'rv' || e.target.closest('[data-rx]')) { closeReview(); return; }
    if ((t = e.target.closest('.rv-l'))) { if (t.getAttribute('href') === location.hash) { e.preventDefault(); } closeReview(); return; }
    if ((t = e.target.closest('[data-rf2]'))) { RV.f = t.getAttribute('data-rf2'); RV.i = 0; paintReview(); var b = $('rv').querySelector('[data-rf2="' + RV.f + '"]'); if (b) b.focus(); return; }
    if ((t = e.target.closest('[data-ri]'))) { RV.i = +t.getAttribute('data-ri'); paintReview(true); return; }
    if ((t = e.target.closest('[data-rs]'))) stepReview(+t.getAttribute('data-rs'));
  }

  /* ---------- নাম দিয়ে ঢোকা ---------- */
  function renderLogin() {
    var known = U.store.get('bcsn-known', []);
    var gate = $('pgate'); if (!gate) { gate = document.createElement('div'); gate.id = 'pgate'; gate.className = 'pgate'; gate.setAttribute('role', 'dialog'); gate.setAttribute('aria-modal', 'true'); gate.setAttribute('aria-label', 'নাম দিয়ে ঢুকুন'); document.body.appendChild(gate); }
    document.documentElement.classList.add('gated');
    gate.innerHTML = '<div class="omrf" data-omr aria-hidden="true"></div><div class="plogin"><span class="pl-logo" aria-hidden="true">' + (document.querySelector('.logo') || {}).innerHTML + '</span>'
      + '<h1>নাম লিখুন, পড়া শুরু করুন</h1><p class="muted">কোন সাবটপিক পড়েছেন, কোথায় থেমেছেন আর প্র্যাকটিসের ফলাফল এই নামে জমা থাকবে।' + (window.claude ? ' অন্য ডিভাইসে একই নাম লিখলে অগ্রগতি ফিরে পাবেন।' : ' অগ্রগতি এই ব্রাউজারে জমা থাকে।') + '</p>'
      + '<form id="pform" class="pform" autocomplete="off"><label class="sr" for="pname">আপনার নাম</label><input id="pname" maxlength="40" placeholder="যেমন: রাফি আহমেদ" required' + (ME ? ' value="' + esc(ME.name) + '"' : '') + '><button class="btn pri" type="submit">শুরু করুন →</button></form>'
      + (known.length ? '<div class="pknown"><small>এই ব্রাউজারে আগে যাঁরা ঢুকেছেন</small><div>' + known.map(function (n) { return '<button type="button" class="btn" data-known="' + esc(n) + '">' + esc(n) + '</button>'; }).join('') + '</div></div>' : '')
      + '<p class="fine">নাম মনে রাখুন — বানান হুবহু একই হতে হবে (ছোট-বড় হাতের অক্ষর আলাদা ধরা হয় না)।</p></div>';
    if (window.OMRF) window.OMRF.mount(gate.querySelector('[data-omr]'), true);
    var inp = $('pname'); if (inp) setTimeout(function () { try { inp.focus(); } catch (e) {} }, 30);
  }
  function closeGate() { var g = $('pgate'); if (g) g.remove(); document.documentElement.classList.remove('gated'); }
  /* ---------- অ্যাডমিন: "admin" নামে ঢুকলে পাসওয়ার্ড লাগে ---------- */
  var ADMIN_HASH = '14678ff8d83fc4bc2ff56328b5d14c47ec23a66ac17d252181b56680e5ecb679';
  function sha256(t) {
    if (!(window.crypto && crypto.subtle)) return Promise.reject(new Error('no crypto'));
    return crypto.subtle.digest('SHA-256', new TextEncoder().encode(t)).then(function (b) { return Array.prototype.map.call(new Uint8Array(b), function (x) { return ('0' + x.toString(16)).slice(-2); }).join(''); });
  }
  function renderAdminPw() {
    var gate = $('pgate'); if (!gate) return;
    gate.innerHTML = '<div class="plogin"><span class="pl-logo" aria-hidden="true">' + (document.querySelector('.logo') || {}).innerHTML + '</span>'
      + '<h1>অ্যাডমিন লগইন</h1><p class="muted">অ্যাডমিন হিসেবে ঢুকতে পাসওয়ার্ড দিন।</p>'
      + '<form id="apform" class="pform" autocomplete="off"><label class="sr" for="apw">পাসওয়ার্ড</label><input id="apw" type="password" placeholder="পাসওয়ার্ড" required><button class="btn pri" type="submit">ঢুকুন →</button></form>'
      + '<button type="button" class="btn" data-apback="1">← সাধারণ ইউজার হিসেবে ঢুকুন</button></div>';
    var inp = $('apw'); if (inp) setTimeout(function () { try { inp.focus(); } catch (e) {} }, 30);
  }
  function adminLogin(pw) {
    sha256(pw).then(function (h) {
      if (h !== ADMIN_HASH) { U.toast('পাসওয়ার্ড ভুল'); var i = $('apw'); if (i) { i.value = ''; i.focus(); } return; }
      ME = { id: 'admin', name: 'অ্যাডমিন', admin: true }; U.store.set('bcsn-profile', ME); P = blankP(); loadEx();
      closeGate(); U.toast('অ্যাডমিন হিসেবে ঢুকেছেন'); if (location.hash === '#admin') route(); else location.hash = 'admin';
    }, function () { U.toast('এই ব্রাউজারে পাসওয়ার্ড যাচাই করা যাচ্ছে না'); });
  }
  var AD = { q: '', open: null, users: null, loading: false, err: '' };
  function localUsers() {
    var out = {}, names = {};
    (U.store.get('bcsn-known', []) || []).forEach(function (n) { names[hashId(n.toLowerCase())] = n; });
    try {
      for (var i = 0; i < localStorage.length; i++) {
        var k = localStorage.key(i); if (!k || k.indexOf('bcsn-p-') !== 0) continue;
        var id = k.slice(7), d = U.store.get(k, null); if (!d || id === 'admin') continue;
        out[id] = { id: id, name: d.name || names[id] || '(নাম অজানা)', d: d, where: 'এই ব্রাউজার' };
      }
    } catch (e) {}
    return out;
  }
  function loadUsers() {
    AD.loading = true; AD.err = '';
    var map = localUsers();
    var done = function () { AD.loading = false; AD.users = Object.keys(map).map(function (k) { return map[k]; }); if (S.view === 'admin') renderAdmin(); };
    if (!pdb) { AD.err = window.claude ? 'অনলাইন ডেটাবেস এখনো যুক্ত হয়নি — শুধু এই ব্রাউজারের ইউজার দেখানো হচ্ছে।' : 'এই সাইটে অনলাইন ডেটাবেস নেই — শুধু এই ব্রাউজারে যাঁরা ঢুকেছেন তাঁদের দেখা যাবে।'; done(); return; }
    var tm = setTimeout(function () { tm = null; AD.err = 'অনলাইন ডেটা আনতে দেরি হচ্ছে — আপাতত এই ব্রাউজারের ইউজার দেখানো হচ্ছে।'; done(); }, 10000);
    try {
      pdb.collection('profiles').limit(1000).get().then(function (snap) {
        if (!tm) return; clearTimeout(tm);
        snap.docs.forEach(function (doc) {
          var d = doc.data() || {}, id = doc.id, l = map[id];
          if (l && (l.d.upd || 0) > (d.upd || 0)) { l.where = 'অনলাইন + এই ব্রাউজার'; return; }
          map[id] = { id: id, name: d.name || (l && l.name) || '(নাম অজানা)', d: d, where: l ? 'অনলাইন + এই ব্রাউজার' : 'অনলাইন' };
        });
        done();
      }, function () { if (!tm) return; clearTimeout(tm); AD.err = 'অনলাইন ডেটা পড়া যায়নি — শুধু এই ব্রাউজারের ইউজার দেখানো হচ্ছে।'; done(); });
    } catch (e) { if (tm) clearTimeout(tm); done(); }
  }
  function ago(t) {
    if (!t) return '—'; var m = Math.round((Date.now() - t) / 60000);
    if (m < 1) return 'এইমাত্র'; if (m < 60) return bn(m) + ' মিনিট আগে'; var h = Math.round(m / 60); if (h < 24) return bn(h) + ' ঘণ্টা আগে';
    var d = Math.round(h / 24); return bn(d) + ' দিন আগে';
  }
  function ustat(d) {
    var done = 0, seen = 0, ok = 0, wr = 0, k; d = d || {};
    for (k in (d.done || {})) if (byId[k]) done++;
    for (k in (d.seen || {})) if (byId[k]) seen++;
    for (k in (d.res || {})) { var r = d.res[k]; if (r) { ok += r.ok || 0; wr += r.wrong || 0; } }
    var ex = (d.exams || []).filter(function (e) { return e.kind !== 'p'; }).sort(function (a, b) { return b.at - a.at; });
    return { done: done, seen: seen, acc: ok + wr ? Math.round(ok / (ok + wr) * 100) : null, nq: ok + wr, ex: ex, last: byId[d.last] };
  }
  function renderAdmin() {
    if (!ME || !ME.admin) { location.hash = 'home'; return; }
    if (!AD.users && !AD.loading) { loadUsers(); }
    var head = '<header class="top"><div class="tl"><p class="crumb"><a href="#home">হোম</a> › অ্যাডমিন</p><h1>সব ইউজারের অগ্রগতি</h1></div>'
      + '<div class="tr"><button type="button" class="btn" data-adact="reload">↻ নতুন করে আনুন</button><button type="button" class="btn" data-adact="logout">লগআউট</button></div></header>';
    if (!AD.users) { $('main').innerHTML = head + '<div class="loading"><span class="sp"></span>ইউজারদের ডেটা আনা হচ্ছে…</div>'; return; }
    var q = AD.q.trim().toLowerCase(), now = Date.now();
    var list = AD.users.map(function (u) { u.s = ustat(u.d); return u; })
      .filter(function (u) { return !q || String(u.name).toLowerCase().indexOf(q) > -1; })
      .sort(function (a, b) { return (b.d.upd || 0) - (a.d.upd || 0); });
    var today = AD.users.filter(function (u) { return now - (u.d.upd || 0) < 864e5; }).length;
    var week = AD.users.filter(function (u) { return now - (u.d.upd || 0) < 7 * 864e5; }).length;
    var tex = 0; AD.users.forEach(function (u) { tex += (u.d.exams || []).filter(function (e) { return e.kind !== 'p'; }).length; });
    var rows = list.map(function (u) {
      var s = u.s, le = s.ex[0], open = AD.open === u.id;
      var h = '<button type="button" class="arow' + (open ? ' on' : '') + '" data-aduser="' + esc(u.id) + '" aria-expanded="' + open + '">'
        + '<span class="an"><b>' + esc(u.name) + '</b><small>' + ago(u.d.upd) + ' · ' + esc(u.where) + '</small></span>'
        + '<span class="ac"><small>পড়া শেষ</small><b>' + bn(s.done) + '</b></span>'
        + '<span class="ac"><small>খোলা</small><b>' + bn(s.seen) + '</b></span>'
        + '<span class="ac"><small>প্র্যাকটিস</small><b>' + (s.acc == null ? '—' : bn(s.acc) + '%') + '</b></span>'
        + '<span class="ac"><small>মডেল টেস্ট</small><b>' + bn(s.ex.length) + (le ? ' · ' + bn(le.marks) + '/' + bn(le.n) : '') + '</b></span></button>';
      if (open) {
        var g = G.map(function (gr) {
          var all = 0, dn = 0; topicsOf(gr.id).forEach(function (t) { subsOf(t.id).forEach(function (x) { all++; if ((u.d.done || {})[x.id]) dn++; }); });
          var pc = all ? Math.round(dn / all * 100) : 0;
          return '<div class="hrow"><span class="hn"><b>' + esc(gr.name) + '</b><small>' + bn(dn) + '/' + bn(all) + ' সাবটপিক</small></span><span class="hb"><i class="' + (pc >= 60 ? 'g' : pc >= 25 ? 'a' : 'r') + '" style="width:' + pc + '%"></i></span><span class="hp">' + bn(pc) + '%</span><span class="hc"></span></div>';
        }).join('');
        var ex = s.ex.slice(0, 10).map(function (e) {
          var d = new Date(e.at); return '<li><b>' + esc(e.title) + '</b> — ' + bn(e.marks) + '/' + bn(e.n) + ' <small>(' + bn(e.ok) + ' সঠিক, ' + bn(e.wrong) + ' ভুল · ' + bn(d.getDate()) + '/' + bn(d.getMonth() + 1) + ')</small></li>';
        }).join('');
        var weak = Object.keys(u.d.res || {}).filter(function (k) { var r = u.d.res[k]; return byId[k] && r && r.ok + r.wrong > 0 && r.ok / (r.ok + r.wrong) < 0.5; }).slice(0, 8)
          .map(function (k) { return '<span class="chip">' + esc(byId[k].name) + '</span>'; }).join('');
        h += '<div class="adet"><p class="muted">শেষ পড়া: <b>' + (s.last ? esc(s.last.name) : '—') + '</b> · প্র্যাকটিসে মোট ' + bn(s.nq) + ' প্রশ্নের উত্তর</p>'
          + '<div class="hist">' + g + '</div>'
          + (ex ? '<h3 class="h3">মডেল টেস্ট (সর্বশেষ ১০টি)</h3><ul class="alist">' + ex + '</ul>' : '<p class="muted">এখনো কোনো মডেল টেস্ট দেননি।</p>')
          + (weak ? '<h3 class="h3">দুর্বল সাবটপিক</h3><div class="chips">' + weak + '</div>' : '') + '</div>';
      }
      return h;
    }).join('');
    $('main').innerHTML = head + '<div class="res">'
      + (AD.err ? '<div class="key warn"><span class="ki" aria-hidden="true">!</span><p>' + esc(AD.err) + '</p></div>' : '')
      + '<div class="kpis"><div class="kpi"><small>মোট ইউজার</small><b>' + bn(AD.users.length) + '</b><span>নাম দিয়ে ঢুকেছেন</span></div>'
      + '<div class="kpi"><small>সক্রিয়</small><b>' + bn(today) + '</b><span>গত ২৪ ঘণ্টায় · ৭ দিনে ' + bn(week) + '</span></div>'
      + '<div class="kpi a"><small>মোট মডেল টেস্ট</small><b>' + bn(tex) + '</b><span>সব ইউজার মিলিয়ে</span></div></div>'
      + '<label class="srch adsrch"><span class="sr">ইউজার খুঁজুন</span><input id="adq" type="search" placeholder="নাম দিয়ে খুঁজুন…" value="' + esc(AD.q) + '" autocomplete="off"></label>'
      + '<section class="card"><div class="alist2">' + (rows || '<p class="muted">কোনো ইউজার পাওয়া যায়নি।</p>') + '</div></section></div>';
  }

  function enter(name) {
    if (String(name || '').trim().toLowerCase() === 'admin') { renderAdminPw(); return; }
    if (!login(name)) { U.toast('নাম লিখুন'); return; } closeGate(); U.toast('স্বাগতম, ' + ME.name + '!'); location.hash = P.last && byId[P.last] ? U.toHash(P.last) : 'home'; route(); }

  /* ---------- আমার প্রোফাইল ---------- */
  function renderProfile() {
    if (!ME) return renderLogin();
    var n = 0, seen = 0; ORDER.forEach(function (id) { if (P.done[id]) n++; if (P.seen[id]) seen++; });
    var tOk = 0, tW = 0, np = 0; for (var k in P.res) if (byId[k]) { tOk += P.res[k].ok; tW += P.res[k].wrong; np++; }
    var acc = tOk + tW ? Math.round(tOk / (tOk + tW) * 100) : 0, last = byId[P.last];
    var h = '<header class="top"><div class="tl"><p class="crumb"><a href="#home">হোম</a> › আমার প্রোফাইল</p><h1>' + esc(ME.name) + '</h1></div>'
      + '<div class="tr"><button type="button" class="btn danger" data-pact="logout">লগআউট</button><button type="button" class="btn" data-pact="switch">অন্য নামে ঢুকুন</button></div></header><div class="res">'
      + '<div class="kpis"><div class="kpi"><small>পড়া শেষ</small><b>' + bn(n) + '/' + bn(ORDER.length) + '</b><span>সাবটপিক</span></div>'
      + '<div class="kpi"><small>খোলা হয়েছে</small><b>' + bn(seen) + '</b><span>সাবটপিক</span></div>'
      + '<div class="kpi a"><small>প্র্যাকটিস</small><b>' + bn(np) + '</b><span>সাবটপিক · নির্ভুলতা ' + bn(acc) + '%</span></div></div>'
      + (last ? '<a class="cont pcont" href="#' + U.toHash(last.id) + '"><span><small>যেখানে থেমেছিলেন</small><b>' + esc(last.name) + '</b></span><span class="go">পড়ুন →</span></a>' : '')
      + '<section class="card"><div class="ch"><h2>বিষয় অনুযায়ী অগ্রগতি</h2></div><div class="hist">' + G.map(function (g) {
        var all = 0, dn = 0, sn = 0, first = null;
        topicsOf(g.id).forEach(function (t) { subsOf(t.id).forEach(function (s) { all++; if (P.done[s.id]) dn++; else if (P.seen[s.id]) sn++; if (!first && !P.done[s.id]) first = s.id; }); });
        var pc = all ? Math.round(dn / all * 100) : 0, c = pc >= 80 ? 'g' : pc >= 30 ? 'a' : 'r';
        return '<a class="hrow" href="#' + (first ? U.toHash(first) : 'home') + '"><span class="hn"><b>' + esc(g.name) + '</b><small>' + bn(dn) + ' শেষ · ' + bn(sn) + ' চলমান · মোট ' + bn(all) + '</small></span>'
          + '<span class="hb"><i class="' + c + '" style="width:' + pc + '%"></i></span><span class="hp ' + c + '">' + bn(pc) + '%</span><span class="hc"></span></a>';
      }).join('') + '</div></section>'
      + '<p class="fine">অগ্রগতি “' + esc(ME.name) + '” নামে ' + (window.claude ? 'এই ব্রাউজারে ও অনলাইনে জমা থাকে। অন্য ডিভাইসে একই নাম দিয়ে ঢুকলে সব ফিরে পাবেন।' : 'এই ব্রাউজারে জমা থাকে।') + '</p>'
      + '<button type="button" class="btn danger xlogout" data-pact="logout">লগআউট</button><p class="fine">লগআউট করলে অগ্রগতি মুছে যায় না — একই নামে আবার ঢুকলে সব ফিরে পাবেন।</p></div>';
    $('main').innerHTML = h;
  }

  /* ---------- মডেল টেস্ট ---------- */
  var ENG_GR = ['t_eparts', 't_earticle', 't_etense', 't_esva', 't_evoice', 't_enarr', 't_eprep', 't_eclause', 't_etrans', 't_ecorr', 't_evocab', 't_eidiom'];
  var MATH = ['t_marith', 't_malg', 't_mgeo', 't_mapt'], NSI_T = ['t_nsi_ad', 't_nsi_fo', 't_nsi_st'];
  /* NSI (AD ও ফিল্ড অফিসার) বাছাই পরীক্ষার ধাঁচ: বাংলা ৩০ · ইংরেজি ২৫ · গণিত ২৫ · সাধারণ জ্ঞান ২০ — ১০০ প্রশ্ন, ৬০ মিনিট */
  var NSI100 = [
    ['বাংলা', ['t_bbyakaran', 't_bbanan', 't_bshobdo', 't_bsah1', 't_bsah2'], 30], ['ইংরেজি', ENG_GR.concat(['t_elit']), 25],
    ['গণিত', ['t_marith', 't_malg', 't_mgeo', 't_mmental'], 25],
    ['সাধারণ জ্ঞান', ['t_nsi_ad', 't_mukti', 't_sangbidhan', 't_bdgeo', 't_bdeco', 't_countries', 't_orgs', 't_intl_org', 't_curnat', 't_curint', 't_ict'], 20]
  ];
  /* প্রতিটি অংশ: [নাম, টপিকগুলো, প্রশ্নসংখ্যা (পূর্ণাঙ্গ পরীক্ষায়)] */
  var BCS200 = [
    ['বাংলা ভাষা', ['t_bbyakaran', 't_bbanan', 't_bshobdo'], 15], ['বাংলা সাহিত্য', ['t_bsah1', 't_bsah2', 't_psc11', 't_chars'], 20],
    ['English Language', ENG_GR, 20], ['English Literature', ['t_elit'], 15],
    ['বাংলাদেশ বিষয়াবলি', ['t_bd_anc', 't_bd_brit', 't_bd_pak', 't_mukti', 't_bd_post', 't_sangbidhan', 't_bd_admin', 't_bdgeo', 't_bdeco', 't_bdhist', 't_bd_misc', 't_curnat'], 30],
    ['আন্তর্জাতিক বিষয়াবলি', ['t_orgs', 't_intl_org', 't_world_hist', 't_countries', 't_curint'], 20],
    ['ভূগোল ও দুর্যোগ', ['t_geo_phys', 't_geo_world', 't_env', 't_disaster'], 10],
    ['সাধারণ বিজ্ঞান', ['t_gensci', 't_energy'], 15], ['কম্পিউটার ও ICT', ['t_ict'], 15],
    ['গাণিতিক যুক্তি', MATH, 15], ['মানসিক দক্ষতা', ['t_mmental'], 15],
    ['নৈতিকতা ও সুশাসন', ['t_eth_val', 't_eth_gov'], 10]
  ];
  var PRESETS = [
    { id: 'bcs200', name: 'পূর্ণাঙ্গ বিসিএস প্রিলি', sub: '২০০ প্রশ্ন · ১২০ মিনিট · বিসিএস সিলেবাসের নম্বর-বণ্টন', parts: BCS200, scale: 1, full: true },
    { id: 'bcs100', name: 'হাফ মডেল টেস্ট', sub: '১০০ প্রশ্ন · ৬০ মিনিট · একই বণ্টনের অর্ধেক', parts: BCS200, scale: 0.5, full: true },
    { id: 'nsi100', name: 'NSI সহকারী পরিচালক (AD) মডেল টেস্ট', sub: '১০০ প্রশ্ন · ৬০ মিনিট · বাংলা ৩০, ইংরেজি ২৫, গণিত ২৫, সাধারণ জ্ঞান ২০', parts: NSI100, scale: 1, full: true },
    { id: 'nsimix', name: 'NSI বিগত প্রশ্ন (মিশ্র)', tids: NSI_T, past: 'NSI বিগত প্রশ্ন' },
    { id: 'bsah', name: 'বাংলা সাহিত্য', tids: ['t_bsah1', 't_bsah2', 't_psc11', 't_chars'] },
    { id: 'psc11', name: 'পিএসসির ১১ জন কবি-সাহিত্যিক', tids: ['t_psc11'] },
    { id: 'chars', name: 'সাহিত্যের চরিত্র (বাংলা ও English)', tids: ['t_chars', 't_echars'] },
    { id: 'bbyak', name: 'বাংলা ব্যাকরণ', tids: ['t_bbyakaran', 't_bbanan', 't_bshobdo'] },
    { id: 'elit', name: 'English Literature', tids: ['t_elit', 't_echars'] },
    { id: 'egram', name: 'English Grammar & Vocabulary', tids: ENG_GR.concat(['t_eshort', 't_evdrill']) },
    { id: 'pastmix', name: 'বিগত বিসিএসের আসল প্রশ্ন (মিশ্র)', tids: ['t_past_bcs'], past: true },
    { id: 'bd', name: 'বাংলাদেশ বিষয়াবলি', g: 'g_bd' }, { id: 'intl', name: 'আন্তর্জাতিক বিষয়াবলি', g: 'g_intl' },
    { id: 'geo', name: 'ভূগোল, পরিবেশ ও দুর্যোগ', g: 'g_geo' }, { id: 'sci', name: 'সাধারণ বিজ্ঞান', tids: ['t_gensci', 't_energy'] },
    { id: 'ict', name: 'কম্পিউটার ও ICT', tids: ['t_ict'] }, { id: 'math', name: 'গাণিতিক যুক্তি', tids: MATH.concat(['t_mshort', 't_mdrill']) },
    { id: 'mental', name: 'মানসিক দক্ষতা', tids: ['t_mmental'] }, { id: 'eth', name: 'নৈতিকতা ও সুশাসন', g: 'g_ethics' },
    { id: 'law', name: 'আইন', g: 'g_law' }, { id: 'bank', name: 'ব্যাংকিং ও অর্থনীতি', g: 'g_bank' },
    { id: 'cur', name: 'সাম্প্রতিক ঘটনাবলি', g: 'g_current' }, { id: 'sport', name: 'খেলাধুলা ও পুরস্কার', g: 'g_sports' }
  ];
  /* প্রতিটি বিগত প্রশ্নপত্র = একটি পূর্ণ পরীক্ষা, প্রশ্নপত্রের ক্রমে */
  subsOf('t_past_bcs').forEach(function (s) { PRESETS.push({ id: 'pp_' + s.id, name: s.name, sids: [s.id], tids: ['t_past_bcs'], paper: true, n: s.nq || 0 }); });
  NSI_T.forEach(function (t) { subsOf(t).forEach(function (s) { if (s.paper) PRESETS.push({ id: 'pp_' + s.id, name: s.name, sids: [s.id], tids: [t], paper: true, nsi: true, n: s.nq || 0 }); }); });
  function presetTids(p) {
    if (p.parts) { var a = []; p.parts.forEach(function (x) { a = a.concat(x[1]); }); return a; }
    if (p.g) return topicsOf(p.g).map(function (t) { return t.id; });
    return p.tids.filter(function (t) { return topicOf[t]; });
  }
  function poolCount(tids) { var n = 0; tids.forEach(function (t) { subsOf(t).forEach(function (s) { n += s.nq || 0; }); }); return n; }
  var EX = null, EXR = null, exTimer = null;
  var XS = { pick: 'bcs200', n: 50, neg: true, rf: 'w', one: U.store.get('bcsn-one', 0), rq: 'a' };
  /* চলমান পরীক্ষা ও শেষ ফলাফল প্রতিটি ইউজারের আলাদা */
  function exSave() { if (ME) U.store.set('bcsn-exam-' + ME.id, EX); }
  function loadEx() {
    EX = null; EXR = null; if (!ME || ME.admin) return;
    var old = U.store.get('bcsn-exam', null), last = U.store.get('bcsn-exam-last', null);
    if (old) { if (!U.store.get('bcsn-exam-' + ME.id, null)) U.store.set('bcsn-exam-' + ME.id, old); U.store.set('bcsn-exam', null); }
    var hit = last && (P.exams || []).filter(function (e) { return e.at === last.at; })[0];   /* পুরোনো ফলাফল যাঁর, তাঁর কাছেই যায় */
    if (hit) {
      U.store.set('bcsn-exam-last-' + ME.id, last); U.store.set('bcsn-exam-last', null);
      if (!hit.d) { hit.d = packD(last.qs, last.ans); hit.sub = last.sub || ''; hit.kind = last.sub ? 't' : 'm'; save(); recalc(hit.d.s); }
    }
    EX = U.store.get('bcsn-exam-' + ME.id, null); EXR = U.store.get('bcsn-exam-last-' + ME.id, null);
  }
  function shuffle(a) { for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  function mcqsOf(tids) {
    var out = [];
    tids.forEach(function (tid) { subsOf(tid).forEach(function (s) {
      var b = BODY[s.id]; if (!b) return;
      (b.questions || []).forEach(function (o) { if (o.opts && o.opts.length >= 2 && o.opts.indexOf(o.a) > -1) out.push({ o: o, sid: s.id }); });
    }); });
    return out;
  }
  /* স্মার্ট বাছাই: আসল বিগত প্রশ্ন ~অর্ধেক, আগে না-আসা প্রশ্ন আগে, আগের ভুল ও দুর্বল সাবটপিক বেশি,
     আর এক সাবটপিক থেকে বেশি নয় — যাতে পুরো সিলেবাস ছড়িয়ে আসে */
  function qkey(o) { return hashId(String(o.q || '') + '|' + String(o.a || '')); }
  function xmem(kind) { return ME ? U.store.get('bcsn-x' + kind + '-' + ME.id, {}) : {}; }
  function xmemSet(kind, m, cap) {
    if (!ME) return; var ks = Object.keys(m);
    if (ks.length > cap) { ks.sort(function (a, b) { return m[a] - m[b]; }); ks.slice(0, ks.length - cap).forEach(function (k) { delete m[k]; }); }
    U.store.set('bcsn-x' + kind + '-' + ME.id, m);
  }
  function smartPick(pool, k) {
    if (pool.length <= k) return shuffle(pool.slice());
    var seen = xmem('seen'), wrong = xmem('wrong');
    pool.forEach(function (c) {
      var key = qkey(c.o), w = 1;
      if (c.o.src) w *= 2.2;                 // আসল বিগত পরীক্ষার প্রশ্ন
      if (!seen[key]) w *= 3; else w *= 1 / (1 + Math.max(0, 10 - (Date.now() - seen[key]) / 864e5) / 5);
      if (wrong[key]) w *= 2.5;              // আগের মডেল টেস্টে ভুল করেছিলেন
      if (level(c.sid) === 'w') w *= 1.6;
      c.r = Math.pow(Math.random(), 1 / w);   // ওজনযুক্ত এলোমেলো (Efraimidis–Spirakis)
    });
    pool.sort(function (a, b) { return b.r - a.r; });
    var nsub = {}, subs = 0; pool.forEach(function (c) { if (!nsub[c.sid]) { nsub[c.sid] = 1; subs++; } });
    var cap = Math.max(2, Math.ceil(k / Math.max(1, subs)) + 1), cnt = {}, out = [], rest = [];
    pool.forEach(function (c) {
      if (out.length >= k) return;
      if ((cnt[c.sid] || 0) < cap) { cnt[c.sid] = (cnt[c.sid] || 0) + 1; out.push(c); } else rest.push(c);
    });
    for (var i = 0; out.length < k && i < rest.length; i++) out.push(rest[i]);
    return shuffle(out);
  }
  /* সব ধরনের পরীক্ষা এখান দিয়ে শুরু হয়। back: বাতিল করলে যেখানে ফিরবে */
  function begin(o, qs) {
    EX = { title: o.title, sub: o.sub || '', top: o.top || '', kind: o.kind || 'm', sp: o.sp, k: o.k || qs.length, min: o.min || 0, full: !!o.full, secs: o.secs || [], ans: {}, mk: {}, cur: 0, neg: o.neg === undefined ? XS.neg : o.neg,
      start: Date.now(), dur: o.dur, back: o.back || (location.hash === '#exam' ? '' : location.hash),
      qs: qs.map(function (x) { var q = x.o; return { q: q.q, opts: q.opts, a: q.a, ex: q.ex || '', note: q.note || '', tag: q.tag || '', src: q.src || '', also: q.also || '', sid: x.sid, part: x.part }; }) };
    exSave(); XS.pal = false; XS.note = false; qsheet(false);
    if (location.hash === '#exam') route(); else location.hash = 'exam';
  }
  /* একটি পরীক্ষা চলতে থাকলে নতুনটি শুরুর আগে জিজ্ঞেস করে */
  function guard(go) {
    if (!EX || exLeft() <= 0) { EX = null; go(); return; }
    var d = document.createElement('div'); d.className = 'xconfirm'; d.id = 'xguard';
    d.innerHTML = '<div class="xcbox xc2" role="dialog" aria-modal="true" aria-labelledby="xgT"><h3 id="xgT">একটি পরীক্ষা চলছে</h3><p>“' + esc(EX.title) + '” এখনো জমা দেননি। নতুনটি শুরু করলে সেটি বাতিল হবে, ফলাফলে জমা হবে না।</p><div class="xlv"><button type="button" class="btn pri" data-g="r">চলমানটিতে ফিরে যান</button><button type="button" class="btn danger" data-g="n">বাতিল করে নতুনটি শুরু করুন</button><button type="button" class="xlv-a" data-g="c">কিছু করব না</button></div></div>';
    document.body.appendChild(d); d.querySelector('[data-g="r"]').focus();
    var end = function () { d.remove(); };
    d.addEventListener('keydown', function (e) { if (e.key === 'Escape') end(); });
    d.addEventListener('click', function (e) {
      var g = e.target === d ? 'c' : (e.target.closest('[data-g]') || d).getAttribute('data-g'); if (!g) return; end();
      if (g === 'r') { if (location.hash === '#exam') route(); else location.hash = 'exam'; } else if (g === 'n') { EX = null; exSave(); go(); }
    });
  }
  function markSeen(qs) { var sm = xmem('seen'), now = Date.now(); qs.forEach(function (q) { sm[qkey(q)] = now; }); xmemSet('seen', sm, 6000); }   /* শুধু জমা দিলে */
  function startExam() {
    var p = PRESETS.filter(function (x) { return x.id === XS.pick; })[0]; if (!p) return;
    var tids = presetTids(p);
    $('main').innerHTML = '<div class="state"><span class="sp"></span><h3>প্রশ্নপত্র তৈরি হচ্ছে…</h3><p>প্রশ্নব্যাংক থেকে এলোমেলোভাবে প্রশ্ন বাছাই করা হচ্ছে।</p></div>';
    Promise.all(tids.map(function (t) { return loadTopic(t).catch(function () {}); })).then(function () {
      var qs = [], secs = [];
      if (p.sids) {
        p.sids.forEach(function (sid) { ((BODY[sid] || {}).questions || []).forEach(function (o) { if (o.opts && o.opts.indexOf(o.a) > -1) qs.push({ o: o, sid: sid, part: (byId[sid] || {}).name || '' }); }); });
      } else if (p.parts) {
        p.parts.forEach(function (x) {
          var k = Math.round(x[2] * p.scale), pool = smartPick(mcqsOf(x[1]), k);
          pool.forEach(function (q) { q.part = x[0]; qs.push(q); });
          secs.push([x[0], pool.length]);
        });
      } else {
        qs = smartPick(mcqsOf(tids), XS.n);
        qs.forEach(function (q) { q.part = p.past ? (typeof p.past === 'string' ? p.past : 'বিগত বিসিএসের প্রশ্ন') : topicOf[byId[q.sid].topicId].name; });
      }
      if (!qs.length) { $('main').innerHTML = '<div class="state"><h3>প্রশ্ন পাওয়া যায়নি</h3><p>ইন্টারনেট সংযোগ দেখে আবার চেষ্টা করুন।</p><a class="btn" href="#exam">ফিরে যান</a></div>'; return; }
      begin({ title: p.name, kind: 'm', full: p.full || p.paper, secs: secs, dur: Math.round(qs.length * 36), back: '#exam' }, qs);
    });
  }
  /* ---------- ৫২তম বিশেষ বিসিএস (প্রশাসন ও পুলিশ) ----------
     বিষয়, নম্বর ও সময় PSC-র ২৯ ডিসেম্বর ২০২৬-এর বিজ্ঞপ্তি অনুযায়ী: ৫ বিষয় × ৩০ = ১৫০ প্রশ্ন, ৯০ মিনিট, ভুলে −০.৫০।
     বিজ্ঞান, ICT, ভূগোল, নৈতিকতা ও মানসিক দক্ষতা এই MCQ-তে নেই, তাই এখানেও নেই। */
  var SP52 = [
    ['বাংলা', ['t_bbyakaran', 't_bbanan', 't_bshobdo', 't_bsah1', 't_bsah2', 't_psc11', 't_chars'], 'g_bangla'],
    ['ইংরেজি', ENG_GR.concat(['t_elit']), 'g_eng'],
    ['বাংলাদেশ বিষয়াবলি', ['t_bd_anc', 't_bd_brit', 't_bd_pak', 't_mukti', 't_bd_post', 't_sangbidhan', 't_bd_admin', 't_bdgeo', 't_bdeco', 't_bdhist', 't_bd_misc'], 'g_bd'],
    ['আন্তর্জাতিক বিষয়াবলি', ['t_orgs', 't_intl_org', 't_world_hist', 't_countries'], 'g_intl'],
    ['গাণিতিক যুক্তি', ['t_marith', 't_malg', 't_mgeo'], 'g_math']
  ];
  var SPN = 20, SPS = { on: [1, 1, 1, 1, 1], n: 30, min: 0, src: 'real' }, SPO = {};
  /* একটি বিষয়ের সব প্রশ্ন, সব সাবটপিক থেকে পালা করে, সবার জন্য একই নির্দিষ্ট ক্রমে; তাই ২০টি মডেল টেস্টে কোনো প্রশ্ন দুবার আসে না */
  function sp52Pool(i, real) {
    var key = i + (real ? 'r' : 'a'); if (SPO[key]) return SPO[key];
    var bk = [], seen = {}, out = [];
    SP52[i][1].forEach(function (tid) { subsOf(tid).forEach(function (s) {
      var a = []; subPool(s.id).forEach(function (o) {
        if (o.opts.length < 4 || (real && !o.src)) return;
        var k = String(o.q + '|' + o.a).replace(/[‘’'"“”.,;:!?।\s()\-–—]/g, '').toLowerCase(); if (seen[k]) return; seen[k] = 1; a.push({ o: o, sid: s.id, h: hashId('52' + k) });
      });
      if (a.length) bk.push({ h: hashId(s.id), q: a.sort(function (x, y) { return x.h < y.h ? -1 : 1; }) });
    }); });
    bk.sort(function (x, y) { return x.h < y.h ? -1 : 1; });
    for (var r = 0, any = true; any; r++) { any = false; bk.forEach(function (b) { if (b.q[r]) { any = true; out.push(b.q[r]); } }); }
    return SPO[key] = out;
  }
  /* no: ১–২০ নির্দিষ্ট মডেল টেস্ট; 0: নিজের মতো; subs: কোন বিষয়গুলো */
  function start52(no, subs, n, min, real) {
    var tids = []; subs.forEach(function (i) { tids = tids.concat(SP52[i][1]); });
    $('main').innerHTML = '<div class="state"><span class="sp"></span><h3>প্রশ্নপত্র তৈরি হচ্ছে…</h3></div>';
    Promise.all(tids.map(loadTopic)).then(function () {
      var qs = [], secs = [];
      subs.forEach(function (i) {
        var P2 = sp52Pool(i, real || !!no), a = no ? P2.slice((no - 1) * 30, no * 30) : smartPick(P2.slice(), n);
        a.forEach(function (x) { qs.push({ o: x.o, sid: x.sid, part: SP52[i][0] }); }); secs.push([SP52[i][0], a.length]);
      });
      var all = subs.length === 5;
      begin({ title: '৫২তম বিশেষ বিসিএস: ' + (no ? 'মডেল টেস্ট ' + bn(no) : all ? 'নিজের মতো টেস্ট' : subs.map(function (i) { return SP52[i][0]; }).join(', ')), kind: 'm', sp: no, full: all, secs: secs, min: min, dur: min ? min * 60 : qs.length * 36, neg: no ? true : XS.neg, back: '#bcs52' }, qs);
    }, function () { U.toast('ইন্টারনেট সংযোগ দেখুন'); render52(); });
  }
  function sp52Bar() {
    var c = SPS.on.reduce(function (a, b) { return a + b; }, 0), q = c * SPS.n;
    return { c: c, q: q, min: SPS.min || Math.ceil(q * 0.6) };
  }
  function render52() {
    var mine = tests().filter(function (e) { return e.sp !== undefined; }), best = {}, b = sp52Bar(), mx = null;
    mine.forEach(function (e) { if (e.sp && (!best[e.sp] || e.marks > best[e.sp].marks)) best[e.sp] = e; if (e.sp && (!mx || e.marks > mx.marks)) mx = e; });
    var sets = ''; for (var i = 1; i <= SPN; i++) sets += '<button type="button" class="sp-t' + (best[i] ? ' dn' : '') + '" data-sp="' + i + '"><small>মডেল টেস্ট</small><b>' + bn(i) + '</b><span>' + (best[i] ? 'সেরা ' + bn(best[i].marks) + '/' + bn(best[i].n) : 'এখনো দেননি') + '</span></button>';
    var ok = 0, dn = 0; mine.forEach(function (e) { ok += e.ok; dn += e.ok + e.wrong; });
    $('main').innerHTML = '<header class="sp-hd"><p class="crumb"><a href="#home">হোম</a> › <a href="#exam">মডেল টেস্ট</a></p><h1>৫২তম বিশেষ বিসিএস</h1><p>প্রশাসন ও পুলিশ ক্যাডার। শুধু PSC-র বলা ৫টি বিষয়ের প্রশ্ন, আর কিছু নয়।</p>'
      + '<dl class="sp-f"><div><dt>প্রশ্ন</dt><dd>১৫০</dd></div><div><dt>সময়</dt><dd>৯০ মি.</dd></div><div><dt>প্রতি বিষয়ে</dt><dd>৩০</dd></div><div><dt>ভুলে</dt><dd>−০.৫০</dd></div></dl></header><div class="res sp52">'
      + '<section><h2 class="h2">মডেল টেস্ট</h2><p class="muted">প্রতিটিতে ৫ বিষয়ের ৩০টি করে, মোট ১৫০টি আগের পরীক্ষায় আসা প্রশ্ন। ২০টি টেস্টে কোনো প্রশ্ন দুবার নেই।</p><div class="sp-g">' + sets + '</div></section>'
      + '<section class="card sp-c"><h2>নিজের মতো টেস্ট বানান</h2><div class="sp-r"><span class="sp-l">বিষয়</span><div class="sp-ch">' + SP52.map(function (x, i) { return '<button type="button" data-spo="' + i + '" aria-pressed="' + !!SPS.on[i] + '">' + x[0] + '</button>'; }).join('') + '</div></div>'
      + '<div class="sp-r"><span class="sp-l">প্রতি বিষয়ে প্রশ্ন</span><div class="seg" role="group" aria-label="প্রতি বিষয়ে প্রশ্ন">' + [5, 10, 20, 30, 50].map(function (n) { return '<button type="button" data-spn="' + n + '" aria-pressed="' + (SPS.n === n) + '">' + bn(n) + '</button>'; }).join('') + '</div></div>'
      + '<div class="sp-r"><label class="sp-l" for="spMin">সময় (মিনিট)</label><input id="spMin" class="sp-m" type="text" inputmode="numeric" maxlength="4" value="' + bn(b.min) + '"><span class="muted">আসল পরীক্ষার গতিতে ' + bn(Math.ceil(b.q * 0.6)) + ' মিনিট</span></div>'
      + '<div class="sp-r"><span class="sp-l">প্রশ্নের উৎস</span><div class="seg" role="group" aria-label="প্রশ্নের উৎস"><button type="button" data-spr="real" aria-pressed="' + (SPS.src === 'real') + '">আগের পরীক্ষার প্রশ্ন</button><button type="button" data-spr="all" aria-pressed="' + (SPS.src === 'all') + '">সব প্রশ্ন</button></div></div>'
      + '<label class="xchk"><input type="checkbox" data-xopt="neg"' + (XS.neg ? ' checked' : '') + '> ভুল উত্তরে ০.৫০ নম্বর কাটা যাবে</label>'
      + '<button type="button" class="btn pri xgo" data-sp="0"' + (b.c ? '' : ' disabled') + '>' + (b.c ? bn(b.q) + ' প্রশ্ন, ' + bn(b.q) + ' নম্বরের টেস্ট শুরু করুন' : 'অন্তত একটি বিষয় বাছুন') + '</button></section>'
      + '<section><h2 class="h2">বিষয়ভিত্তিক প্রশ্নব্যাংক</h2><div class="sp-b">' + SP52.map(function (x, i) {
        return '<article style="' + pal(x[2]) + '"><h3>' + x[0] + '</h3><p>' + bn(poolCount(x[1]).toLocaleString('en-IN')) + 'টি প্রশ্ন</p><button type="button" data-spb="' + i + '">৩০ প্রশ্নের টেস্ট, ১৮ মিনিট</button><details><summary>টপিক ও নোট</summary><ul>' + x[1].map(function (t) { var a = subsOf(t); return a.length ? '<li><b>' + esc(topicOf[t].name) + '</b>' + a.map(function (z) { return '<a href="#' + U.toHash(z.id) + '">' + esc(z.name) + '</a>'; }).join('') + '</li>' : ''; }).join('') + '</ul></details></article>';
      }).join('') + '</div></section>'
      + (mine.length ? '<section><h2 class="h2">এই পরীক্ষার ফলাফল</h2><div class="kpis"><div class="kpi"><small>টেস্ট দিয়েছেন</small><b>' + bn(mine.length) + '</b></div><div class="kpi"><small>নির্ভুলতা</small><b>' + bn(dn ? Math.round(ok / dn * 100) : 0) + '%</b><span>যতগুলোর উত্তর দিয়েছেন</span></div>' + (mx ? '<div class="kpi"><small>পূর্ণ মডেল টেস্টে সেরা নম্বর</small><b>' + bn(mx.marks) + '</b><span>' + bn(mx.n) + '-এর মধ্যে</span></div>' : '') + '</div><div class="card hl">' + mine.slice(0, 20).map(histRow).join('') + '</div></section>' : '')
      + '<section class="sp-n"><h2>তথ্যসূত্র</h2><p>বিষয়, নম্বর ও সময় PSC-র ২৯ ডিসেম্বর ২০২৬-এর বিজ্ঞপ্তি নিয়ে <a href="https://www.tbsnews.net/bangladesh/52nd-special-bcs-recruit-700-admin-police-cadres-exam-carries-300-marks-1646686" target="_blank" rel="noopener">TBS</a> ও <a href="https://en.prothomalo.com/youth/employment/fpdudpk2nj" target="_blank" rel="noopener">প্রথম আলো</a>র খবর থেকে নেওয়া। PSC বিষয়ের নাম দিয়েছে, টপিক ধরে আলাদা তালিকা এখনো পাইনি; তাই প্রতিটি বিষয়ের ভেতরের টপিকগুলো এই সাইটের নোট অনুযায়ী সাজানো।</p>'
      + '<p>আবেদন ১০ থেকে ৩১ জানুয়ারি ২০২৭, MCQ হতে পারে মার্চ ২০২৭-এ। MCQ-র বাইরে আছে ৫০ নম্বরের বুদ্ধিমত্তা পরীক্ষা ও ১০০ নম্বরের মৌখিক। আবেদনের আগে <a href="http://www.bpsc.gov.bd" target="_blank" rel="noopener">bpsc.gov.bd</a>-তে মূল বিজ্ঞপ্তি মিলিয়ে নিন।</p></section></div>';
  }
  document.addEventListener('click', function (e) {
    if (S.view !== 'bcs52') return; var t, y = window.scrollY, again = function () { render52(); window.scrollTo(0, y); };
    if ((t = e.target.closest('[data-sp]'))) {
      var no = +t.getAttribute('data-sp'), on = []; SPS.on.forEach(function (v, i) { if (v) on.push(i); });
      guard(function () { if (no) start52(no, [0, 1, 2, 3, 4], 30, 0, true); else start52(0, on, SPS.n, SPS.min, SPS.src === 'real'); });
    } else if ((t = e.target.closest('[data-spb]'))) { var bi = +t.getAttribute('data-spb'); guard(function () { start52(0, [bi], 30, 0, true); }); }
    else if ((t = e.target.closest('[data-spo]'))) { var i = +t.getAttribute('data-spo'); SPS.on[i] = SPS.on[i] ? 0 : 1; SPS.min = 0; again(); }
    else if ((t = e.target.closest('[data-spn]'))) { SPS.n = +t.getAttribute('data-spn'); SPS.min = 0; again(); }
    else if ((t = e.target.closest('[data-spr]'))) { SPS.src = t.getAttribute('data-spr'); again(); }
  });
  document.addEventListener('input', function (e) { if (e.target.id === 'spMin') SPS.min = Math.min(600, toNum(e.target.value)); });
  /* ---------- সাবটপিকের টেস্ট: পুরো সাবটপিক (সব অংশ মিলিয়ে) বা নোটের একটি অংশ ---------- */
  var TN = 0, TMIN = null;   /* TMIN: নিজে ঠিক করা সময় (মিনিট); null = নিয়মমতো */
  function okQ(o) { return o && o.opts && o.opts.length > 1 && o.opts.indexOf(o.a) > -1; }
  function subPool(sid) { return ((BODY[sid] || {}).questions || []).filter(okQ); }
  /* id সাবটপিকও হতে পারে, পুরো টপিকও */
  function anyPool(id) { return topicOf[id] ? subsOf(id).reduce(function (a, s) { return a.concat(subPool(s.id)); }, []) : subPool(id); }
  function anyName(id) { return ((topicOf[id] || byId[id]) || {}).name || ''; }
  function subSec(sid) { var t = topicOf[sid] || topicOf[(byId[sid] || {}).topicId] || {}; return t.groupId === 'g_math' || t.groupId === 'g_iba' ? 60 : 36; }   /* অঙ্কে প্রতি প্রশ্নে ৬০ সেকেন্ড, বাকিতে ৩৬ */
  /* নোটের অংশ (## শিরোনাম) ও তার প্রশ্ন; মিলটি tools/sections.js আগেই করে রাখে */
  function secsOf(sid) {
    var b = BODY[sid] || {}, q = b.questions || [], hs = [];
    if (!b.sec) return [];
    String(b.detail || '').split('\n').forEach(function (l) { var m = l.match(/^#{2,}\s*(.*)$/); if (m) hs.push(m[1].replace(/==|\*\*|`/g, '').trim()); });
    return b.sec.map(function (ix, i) { return { i: i, t: hs[i] || '', q: ix.map(function (k) { return q[k]; }).filter(okQ) }; });
  }
  function byNew(qs) { var sm = xmem('seen'); return shuffle(qs.slice()).map(function (o, i) { return { o: o, i: i, t: sm[qkey(o)] || 0 }; }).sort(function (a, b) { return a.t - b.t || a.i - b.i; }).map(function (x) { return x.o; }); }
  /* পুরো টপিক: প্রতিটি সাবটপিক থেকে সমান ভাগে; একই প্রশ্ন দুই সাবটপিকে থাকলে একবার */
  function spreadTopic(tid, k) {
    var L = shuffle(subsOf(tid).map(function (s) { return { s: s, q: byNew(subPool(s.id)) }; })), seen = {}, out = [];
    for (var r = 0, any = true; any && out.length < k; r++) { any = false; for (var j = 0; j < L.length && out.length < k; j++) { var o = L[j].q[r]; if (!o) continue; any = true; var h = String(o.q + '|' + o.a).replace(/[‘’'"“”.,;:!?।\s()\-–—]/g, ''); if (seen[h]) continue; seen[h] = 1; out.push({ o: o, sid: L[j].s.id, part: L[j].s.name }); } }
    return shuffle(out);
  }
  /* সাবটপিক: নোটের সব অংশ থেকে পালা করে প্রশ্ন, না-দেখা প্রশ্ন আগে */
  function spread(sid, k) {
    if (topicOf[sid]) return spreadTopic(sid, k);
    var pos = new Map(), S2 = secsOf(sid), bk = {}, out = [];
    S2.forEach(function (x) { x.q.forEach(function (o) { if (!pos.has(o)) pos.set(o, x); }); });
    subPool(sid).forEach(function (o) { var x = pos.get(o), i = x ? x.i : -1; (bk[i] = bk[i] || { t: x ? x.t : 'অন্যান্য', q: [] }).q.push(o); });
    var L = shuffle(Object.keys(bk).map(function (i) { bk[i].q = byNew(bk[i].q); return bk[i]; }));
    for (var r = 0; out.length < k; r++) { var any = false; for (var j = 0; j < L.length && out.length < k; j++) if (L[j].q[r]) { any = true; out.push({ o: L[j].q[r], sid: sid, part: L[j].t }); } if (!any) break; }
    return shuffle(out);
  }
  function testCard(sid) {
    var N = anyPool(sid).length, top = !!topicOf[sid]; if (!N) return '';
    var ns = [25, 50, 100, 200].filter(function (n) { return n < N; }); if (N <= 400) ns.push(N); if (N > 25) ns.unshift(10);
    var pick = ns.indexOf(TN) > -1 ? TN : N <= 60 ? N : 50, per = subSec(sid), ns2 = top ? subsOf(sid).filter(function (s) { return subPool(s.id).length; }).length : 0;
    return '<section class="tcard" data-per="' + per + '" aria-label="' + KIND[top ? 'c' : 't'] + '"><div class="tc-h"><div><b>' + esc(anyName(sid)) + '</b><small>' + (top ? bn(ns2) + 'টি সাবটপিক মিলিয়ে ' : '') + bn(N) + 'টি প্রশ্ন থেকে, এলোমেলো ক্রমে</small></div></div>'
      + '<div class="tc-n" role="group" aria-label="কয়টি প্রশ্ন">' + ns.map(function (n) { return '<button type="button" data-tn="' + n + '" aria-pressed="' + (n === pick) + '">' + (n === N ? 'সব ' : '') + bn(n) + '</button>'; }).join('') + '</div>'
      + '<div class="tc-tm" role="group" aria-label="টেস্টের সময়"><span class="tc-tl">সময়</span><span class="tc-st"><button type="button" data-tmd="-1" aria-label="সময় কমান">−</button><label><input class="tc-min" type="text" inputmode="numeric" maxlength="4" autocomplete="off" aria-label="কত মিনিট" value="' + bn(TMIN || Math.ceil(pick * per / 60)) + '"> মিনিট</label><button type="button" data-tmd="1" aria-label="সময় বাড়ান">+</button></span><small class="tc-pq">' + perTxt(TMIN ? TMIN * 60 / pick : per) + '</small><button type="button" class="tc-au" data-tmauto' + (TMIN ? '' : ' hidden') + '>নিয়মমতো সময়ে ফিরুন</button></div>'
      + '<div class="tc-op"><label><input type="checkbox" data-xopt="neg"' + (XS.neg ? ' checked' : '') + '> ভুলে −০.৫</label></div>'
      + '<button type="button" class="tc-go" data-tgo="' + sid + '"><span>টেস্ট শুরু করুন</span><b>' + bn(TMIN || Math.ceil(pick * per / 60)) + ' মিনিট</b></button></section>';
  }
  /* তালিকা থেকে টেস্ট: কয়টি প্রশ্ন, কত সময়, তারপর শুরু */
  function testDialog(id, from) {
    var old = $('tdlg'); if (old) old.close();
    var d = document.createElement('dialog'); d.id = 'tdlg'; d.className = 'tdlg'; d.setAttribute('aria-label', anyName(id) + ': টেস্ট');
    d.innerHTML = '<div class="td-w"><div class="loading"><span class="sp"></span>লোড হচ্ছে…</div></div>'; document.body.appendChild(d);
    d.addEventListener('close', function () { d.remove(); if (from && from.isConnected) from.focus({ preventScroll: true }); });
    d.addEventListener('click', function (e) { if (e.target === d || e.target.closest('[data-tdx]')) d.close(); });
    TMIN = null; d.showModal();
    loadTopic(byId[id] ? byId[id].topicId : id).then(function () { if (d.isConnected) { d.firstChild.innerHTML = '<button type="button" class="td-x" data-tdx aria-label="বন্ধ করুন">✕</button>' + testCard(id); var g = d.querySelector('.tc-go'); if (g) g.focus(); } }, function () { d.close(); U.toast('ইন্টারনেট সংযোগ দেখুন'); });
  }
  function perTxt(sec) { return 'প্রতি প্রশ্নে ' + bn(Math.round(sec)) + ' সেকেন্ড'; }
  function toNum(v) { return parseInt(String(v).replace(/[০-৯]/g, function (c) { return '০১২৩৪৫৬৭৮৯'.indexOf(c); }), 10) || 0; }
  function cardAuto(c) { var b = c.querySelector('[data-tn][aria-pressed="true"]'), n = b ? +b.getAttribute('data-tn') : TN; return { n: n, min: Math.ceil(n * +c.getAttribute('data-per') / 60) }; }
  function syncTime() {
    [].forEach.call(document.querySelectorAll('.tcard'), function (c) {
      var a = cardAuto(c), m = TMIN || a.min, i = c.querySelector('.tc-min');
      if (i !== document.activeElement) i.value = bn(m);
      c.querySelector('.tc-pq').textContent = perTxt(TMIN ? m * 60 / a.n : +c.getAttribute('data-per'));
      c.querySelector('[data-tmauto]').hidden = !TMIN;
      c.querySelector('.tc-go b').textContent = bn(m) + ' মিনিট';
    });
  }
  document.addEventListener('input', function (e) {
    if (!e.target.classList || !e.target.classList.contains('tc-min')) return;
    var v = toNum(e.target.value); TMIN = v ? Math.min(1200, v) : null; syncTime();
  });
  document.addEventListener('focusin', function (e) { if (e.target.classList && e.target.classList.contains('tc-min')) e.target.select(); });
  document.addEventListener('focusout', function (e) { if (e.target.classList && e.target.classList.contains('tc-min')) setTimeout(syncTime, 0); });
  function startSub(sid, k, min) {
    var qs = spread(sid, k), top = !!topicOf[sid], h = location.hash; if (!qs.length) return;
    var home = top ? gHash(topicOf[sid].groupId) : '#' + U.toHash(sid);
    begin({ title: anyName(sid), sub: top ? '' : sid, top: top ? sid : '', kind: top ? 'c' : 't', k: k, min: min, dur: min ? min * 60 : qs.length * subSec(sid), back: !h || /^#exam/.test(h) ? home : h }, qs);
  }
  function noteDrawer(on) {
    XS.note = !!on; var d = $('xnote'); if (!d || !EX || !EX.sub) return;
    var sid = EX.sub, put = function () { if ($('xnote') === d && !d.getAttribute('data-ok')) { d.querySelector('.xn-b').innerHTML = R.detail((BODY[sid] || {}).detail) || ''; d.setAttribute('data-ok', 1); } };
    if (on) { if (BODY[sid]) put(); else loadTopic(byId[sid].topicId).then(put, function () {}); }
    d.classList.toggle('open', XS.note); d.setAttribute('aria-hidden', !XS.note); d.inert = !XS.note;
  }
  document.addEventListener('click', function (e) {
    var t = e.target.closest('[data-tn]');
    if (t) {
      TN = +t.getAttribute('data-tn');
      [].forEach.call(document.querySelectorAll('.tcard'), function (c) {
        [].forEach.call(c.querySelectorAll('[data-tn]'), function (b) { b.setAttribute('aria-pressed', +b.getAttribute('data-tn') === TN); });
      });
      syncTime(); return;
    }
    if ((t = e.target.closest('[data-tmd]'))) {
      var up = +t.getAttribute('data-tmd'), m0 = TMIN || cardAuto(t.closest('.tcard')).min, stp = (up > 0 ? m0 < 10 : m0 <= 10) ? 1 : 5;
      TMIN = Math.max(1, Math.min(1200, up > 0 ? Math.floor(m0 / stp) * stp + stp : Math.ceil(m0 / stp) * stp - stp)); syncTime(); return;
    }
    if (e.target.closest('[data-tmauto]')) { TMIN = null; syncTime(); return; }
    if ((t = e.target.closest('[data-tgo]'))) {
      var on = t.parentNode.querySelector('[data-tn][aria-pressed="true"]'), sg = t.getAttribute('data-tgo');
      var td = $('tdlg'); if (td) td.close(); guard(function () { startSub(sg, on ? +on.getAttribute('data-tn') : 50, TMIN || 0); }); return;
    }
    if ((t = e.target.closest('[data-totop]'))) S.toTop = t.getAttribute('data-totop');
    if ((t = e.target.closest('[data-tt]'))) { testDialog(t.getAttribute('data-tt'), t); return; }
    if ((t = e.target.closest('[data-tre]'))) { var rs = t.getAttribute('data-tre'), rk = +t.getAttribute('data-k'), rm = +t.getAttribute('data-min') || 0; loadTopic(byId[rs] ? byId[rs].topicId : rs).then(function () { guard(function () { startSub(rs, rk, rm); }); }, function () { U.toast('ইন্টারনেট সংযোগ দেখুন'); }); return; }
    if ((t = e.target.closest('[data-xnote]'))) noteDrawer(!XS.note);
  });
  function exLeft() { return EX ? Math.max(0, Math.round(EX.dur - (Date.now() - EX.start) / 1000)) : 0; }
  function clock(s) { var m = Math.floor(s / 60); return bn(m) + ':' + bn(String(s % 60).padStart(2, '0')); }
  function tick() {
    clearInterval(exTimer); exTimer = null;
    if (!EX || S.view !== 'exam') return;
    exTimer = setInterval(function () {
      if (!EX || S.view !== 'exam') { clearInterval(exTimer); return; }
      var l = exLeft(), el = $('extime'); if (el) { el.textContent = clock(l); var rg = $('exring'); if (rg) { rg.classList.toggle('low', l <= Math.min(300, EX.dur * .15)); var a = $('exarc'); if (a) a.setAttribute('stroke-dashoffset', ((1 - l / EX.dur) * 2 * Math.PI * 22).toFixed(1)); var tp = $('extip'); if (tp) tp.setAttribute('transform', 'rotate(' + (l / EX.dur * 360).toFixed(1) + ' 32 32)'); } var e2 = $('extime2'); if (e2) e2.textContent = clock(l); }
      if (l <= 0) { clearInterval(exTimer); savingThenSubmit(true); }
    }, 1000);
  }
  function answered() { var n = 0; for (var k in EX.ans) n++; return n; }
  /* প্রশ্নের নিচেই অপশন; চাপলেই বেছে নেওয়া হয়, জমা দেওয়ার আগে যতবার খুশি বদলানো যায় */
  function qState(n) { return (EX.ans[n] !== undefined ? 'a' : 's') + (EX.mk && EX.mk[n] ? ' m' : '') + (n === EX.cur ? ' c' : ''); }
  function palette() {
    return '<div class="xp-h"><b>প্রশ্নের তালিকা</b><button type="button" class="qclose" data-xact="pal-close">বন্ধ করুন</button></div><div class="xp-g">' + EX.qs.map(function (q, n) { return '<button type="button" class="' + qState(n) + '" data-jq="' + n + '" aria-label="প্রশ্ন ' + bn(n + 1) + (EX.ans[n] !== undefined ? ', উত্তর দিয়েছেন' : ', ফাঁকা') + (EX.mk && EX.mk[n] ? ', পরে দেখবেন' : '') + '">' + bn(n + 1) + '</button>'; }).join('') + '</div>'
      + '<p class="xp-k"><span><i class="a"></i>উত্তর দিয়েছেন</span><span><i></i>ফাঁকা</span><span><i class="m"></i>পরে দেখব</span></p><button type="button" class="btn pri" data-xact="submit">সব উত্তর দেখে জমা দিন</button>';
  }
  function renderExam() {
    if (!EX) return renderExamSetup();
    if (exLeft() <= 0) { if (answered()) submitExam(true); else { EX = null; exSave(); U.toast('সময় শেষ। কোনো উত্তর দেননি, তাই ফলাফলে জমা হয়নি'); renderExamSetup(); } return; }
    EX.mk = EX.mk || {}; EX.cur = Math.min(EX.cur || 0, EX.qs.length - 1);
    var last = '', N = EX.qs.length, mt = !(EX.sub || EX.top);   /* সাবটপিকের টেস্ট: সব প্রশ্ন এক পাতায়, আগের মতো; মডেল টেস্টে একটি করেও দেখা যায় */
    var paper = EX.qs.map(function (q, n) {
      var head = mt && q.part !== last ? '<h3 class="xsec">' + esc(q.part) + '</h3>' : ''; last = q.part;
      return head + '<article class="xq' + (n === EX.cur ? ' cur' : '') + '" id="xq' + n + '" tabindex="-1" aria-label="প্রশ্ন ' + bn(n + 1) + '">' + (mt ? '<p class="xpt">' + esc(q.part) + '</p>' : '')
        + '<div class="xqh"><b class="xqn">' + bn(n + 1) + '</b><p class="xqt">' + U.inl(q.q) + '</p></div>'
        + '<ol class="xop">' + q.opts.map(function (op, k) { return '<li' + (EX.ans[n] === k ? ' class="on"' : '') + ' data-lq="' + n + '" data-lo="' + k + '"><span>(' + (R.LET[k] || '') + ')</span> ' + U.inl(op) + '</li>'; }).join('') + '</ol>'
        + '<div class="xbub" role="group" aria-label="প্রশ্ন ' + bn(n + 1) + '-এর উত্তর">' + q.opts.map(function (op, k) {
          var on = EX.ans[n] === k; return '<button type="button" class="bub' + (on ? ' on' : '') + '" data-bq="' + n + '" data-bo="' + k + '" aria-pressed="' + on + '" aria-label="' + (R.LET[k] || '') + '">' + (R.LET[k] || '') + '</button>';
        }).join('') + (mt ? '<button type="button" class="xmk" data-mk="' + n + '" aria-pressed="' + !!EX.mk[n] + '">পরে দেখব</button>' : '') + '<button type="button" class="xcl" data-clr="' + n + '"' + (EX.ans[n] === undefined ? ' hidden' : '') + '>মুছুন</button></div></article>';
    }).join('');
    $('main').innerHTML = '<header class="exbar2" id="exbar"><div class="xb-top"><button type="button" class="xb-x" data-xact="leave"><span aria-hidden="true">✕</span> বাতিল</button>'
      + '<div class="xb-t"><small>' + KIND[EX.kind || (EX.sub ? 't' : 'm')] + '</small><b>' + esc(EX.title) + '</b></div>'
      + '<button type="button" class="xb-submit" data-xact="submit"><span>জমা দিন</span></button></div>'
      + '<div class="xb-row x6"><div class="x6-tm" id="exring" role="timer" aria-label="সময় বাকি"><b id="extime">' + clock(exLeft()) + '</b></div>'
      + '<div class="x6-om"><div class="x6-l"><span>উত্তর দিয়েছেন</span><b id="excnt">' + bn(answered()) + '/' + bn(N) + '</b></div>'
      + '<div class="xprog" role="progressbar" aria-label="কতটি প্রশ্নের উত্তর দিয়েছেন" aria-valuemin="0" aria-valuemax="' + N + '" aria-valuenow="' + answered() + '" id="exprog"><i style="width:' + (answered() / N * 100) + '%"></i></div></div></div></header>'
      + '<div class="xinfo"><span>মোট ' + bn(N) + ' প্রশ্ন, প্রতিটি ১ নম্বর' + (EX.neg ? ', ভুলে −০.৫' : ', নেগেটিভ নেই') + ', সময় ' + bn(Math.round(EX.dur / 60)) + ' মিনিট</span>' + (mt ? '<div class="seg" role="group" aria-label="প্রশ্ন দেখার ধরন"><button type="button" data-xone="1" aria-pressed="' + !!XS.one + '">একটি করে</button><button type="button" data-xone="0" aria-pressed="' + !XS.one + '">সব একসঙ্গে</button></div>' : '') + '</div>'
      + '<div class="xwrap"><section class="paper' + (mt && XS.one ? ' one' : '') + '" id="xpaper">' + paper
      + (!mt ? '<div class="xend"><button type="button" class="btn pri" data-xact="submit">উত্তর দেখে জমা দিন</button><button type="button" class="btn xquit" data-xact="leave">পরীক্ষা বাতিল করুন</button></div></section></div>' : '<nav class="xnav" aria-label="প্রশ্ন বদলান"><button type="button" class="btn" data-xgo="-1">← আগেরটি</button><button type="button" class="xn-m" data-xact="pal-open" aria-label="প্রশ্নের তালিকা খুলুন"><b id="xncur"></b></button><button type="button" class="btn pri" data-xgo="1" id="xnext"></button></nav></section>'
      + '<aside class="xpal" id="xpal" aria-label="প্রশ্নের তালিকা">' + palette() + '</aside></div>')
      + (EX.sub ? '<button type="button" class="xntab" data-xnote aria-label="নোট দেখুন"><span>নোট</span> ›</button><aside class="xnote" id="xnote" aria-label="নোট" aria-hidden="true" inert><div class="xn-h"><b>' + esc(byId[EX.sub] ? byId[EX.sub].name : EX.title) + '</b><button type="button" class="qclose" data-xnote>‹ নোট লুকান</button></div><div class="xn-b"><p class="muted">লোড হচ্ছে…</p></div></aside>' : '')
      + '<div class="xconfirm" id="xconfirm" hidden></div>';
    document.documentElement.classList.toggle('insub', !mt); if (EX.sub && XS.note) noteDrawer(true);
    document.documentElement.classList.add('inexam');
    palOpen(false); var rg = $('exring'); if (rg) rg.classList.toggle('low', exLeft() <= Math.min(300, EX.dur * .15));
    paintCur(); tick();
  }
  function palOpen(on) { XS.pal = !!on; var p = $('xpal'); if (p) p.classList.toggle('open', XS.pal); document.documentElement.classList.toggle('palopen', XS.pal); }
  function paintCur() {
    var N = EX.qs.length, nx = $('xnext'); if (!nx) return;
    $('xncur').textContent = bn(EX.cur + 1) + '/' + bn(N);
    nx.textContent = EX.cur < N - 1 ? 'পরেরটি →' : 'সব দেখে জমা দিন'; document.querySelector('[data-xgo="-1"]').disabled = !EX.cur;
    var c = $('xpal').querySelector('.c'); if (c) c.classList.remove('c'); var g = $('xpal').querySelector('[data-jq="' + EX.cur + '"]'); if (g) g.classList.add('c');
  }
  function goQ(n, how) {
    var a = document.querySelector('.xq.cur'), b = $('xq' + n); if (!b) return;
    if (a) a.classList.remove('cur'); b.classList.add('cur'); EX.cur = n; exSave(); paintCur(); palOpen(false); $('xconfirm').hidden = true;
    if (XS.one && !(EX.sub || EX.top)) window.scrollTo(0, 0); else if (how !== 'pick') b.scrollIntoView({ block: 'center' });
    if (how !== 'pick') b.focus({ preventScroll: true });
  }
  function paintQ(n) {
    [].forEach.call(document.querySelectorAll('[data-bq="' + n + '"]'), function (b) { var on = EX.ans[n] === +b.getAttribute('data-bo'); b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); });
    [].forEach.call(document.querySelectorAll('[data-lq="' + n + '"]'), function (l) { l.classList.toggle('on', EX.ans[n] === +l.getAttribute('data-lo')); });
    var q = $('xq' + n); q.querySelector('.xcl').hidden = EX.ans[n] === undefined; var mb = q.querySelector('.xmk'); if (mb) mb.setAttribute('aria-pressed', !!EX.mk[n]);
    var p = $('xpal') && $('xpal').querySelector('[data-jq="' + n + '"]'); if (p) p.className = qState(n);
    var c = answered(), N = EX.qs.length; $('excnt').textContent = bn(c) + '/' + bn(N); var pr = $('exprog'); pr.setAttribute('aria-valuenow', c); pr.firstChild.style.width = (c / N * 100) + '%';
  }
  function fill(n, k) {
    if (!EX) return; EX.ans[n] = k; if ((!XS.one || EX.sub || EX.top) && n !== EX.cur) goQ(n, 'pick'); exSave(); paintQ(n);
  }
  /* জমা দেওয়ার আগে সব উত্তর একবার দেখে নেওয়া */
  function askSubmit(f) {
    var box = $('xconfirm'), N = EX.qs.length, an = answered(), left = N - an, mk = 0, k; for (k in EX.mk) if (EX.mk[k]) mk++;
    XS.rq = typeof f === 'string' ? f : 'a';
    var rows = EX.qs.map(function (q, n) {
      var p = EX.ans[n]; if ((XS.rq === 's' && p !== undefined) || (XS.rq === 'm' && !EX.mk[n])) return '';
      return '<button type="button" class="xr' + (p === undefined ? ' s' : '') + '" data-jq="' + n + '"><b>' + bn(n + 1) + '</b><span class="xr-q">' + U.inl(q.q) + '</span><span class="xr-a">' + (p === undefined ? 'ফাঁকা' : '(' + (R.LET[p] || '') + ') ' + U.inl(q.opts[p])) + '</span>' + (EX.mk[n] ? '<em>পরে দেখব</em>' : '') + '</button>';
    }).join('');
    box.innerHTML = '<div class="xcbox xrv" role="dialog" aria-modal="true" aria-labelledby="xcT"><h3 id="xcT">জমা দেওয়ার আগে উত্তরগুলো দেখে নিন</h3>'
      + '<div class="xc-st"><span><b>' + bn(an) + '</b>উত্তর দিয়েছেন</span><span class="' + (left ? 'w' : '') + '"><b>' + bn(left) + '</b>ফাঁকা</span>' + (EX.sub || EX.top ? '<span><b>' + clock(exLeft()) + '</b>সময় বাকি</span>' : '<span><b>' + bn(mk) + '</b>পরে দেখব</span>') + '</div>'
      + '<div class="seg" role="group" aria-label="কোন প্রশ্নগুলো">' + [['a', 'সব ' + bn(N), N], ['s', 'ফাঁকা ' + bn(left), left], ['m', 'পরে দেখব ' + bn(mk), mk]].slice(0, EX.sub || EX.top ? 2 : 3).map(function (x) { return '<button type="button" data-xrq="' + x[0] + '" aria-pressed="' + (XS.rq === x[0]) + '"' + (x[2] ? '' : ' disabled') + '>' + x[1] + '</button>'; }).join('') + '</div>'
      + '<div class="xr-l">' + rows + '</div><p class="xr-n">প্রশ্নে চাপলে সেখানে গিয়ে উত্তর বদলাতে পারবেন। জমা দেওয়ার পর আর বদলানো যাবে না।</p>'
      + '<div class="xcb"><button type="button" class="btn" data-xact="cancel">পরীক্ষায় ফিরুন</button><button type="button" class="btn pri" data-xact="final"' + (an ? '' : ' disabled') + '>চূড়ান্ত জমা দিন</button></div></div>';
    box.hidden = false; palOpen(false);
    var fb = box.querySelector(an ? '[data-xact="final"]' : '[data-xact="cancel"]'); if (fb && !f) fb.focus();
  }
  function askLeave() {
    var box = $('xconfirm'), an = answered();
    box.innerHTML = '<div class="xcbox xc2" role="dialog" aria-modal="true" aria-labelledby="xcT"><h3 id="xcT">পরীক্ষা বাতিল করবেন?</h3>'
      + '<p>' + (an ? 'আপনার দেওয়া ' + bn(an) + 'টি উত্তর মুছে যাবে। ' : '') + 'বাতিল করা পরীক্ষা ফলাফল, ইতিহাস বা পরিসংখ্যানে জমা হয় না।</p>'
      + '<div class="xlv"><button type="button" class="btn pri" data-xact="cancel">পরীক্ষা চালিয়ে যান</button>'
      + '<button type="button" class="btn danger" data-xact="abort">বাতিল করুন</button>'
      + '<a class="xlv-a" href="' + (EX.back && EX.back !== '#exam' ? EX.back : '#home') + '">বাতিল না করে বের হন (সময় চলতে থাকবে)</a></div></div>';
    box.hidden = false; box.querySelector('[data-xact="cancel"]').focus();
  }
  function abortExam() {
    if (!EX || XSAVING) return;
    var back = EX.back || (EX.sub ? '#' + U.toHash(EX.sub) : '#exam'); if (EX.top) S.toTop = EX.top;
    clearInterval(exTimer); EX = null; exSave(); XS.pal = false; XS.note = false;
    document.documentElement.classList.remove('palopen', 'inexam', 'insub');
    U.toast('পরীক্ষা বাতিল হয়েছে, ফলাফলে জমা হয়নি');
    if (location.hash === back) route(); else location.hash = back;
  }
  document.addEventListener('keydown', function (e) {
    var c = $('xconfirm'); if (e.key === 'Escape' && c && !c.hidden) { c.hidden = true; return; } if (e.key === 'Escape' && XS.pal) { palOpen(false); return; }
    if (!EX || EX.sub || EX.top || S.view !== 'exam' || !$('xpaper') || (c && !c.hidden) || XS.note || $('xguard') || e.ctrlKey || e.metaKey || e.altKey || /INPUT|TEXTAREA/.test((e.target.tagName || ''))) return;
    if (e.key === 'ArrowRight' && EX.cur < EX.qs.length - 1) { e.preventDefault(); goQ(EX.cur + 1); } else if (e.key === 'ArrowLeft' && EX.cur) { e.preventDefault(); goQ(EX.cur - 1); }
    else if (/^[1-5]$/.test(e.key) && EX.qs[EX.cur].opts[+e.key - 1] !== undefined) fill(EX.cur, +e.key - 1);
  });
  var XSAVING = false;
  function savingThenSubmit(auto) {
    if (XSAVING || !EX) return; if (auto && !answered()) { renderExam(); return; } XSAVING = true;
    var c = $('xconfirm'); if (c) c.hidden = true;
    clearInterval(exTimer);
    var ov = document.createElement('div'); ov.className = 'xsaving'; ov.id = 'xsaving'; ov.setAttribute('role', 'status'); ov.setAttribute('aria-live', 'polite');
    ov.innerHTML = '<div class="xsaving-card"><span class="xspin" aria-hidden="true"><svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="5" y="3" width="14" height="18" rx="2.5"/><path d="M9 8h6M9 12h6M9 16h3"/></svg></span>'
      + '<div class="xsaving-t">' + (auto ? 'সময় শেষ — উত্তরপত্র জমা হচ্ছে' : 'উত্তরপত্র জমা হচ্ছে') + '</div><div class="xsaving-s">অনুগ্রহ করে পাতাটি খোলা রাখুন।</div><div class="xsaving-bar"><span></span></div></div>';
    document.body.appendChild(ov);
    setTimeout(function () {
      submitExam(!!auto, true);
      setTimeout(function () {
        ov.classList.add('out'); setTimeout(function () { ov.remove(); }, 250); XSAVING = false;
        if (EXR) examToast(auto ? 'সময় শেষ — উত্তরপত্র জমা হয়েছে' : 'উত্তরপত্র জমা হয়েছে', 'প্রাপ্ত নম্বর ' + bn(EXR.marks) + ' / ' + bn(EXR.n) + ' · ' + bn(EXR.ok) + ' সঠিক, ' + bn(EXR.wrong) + ' ভুল');
      }, 150);
    }, 1300);
  }
  function examToast(title, sub) {
    var wrap = $('xtoasts'); if (!wrap) { wrap = document.createElement('div'); wrap.id = 'xtoasts'; wrap.className = 'xtoasts'; wrap.setAttribute('aria-live', 'polite'); document.body.appendChild(wrap); }
    var t = document.createElement('div'); t.className = 'xtoast';
    t.innerHTML = '<span class="xt-ic" aria-hidden="true"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12l5 5L20 7"/></svg></span><span class="xt-tx"><b></b><small></small></span>';
    t.querySelector('b').textContent = title; t.querySelector('small').textContent = sub || '';
    wrap.appendChild(t);
    var gone = false; function dismiss() { if (gone) return; gone = true; t.classList.add('out'); setTimeout(function () { t.remove(); }, 350); }
    var tm = setTimeout(dismiss, 4000); t.addEventListener('click', function () { clearTimeout(tm); dismiss(); });
  }
  function submitExam(auto, quiet) {
    if (!EX) return;
    clearInterval(exTimer); markSeen(EX.qs);
    var ok = 0, wrong = 0, by = {};
    EX.qs.forEach(function (q, n) {
      var p = EX.ans[n], b = by[q.part] || (by[q.part] = { ok: 0, wrong: 0, n: 0 }); b.n++;
      if (p === undefined) return;
      if (q.opts[p] === q.a) { ok++; b.ok++; } else { wrong++; b.wrong++; }
    });
    var wm = xmem('wrong'), now = Date.now();
    EX.qs.forEach(function (q, n) { var p = EX.ans[n], key = qkey(q); if (p === undefined) return; if (q.opts[p] === q.a) delete wm[key]; else wm[key] = now; });
    xmemSet('wrong', wm, 3000);
    var secs = Math.min(EX.dur, Math.round((Date.now() - EX.start) / 1000));
    EXR = { title: EX.title, kind: EX.kind || (EX.sub ? 't' : 'm'), top: EX.top || '', sp: EX.sp, sub: EX.sub || '', k: EX.k || 0, min: EX.min || 0, qs: EX.qs, ans: EX.ans, neg: EX.neg, ok: ok, wrong: wrong, n: EX.qs.length, by: by, secs: secs, at: Date.now(),
      marks: ok - (EX.neg ? wrong * 0.5 : 0), auto: !!auto };
    U.store.set('bcsn-exam-last-' + ME.id, EXR);
    (P.exams = P.exams || []).unshift({ title: EXR.title, kind: EXR.kind, top: EXR.top || undefined, sp: EXR.sp, sub: EX.sub || '', n: EXR.n, ok: ok, wrong: wrong, marks: EXR.marks, secs: secs, at: EXR.at, d: packD(EX.qs, EX.ans) });
    if (EXR.kind === 't') P.res[EX.sub] = { ok: ok, wrong: wrong, tot: EX.qs.length, at: Date.now() };
    trimHist(); save();
    recalc(P.exams[0].d.s).then(function () { renderTree(); renderMe(); if (S.view === 'examres' && !$('rv')) renderExamResult(); });
    EX = null; exSave(); XS.pal = false; document.documentElement.classList.remove('palopen', 'inexam', 'insub');
    if (auto && !quiet) U.toast('সময় শেষ — উত্তরপত্র জমা হয়েছে');
    if (location.hash === '#exam-result') route(); else location.hash = 'exam-result';
  }
  function renderExamResult() {
    var r = EXR;
    if (!r) { location.hash = 'exam'; return; }
    var acc = r.ok + r.wrong ? Math.round(r.ok / (r.ok + r.wrong) * 100) : 0, skip = r.n - r.ok - r.wrong;
    var pk = Object.keys(r.by); if (r.sub || r.top) pk.sort(function (a, b) { return r.by[a].ok / r.by[a].n - r.by[b].ok / r.by[b].n; });   /* দুর্বল অংশ আগে */
    var parts = pk.map(function (k) {
      var b = r.by[k], m = b.ok - (r.neg ? b.wrong * 0.5 : 0), p = b.n ? Math.round(Math.max(0, m) / b.n * 100) : 0, c = p >= 70 ? 'g' : p >= 45 ? 'a' : 'r';
      return '<div class="hrow"><span class="hn"><b>' + esc(k) + '</b><small>' + bn(b.ok) + ' সঠিক · ' + bn(b.wrong) + ' ভুল · ' + bn(b.n - b.ok - b.wrong) + ' ফাঁকা</small></span><span class="hb"><i class="' + c + '" style="width:' + p + '%"></i></span><span class="hp ' + c + '">' + bn(m) + '</span><span class="hc">/' + bn(b.n) + '</span></div>';
    }).join('');
    var qs2 = qStats(r.qs), np = Object.keys(r.by).length;
    var RF = [['ভুল', 'w'], ['ফাঁকা', 's'], ['সঠিক', 'r'], ['সব', 'a']];
    var list = r.qs.map(function (q, n) { return { q: q, n: n, p: r.ans[n] }; }).filter(function (x) {
      var st = x.p === undefined ? 's' : x.q.opts[x.p] === x.q.a ? 'r' : 'w';
      return XS.rf === 'a' || XS.rf === st;
    });
    var msg = r.marks >= r.n * 0.6 ? 'চমৎকার হয়েছে।' : r.marks >= r.n * 0.45 ? 'ভালো, আরেকটু হলেই শক্ত হবে।' : 'দুর্বল অংশগুলোর নোট আবার পড়ে নিন।';
    $('main').innerHTML = '<header class="top"><div class="tl"><p class="crumb">' + (r.sub && byId[r.sub] ? '<a href="#' + U.toHash(r.sub) + '">← নোটে ফিরুন</a>' : r.top && topicOf[r.top] ? '<a href="' + gHash(topicOf[r.top].groupId) + '" data-totop="' + r.top + '">← ' + esc(topicOf[r.top].name) + '</a>' : '<a href="#exam">← মডেল টেস্ট</a>') + '</p><h1>ফলাফল · ' + esc(r.title) + '</h1></div></header><div class="res">'
      + '<section class="rhero rz-one"><div class="rz-mk"><b>' + bn(r.marks) + '</b><small>' + bn(r.n) + ' নম্বরের মধ্যে</small></div><div><p class="rk">' + KIND[r.kind || (r.sub ? 't' : 'm')] + (r.auto ? ', সময় শেষে নিজে থেকে জমা' : '') + '</p><h2>' + msg + '</h2><div class="pills">'
      + '<span>✓ ' + bn(r.ok) + ' সঠিক</span><span>✕ ' + bn(r.wrong) + ' ভুল' + (r.neg ? ' (−' + bn(r.wrong * 0.5) + ')' : '') + '</span><span>○ ' + bn(skip) + ' ফাঁকা</span><span>সময় ' + clock(r.secs) + '</span></div>'
      + (r.wrong || skip ? '<button type="button" class="rz-go" data-rv="' + r.at + '" data-rvf="' + (r.wrong ? 'w' : 's') + '">' + (r.wrong ? 'কোথায় ভুল হলো দেখুন' : 'ফাঁকা প্রশ্নগুলো দেখুন') + '</button>' : '') + '</div>'
      + '<div class="rz-map" role="group" aria-label="প্রতিটি প্রশ্নের ফল">' + r.qs.map(function (q, n) { var p = r.ans[n], k = p === undefined ? 's' : q.opts[p] === q.a ? 'r' : 'w'; return '<button type="button" class="' + k + '" data-rv="' + r.at + '" data-rvf="a" data-rvn="' + n + '" aria-label="প্রশ্ন ' + bn(n + 1) + ': ' + RVN[k] + '">' + bn(n + 1) + '</button>'; }).join('') + '</div>'
      + '<p class="rz-key"><span><i class="r"></i>সঠিক</span><span><i class="w"></i>ভুল</span><span><i class="s"></i>ফাঁকা</span><span>যেকোনো নম্বরে চাপলে প্রশ্নটি খুলবে</span></p></section>'
      + (r.sub ? graspCard(r.sub) : '')
      + '<div class="kpis"><div class="kpi"><small>নির্ভুলতা</small><b>' + bn(acc) + '%</b><span>যতগুলোর উত্তর দিয়েছেন</span></div><div class="kpi"><small>প্রতি প্রশ্নে গড়</small><b>' + bn(r.ok + r.wrong ? Math.round(r.secs / (r.ok + r.wrong)) : 0) + ' সে.</b><span>বিসিএসে লক্ষ্য ৩৬ সে.</span></div></div>'
      + (np > 1 ? '<section class="card"><div class="ch"><h2>' + (r.sub ? 'নোটের কোন অংশে কেমন' : r.top ? 'কোন সাবটপিকে কেমন' : 'বিষয়ভিত্তিক নম্বর') + '</h2></div><div class="hist">' + parts + '</div></section>' : '')
      + '<div class="ra">' + (r.top && topicOf[r.top] ? '<button type="button" class="btn pri" data-tre="' + r.top + '" data-k="' + r.k + '" data-min="' + (r.min || 0) + '">আবার টেস্ট দিন</button><a class="btn" href="' + gHash(topicOf[r.top].groupId) + '" data-totop="' + r.top + '">তালিকায় ফিরুন</a>' : r.sp !== undefined ? '<a class="btn pri" href="#bcs52">৫২তম বিশেষ বিসিএসের পাতায় ফিরুন</a>' : r.sub && byId[r.sub] ? '<button type="button" class="btn pri" data-tre="' + r.sub + '" data-k="' + (r.k || 25) + '" data-min="' + (r.min || 0) + '">আবার টেস্ট দিন</button><a class="btn" href="#' + U.toHash(r.sub) + '">নোট আবার পড়ুন</a>' : '<a class="btn pri" href="#exam" data-xact="again">নতুন মডেল টেস্ট</a>') + '</div>'
      + '<div class="ch"><h2 class="h2">প্রশ্ন ও ব্যাখ্যা</h2><div class="seg" role="group" aria-label="ফিল্টার">' + RF.map(function (f) { return '<button type="button" data-rf="' + f[1] + '" aria-pressed="' + (XS.rf === f[1]) + '">' + f[0] + '</button>'; }).join('') + '</div></div>'
      + '<div class="wq">' + (list.map(function (x) { return '<div class="wq-i">' + R.q(x.q, x.n, x.p === undefined ? 'read' : 'prac', x.p) + qStatTxt(qs2[x.q.sid + skey(x.q)]) + '</div>'; }).join('') || '<p class="muted">এই তালিকায় কোনো প্রশ্ন নেই।</p>') + '</div></div>';
  }
  function renderExamSetup() {
    var card = function (p) {
      var tids = presetTids(p), n = poolCount(tids), on = XS.pick === p.id;
      var sub = p.sub ? esc(p.sub) : p.paper ? bn(p.n) + ' প্রশ্ন · ' + bn(Math.round(p.n * 0.6)) + ' মিনিট · আসল প্রশ্নপত্র' : 'প্রশ্নব্যাংকে ' + bn(n.toLocaleString('en-IN')) + 'টি প্রশ্ন';
      return '<button type="button" class="xcard' + (p.full ? ' full' : '') + (p.paper ? ' ppr' : '') + (on ? ' on' : '') + '" data-xpick="' + p.id + '" aria-pressed="' + on + '"><b>' + esc(p.name) + '</b><small>' + sub + '</small></button>';
    };
    var cards = PRESETS.filter(function (p) { return !p.paper; }).map(card).join('');
    var papers = PRESETS.filter(function (p) { return p.paper && !p.nsi; }).map(card).join(''), npapers = PRESETS.filter(function (p) { return p.nsi; }).map(card).join('');
    var p = PRESETS.filter(function (x) { return x.id === XS.pick; })[0] || PRESETS[0];
    var hist = tests().slice(0, 5).map(histRow).join('');
    $('main').innerHTML = '<header class="top"><div class="tl"><p class="crumb"><a href="#home">হোম</a> › মডেল টেস্ট</p><h1>মডেল টেস্ট</h1></div></header><div class="res">'
      + (EX ? '<a class="cont pcont" href="#exam" data-xact="resume"><span><small>চলমান পরীক্ষা · ' + clock(exLeft()) + ' বাকি</small><b>' + esc(EX.title) + '</b></span><span class="go">চালিয়ে যান →</span></a>' : '')
      + '<p class="muted">বিষয় বেছে নিন — প্রতিবার নতুন প্রশ্নপত্র তৈরি হবে। প্রশ্নের নিচের অপশনে চেপে উত্তর দিন; জমা দেওয়ার আগে যতবার খুশি বদলাতে পারবেন।</p>'
      + '<p class="xhow">প্রশ্ন বাছাই: আসল বিগত বিসিএস প্রশ্ন বেশি · আগের টেস্টে আসেনি এমন প্রশ্ন আগে · আগে ভুল করা প্রশ্ন আবার আসবে · দুর্বল সাবটপিক থেকে একটু বেশি · এক সাবটপিক থেকে বেশি নয়, যাতে পুরো সিলেবাস ছড়িয়ে আসে।</p>'
      + '<a class="sp-ban" href="#bcs52"><span><small>নতুন</small><b>৫২তম বিশেষ বিসিএস</b><span>৫ বিষয়, ১৫০ প্রশ্ন, ৯০ মিনিটের মডেল টেস্ট</span></span><i aria-hidden="true">→</i></a>'
      + '<div class="xcards">' + cards + '</div>'
      + (papers ? '<h2 class="h2">বিগত বিসিএস প্রশ্নপত্র — আসল প্রশ্নে পূর্ণ পরীক্ষা</h2><div class="xcards">' + papers + '</div>' : '')
      + (npapers ? '<h2 class="h2">NSI বিগত প্রশ্নপত্র — পদ অনুযায়ী</h2><div class="xcards">' + npapers + '</div>' : '')
      + '<section class="card xset"><div class="xrow">' + (p.full || p.paper ? '<span class="muted">' + (p.paper ? 'পুরো প্রশ্নপত্র, প্রশ্নপত্রের ক্রমে · সময় প্রতি প্রশ্নে ৩৬ সেকেন্ড' : 'প্রশ্নসংখ্যা ও সময় পরীক্ষার নিয়মে নির্দিষ্ট।') + '</span>' : '<span class="xl">প্রশ্নসংখ্যা</span><div class="seg" role="group" aria-label="প্রশ্নসংখ্যা">' + [25, 50, 100].map(function (n) { return '<button type="button" data-xn="' + n + '" aria-pressed="' + (XS.n === n) + '">' + bn(n) + '</button>'; }).join('') + '</div><span class="muted">সময় ' + bn(Math.round(XS.n * 0.6)) + ' মিনিট</span>') + '</div>'
      + '<label class="xchk"><input type="checkbox" data-xopt="neg"' + (XS.neg ? ' checked' : '') + '> ভুল উত্তরে ০.৫ নম্বর কাটা যাবে</label>'
      + '<button type="button" class="btn pri xgo" data-xact="start">' + 'পরীক্ষা শুরু করুন →' + '</button></section>'
      + (hist ? '<section class="card"><div class="ch"><h2>আগের টেস্ট</h2><a class="btn" href="#results">সব ফলাফল দেখুন</a></div><div class="hl">' + hist + '</div></section>' : '')
      + '</div>';
  }
  function onExamClick(e) {
    var t;
    if ((t = e.target.closest('[data-lq]'))) { fill(+t.getAttribute('data-lq'), +t.getAttribute('data-lo')); return true; }
    if ((t = e.target.closest('[data-bq]'))) { fill(+t.getAttribute('data-bq'), +t.getAttribute('data-bo')); return true; }
    if ((t = e.target.closest('[data-jq]'))) {
      e.preventDefault(); var n = t.getAttribute('data-jq');
      goQ(+n); return true;
    }
    if ((t = e.target.closest('[data-mk]'))) { var mn = +t.getAttribute('data-mk'); if (EX.mk[mn]) delete EX.mk[mn]; else EX.mk[mn] = 1; exSave(); paintQ(mn); return true; }
    if ((t = e.target.closest('[data-clr]'))) { var cn = +t.getAttribute('data-clr'); delete EX.ans[cn]; exSave(); paintQ(cn); return true; }
    if ((t = e.target.closest('[data-xgo]'))) { var to = EX.cur + +t.getAttribute('data-xgo'); if (to >= EX.qs.length) askSubmit(); else goQ(Math.max(0, to)); return true; }
    if ((t = e.target.closest('[data-xrq]'))) { askSubmit(t.getAttribute('data-xrq')); return true; }
    if ((t = e.target.closest('[data-xone]'))) { XS.one = +t.getAttribute('data-xone'); U.store.set('bcsn-one', XS.one); [].forEach.call(document.querySelectorAll('[data-xone]'), function (b) { b.setAttribute('aria-pressed', +b.getAttribute('data-xone') === XS.one); }); $('xpaper').classList.toggle('one', !!XS.one); goQ(EX.cur); return true; }
    if ((t = e.target.closest('[data-xpick]'))) { XS.pick = t.getAttribute('data-xpick'); renderExamSetup(); return true; }
    if ((t = e.target.closest('[data-xn]'))) { XS.n = +t.getAttribute('data-xn'); renderExamSetup(); return true; }
    if ((t = e.target.closest('[data-rf]'))) { XS.rf = t.getAttribute('data-rf'); renderExamResult(); return true; }
    if ((t = e.target.closest('[data-xact]'))) {
      var a = t.getAttribute('data-xact');
      if (a === 'start') { e.preventDefault(); guard(startExam); }
      else if (a === 'resume') { e.preventDefault(); renderExam(); window.scrollTo(0, 0); }
      else if (a === 'again') { e.preventDefault(); if (location.hash === '#exam') renderExamSetup(); else location.hash = 'exam'; }
      else if (a === 'submit') askSubmit();
      else if (a === 'leave') askLeave();
      else if (a === 'abort') abortExam();
      else if (a === 'cancel') $('xconfirm').hidden = true;
      else if (a === 'final') savingThenSubmit(false);
      else if (a === 'pal-open' || a === 'pal-close') palOpen(a === 'pal-open');
      return true;
    }
    return false;
  }
  function onExamChange(e) {
    var t = e.target.closest('[data-xopt]'); if (!t) return;
    XS[t.getAttribute('data-xopt')] = t.checked;
  }

  /* ---------- রুট ---------- */
  function route() {
    navOpen(false);
    route2(); paintChrome();
  }
  function route2() {
    var h = (location.hash || '').replace(/^#/, '');
    if (!ME) { S.view = 'login'; renderTree(); renderMe(); renderLogin(); return; }
    if (ME.admin && (h === 'admin' || !h || h === 'profile')) { S.view = 'admin'; renderTree(); renderMe(); renderAdmin(); window.scrollTo(0, 0); return; }
    if (S.qopen && !hashMap[h]) qsheet(false);
    if (h !== 'exam') document.documentElement.classList.remove('palopen', 'inexam', 'insub');
    if (h === 'profile') { S.view = 'profile'; }
    else if (h === 'exam') { S.view = 'exam'; }
    else if (h === 'exam-result') { S.view = 'examres'; }
    else if (h === 'result' && S.sel && byId[S.sel]) { S.view = 'result'; }
    else if (h === 'results') { S.view = 'results'; }
    else if (h === 'bcs52') { S.view = 'bcs52'; }
    else if (h === 'map' || h === 'map-rivers' || h === 'map-civ') { S.view = 'map'; S.mapk = h.slice(4); }
    else if (/^g-/.test(h) && groupOf[h.replace(/-/g, '_')]) { S.view = 'subject'; S.gid = h.replace(/-/g, '_'); S.open = {}; S.topen = {}; S.open[S.gid] = true; }
    else if (hashMap[h]) {
      var sid = hashMap[h];
      if (U.toHash(sid) !== h) { try { history.replaceState(null, '', '#' + U.toHash(sid)); } catch (e) {} }
      if (S.sel !== sid) { TMIN = null; S.qopen = false; S.mode = U.store.get('bcsn-mode', 'prac') === 'read' ? 'read' : 'prac'; S.ans = {}; S.peek = {}; S.subset = null; S.start = Date.now(); }
      S.sel = sid; S.view = 'study'; P.seen[sid] = 1; P.last = sid; save();
      var t = topicOf[byId[sid].topicId]; if (t) { S.open = {}; S.topen = {}; S.open[t.groupId] = true; }
    } else { S.view = 'home'; }
    renderTree(); renderMe();
    if (S.view === 'map' && S.mapk) { window.SMAP.render($('main'), S.mapk); } else if (S.view === 'map') { if (window.WMAP) window.WMAP.render($('main')); } else if (S.view === 'home') renderHome(); else if (S.view === 'subject') renderSubject(); else if (S.view === 'exam') { if (EX) renderExam(); else renderExamSetup(); } else if (S.view === 'examres') renderExamResult(); else if (S.view === 'profile') renderProfile(); else if (S.view === 'bcs52') render52(); else if (S.view === 'results') renderResults(); else if (S.view === 'result') renderResult(); else renderStudy();
    if ($('railTopics')) $('railTopics').classList.toggle('on', S.view === 'study' || S.view === 'subject');
    [].forEach.call(document.querySelectorAll('#mnav a'), function (a) { var on = a.getAttribute('data-v') === (S.view === 'bcs52' ? 'exam' : S.view); if (on) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); });
    window.scrollTo(0, 0); if (S.view === 'study' || S.view === 'subject' || S.view === 'exam' || S.view === 'examres') topMain();
    
  }

  /* ---------- মোবাইল: অ্যাপের মতো উপরের বার, নিচের ট্যাব ও বিষয়ের মেনু ---------- */
  function navOpen(on) {
    document.documentElement.classList.toggle('navopen', !!on);
    var sc = $('scrim'); if (sc) sc.hidden = !on;
    if (!on) return;
    /* যে টপিক পড়া হচ্ছে তার শিরোনাম ওপরে, নিচে সব সাবটপিক */
    if (!S.q && !FILT[S.filter][1]) { S.topen = {}; renderTree(); }
    var sd = $('side'), cur = document.querySelector('.sub.cur'), hd = cur ? cur.closest('.tp') : document.querySelector('.grp.open');
    if (!hd) return;
    sd.scrollTop += hd.getBoundingClientRect().top - sd.getBoundingClientRect().top - 12;
    if (cur) { var over = cur.getBoundingClientRect().bottom - sd.getBoundingClientRect().bottom + 90; if (over > 0) sd.scrollTop += over; }
  }
  var TITLES = { bcs52: '৫২তম বিশেষ বিসিএস', map: 'বিশ্ব মানচিত্র', home: 'BCS প্রশ্নব্যাংক', exam: 'মডেল টেস্ট', examres: 'ফলাফল', results: 'আমার ফলাফল', profile: 'প্রোফাইল', admin: 'অ্যাডমিন', result: 'ফলাফল' };
  function paintChrome() {
    var t = S.view === 'map' && S.mapk ? { rivers: 'নদ-নদীর মানচিত্র', civ: 'সভ্যতার মানচিত্র' }[S.mapk] : TITLES[S.view] || '';
    if (S.view === 'study' && byId[S.sel]) { var tp = topicOf[byId[S.sel].topicId]; t = tp ? tp.name : ''; }
    if ($('mbTitle')) $('mbTitle').textContent = t || 'BCS প্রশ্নব্যাংক';
    if (S.view === 'subject' && groupOf[S.gid]) { t = groupOf[S.gid].name; if ($('mbTitle')) $('mbTitle').textContent = t; }
    var tab = S.view === 'study' || S.view === 'subject' ? 'topics' : S.view === 'examres' || S.view === 'bcs52' ? 'exam' : S.view === 'result' ? 'topics' : S.view === 'admin' ? 'profile' : S.view;
    [].forEach.call(document.querySelectorAll('#tabbar [data-tab]'), function (a) { var on = a.getAttribute('data-tab') === tab; a.classList.toggle('on', on); if (on) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); });
    var pm = document.querySelector('#tabbar [data-tab="profile"]'); if (pm) pm.setAttribute('href', ME && ME.admin ? '#admin' : '#profile');
    var mm = $('mbMe'); if (mm) mm.setAttribute('href', ME && ME.admin ? '#admin' : '#profile');
    liveTab();
  }
  /* চলমান পরীক্ষা ছেড়ে বেরোলে নিচের "মডেল টেস্ট" বোতাম জ্বলা-নেভা করে */
  function liveTab() {
    var a = document.querySelector('#tabbar [data-tab="exam"]'); if (!a) return;
    var on = !!EX && exLeft() > 0 && S.view !== 'exam';
    a.classList.toggle('liveex', on); a.setAttribute('aria-label', on ? 'মডেল টেস্ট — একটি পরীক্ষা চলছে, ফিরে যান' : 'মডেল টেস্ট');
    /* ডেস্কটপ: ডান দিকে উপরে ভাসমান কার্ড */
    var pop = $('livepop');
    if (on && !pop) {
      pop = document.createElement('a'); pop.id = 'livepop'; pop.className = 'livepop'; pop.href = '#exam'; pop.setAttribute('role', 'status');
      pop.innerHTML = '<span class="live" aria-hidden="true"><i></i></span><span class="lp-t"><small>LIVE · পরীক্ষা চলছে</small><b></b></span><span class="lp-c"><b class="lp-time"></b><small>বাকি</small></span><span class="lp-go">ফিরে যান →</span>';
      document.body.appendChild(pop);
    }
    if (pop) {
      pop.hidden = !on;
      if (on) { pop.querySelector('.lp-t b').textContent = EX.title || 'মডেল টেস্ট'; pop.querySelector('.lp-time').textContent = clock(exLeft()); pop.querySelector('.lp-c').classList.toggle('low', exLeft() <= 300); }
    }
  }
  setInterval(liveTab, 1000);
  (function () { var l = document.querySelector('.side .logo'), m = document.querySelector('.mb-logo'); if (l && m) m.innerHTML = l.innerHTML; })();
  if ($('mbMenu')) $('mbMenu').addEventListener('click', function () { navOpen(!document.documentElement.classList.contains('navopen')); });
  if ($('railTopics')) $('railTopics').addEventListener('click', function () { navOpen(!document.documentElement.classList.contains('navopen')); });
  function find() { navOpen(true); setTimeout(function () { $('q').focus(); }, 60); }
  document.addEventListener('click', function (e) { if (e.target.closest('[data-find]')) find(); var t = e.target.closest('[data-toc]'); if (t) { var x = tocHeads()[+t.getAttribute('data-toc')]; if (x) window.scrollTo({ top: x.getBoundingClientRect().top + window.scrollY - 84, behavior: 'smooth' }); } });
  document.addEventListener('keydown', function (e) { if (e.key === '/' && !/INPUT|TEXTAREA/.test((e.target || {}).tagName || '')) { e.preventDefault(); find(); } });
  if ($('tabTopics')) $('tabTopics').addEventListener('click', function () { navOpen(true); });
  if ($('scrim')) $('scrim').addEventListener('click', function () { navOpen(false); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') navOpen(false); });
  window.addEventListener('scroll', function () { document.documentElement.classList.toggle('scrolled', window.scrollY > 4); }, { passive: true });

  /* ---------- ইভেন্ট ---------- */
  $('q').addEventListener('input', function (e) { S.q = e.target.value; renderTree(); });
  $('filt').addEventListener('click', function (e) { var b = e.target.closest('[data-f]'); if (!b) return; S.filter = +b.getAttribute('data-f'); renderFilt(); renderTree(); });
  $('tree').addEventListener('click', function (e) { if (e.target.closest('.sub')) setTimeout(function () { navOpen(false); }, 0); });
  $('tree').addEventListener('click', function (e) { var b = e.target.closest('[data-g]'); if (!b) return; var id = b.getAttribute('data-g'), was = !!S.open[id]; S.open = {}; S.open[id] = !was; renderTree(); treeTo('[data-g="' + id + '"]'); });
  $('tree').addEventListener('click', function (e) {
    var b = e.target.closest('[data-t]'); if (!b) return; var id = b.getAttribute('data-t'), now = b.getAttribute('aria-expanded') === 'true';
    S.topen = {}; S.topen[id] = !now; renderTree(); treeTo('[data-t="' + id + '"]');
  });
  /* চাপ দেওয়া সারিটা যেন চোখের সামনেই থাকে */
  function treeTo(sel) {
    var x = $('tree').querySelector(sel), sd = $('side'); if (!x) return; x.focus({ preventScroll: true });
    var y = x.getBoundingClientRect().top - sd.getBoundingClientRect().top; if (y < 70 || y > sd.clientHeight * .55) sd.scrollTop += y - 76;
  }
  document.addEventListener('submit', function (e) {
    if (e.target.id === 'apform') { e.preventDefault(); adminLogin($('apw').value); return; }
    if (e.target.id !== 'pform') return; e.preventDefault(); enter($('pname').value);
  });
  document.addEventListener('click', function (e) { if (e.target.closest('[data-apback]')) renderLogin(); });
  $('main').addEventListener('input', function (e) { if (e.target.id !== 'adq') return; AD.q = e.target.value; var pos = e.target.selectionStart; renderAdmin(); var i = $('adq'); if (i) { i.focus(); try { i.setSelectionRange(pos, pos); } catch (x) {} } });
  document.addEventListener('click', function (e) { var kn = e.target.closest('[data-known]'); if (kn) enter(kn.getAttribute('data-known')); });
  $('main').addEventListener('change', onExamChange);
  $('main').addEventListener('click', function (e) {
    if ((S.view === 'exam' || S.view === 'examres') && onExamClick(e)) return;
    if (S.view === 'admin') {
      var au = e.target.closest('[data-aduser]'); if (au) { var id = au.getAttribute('data-aduser'); AD.open = AD.open === id ? null : id; renderAdmin(); return; }
      var aa = e.target.closest('[data-adact]');
      if (aa) { var act = aa.getAttribute('data-adact'); if (act === 'reload') { AD.users = null; renderAdmin(); } else { ME = null; U.store.set('bcsn-profile', null); P = blankP(); loadEx(); AD.users = null; location.hash = 'home'; route(); } return; }
    }
    var qsb = e.target.closest('[data-qsheet]'); if (qsb) { qsheet(qsb.getAttribute('data-qsheet') === 'open'); return; }
    var pa = e.target.closest('[data-pact]'); if (pa) { ME = null; U.store.set('bcsn-profile', null); P = blankP(); loadEx(); U.toast(pa.getAttribute('data-pact') === 'logout' ? 'লগআউট হয়েছে' : 'নতুন নামে ঢুকুন'); route(); return; }
    var gc = e.target.closest('[data-gopen]'); if (gc) S.open[gc.getAttribute('data-gopen')] = true;
    var mf = e.target.closest('[data-mf]'); if (mf) { S.mapF = +mf.getAttribute('data-mf'); renderResult(); return; }
    var a = e.target.closest('[data-act]'), s = byId[S.sel];
    if (a && s) {
      var act = a.getAttribute('data-act');
      if (act === 'read') { S.mode = 'read'; S.subset = null; U.store.set('bcsn-mode', 'read'); renderStudy(); }
      else if (act === 'prac') { S.mode = 'prac'; U.store.set('bcsn-mode', 'prac'); S.ans = {}; S.peek = {}; S.start = Date.now(); renderStudy(); }
      else if (act === 'done') { if (P.done[s.id]) delete P.done[s.id]; else P.done[s.id] = 1; save(); renderStudy(); renderTree(); renderMe(); U.toast(P.done[s.id] ? 'পড়া শেষ হিসেবে চিহ্নিত' : 'চিহ্ন তুলে নেওয়া হলো'); }
      else if (act === 'result') {
        var f = full(s), sc = scoreOf(f);
        if (!S.subset) { P.res[s.id] = { ok: sc.ok, wrong: sc.wrong, tot: sc.tot, at: Date.now() }; save(); }
        logPractice(s, f, sc);
        S.mapF = 0; location.hash = 'result';
      }
      else if (act === 'retry-wrong' || act === 'retry-all') {
        var f2 = full(s), wr = [];
        (f2.questions || []).forEach(function (o, i) { var p = S.ans[i]; if (R.isMcq(o) && p !== undefined && o.opts[p] !== o.a) wr.push(i); });
        S.subset = act === 'retry-wrong' ? wr : null; S.qopen = true; S.mode = 'prac'; S.ans = {}; S.peek = {}; S.start = Date.now();
        location.hash = U.toHash(s.id); if (S.view === 'study') renderStudy();
      }
      return;
    }
    var op = e.target.closest('[data-op]'), pk = e.target.closest('[data-peek]');
    if ((op || pk) && S.view === 'study' && S.mode === 'prac') {
      var art = e.target.closest('.q'), i = +art.getAttribute('data-i'), fq = full(s);
      if (op) { if (S.ans[i] !== undefined) return; S.ans[i] = +op.getAttribute('data-op'); }
      else S.peek[i] = true;
      renderQs(fq);
    }
  });
  window.addEventListener('hashchange', function () { closeReview(); route(); });

  loadEx();
  renderFilt();
  route();
})();

/* ---------- মোবাইলে দ্রুত স্ক্রল: ডানদিকের হাতল টেনে যেকোনো জায়গায় ---------- */
(function () {
  var U = window.U, bn = U.bn, mq = window.matchMedia('(max-width:1000px)');
  var h = document.createElement('div'); h.className = 'fsc'; h.setAttribute('aria-hidden', 'true');
  h.innerHTML = '<div class="fsc-l"></div><div class="fsc-k"><svg width="14" height="22" viewBox="0 0 14 22" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M3 7l4-4 4 4M3 15l4 4 4-4"/></svg></div>';
  document.body.appendChild(h);
  var knob = h.querySelector('.fsc-k'), lab = h.querySelector('.fsc-l'), drag = null, hideT = 0;
  function box() { var q = document.documentElement.classList.contains('qopen') && document.getElementById('qs'); return q || null; }
  function metrics() {
    var b = box();
    if (b) return { el: b, top: b.scrollTop, max: b.scrollHeight - b.clientHeight, view: b.clientHeight };
    var de = document.documentElement; return { el: null, top: window.scrollY, max: de.scrollHeight - window.innerHeight, view: window.innerHeight };
  }
  function bounds() {
    var cs = getComputedStyle(h), t = parseFloat(cs.getPropertyValue('--ft')) || 70, bt = parseFloat(cs.getPropertyValue('--fb')) || 80;
    var ex = document.getElementById('exbar'); if (ex && !box()) t = Math.max(t, ex.getBoundingClientRect().bottom + 6);
    return { t: t, len: window.innerHeight - t - bt - knob.offsetHeight };
  }
  function label(m) {
    var html = document.documentElement, list, sel = html.classList.contains('inexam') ? '.xq' : (box() ? '#qs article, #qs .q, #qs [id^="q"]' : null);
    if (sel) {
      list = document.querySelectorAll(sel);
      if (list.length) {
        var lim = (box() ? box().getBoundingClientRect().top : bounds().t) + 10, n = 0;
        for (var i = 0; i < list.length; i++) { if (list[i].getBoundingClientRect().bottom > lim) { n = i; break; } n = i; }
        if (m.max > 0 && m.top >= m.max - 2) n = list.length - 1;
        return 'প্রশ্ন ' + bn(n + 1) + '/' + bn(list.length);
      }
    }
    return bn(Math.round(m.max > 0 ? m.top / m.max * 100 : 0)) + '%';
  }
  function place() {
    var m = metrics(), bd = bounds(), ok = mq.matches && m.max > m.view * 1.5 && !document.documentElement.classList.contains('palopen') && !document.documentElement.classList.contains('navopen');
    h.classList.toggle('can', ok); if (!ok) return;
    var r = m.max > 0 ? Math.min(1, Math.max(0, m.top / m.max)) : 0;
    knob.style.transform = 'translateY(' + (bd.t + r * bd.len) + 'px)';
    lab.style.transform = 'translateY(' + (bd.t + r * bd.len + knob.offsetHeight / 2) + 'px) translateY(-50%)';
    lab.textContent = label(m);
  }
  function show() { h.classList.add('on'); clearTimeout(hideT); if (!drag) hideT = setTimeout(function () { h.classList.remove('on'); }, 1600); }
  function onScroll() { place(); if (h.classList.contains('can')) show(); }
  window.addEventListener('scroll', onScroll, { passive: true });
  document.addEventListener('scroll', function (e) { if (e.target && e.target.id === 'qs') onScroll(); }, { passive: true, capture: true });
  window.addEventListener('resize', place);
  knob.addEventListener('pointerdown', function (e) {
    e.preventDefault(); var bd = bounds(); var cur = knob.getBoundingClientRect().top;
    drag = { off: e.clientY - cur }; knob.setPointerCapture(e.pointerId); h.classList.add('drag', 'on'); clearTimeout(hideT);
  });
  knob.addEventListener('pointermove', function (e) {
    if (!drag) return; var bd = bounds(), m = metrics();
    var r = Math.min(1, Math.max(0, (e.clientY - drag.off - bd.t) / Math.max(1, bd.len))), y = Math.round(r * m.max);
    if (m.el) m.el.scrollTop = y; else window.scrollTo(0, y);
    place();
  });
  function end() { if (!drag) return; drag = null; h.classList.remove('drag'); show(); }
  knob.addEventListener('pointerup', end); knob.addEventListener('pointercancel', end);
})();

/* ডেস্কটপ: সাইডবার লুকানো/দেখানো, পছন্দ মনে রাখে */
(function () {
  var btn = document.getElementById('sideTog'); if (!btn) return;
  var root = document.documentElement, KEY = 'qb_sideoff';
  function set(off, save) {
    root.classList.toggle('sideoff', off);
    var t = off ? 'সাইডবার দেখান' : 'সাইডবার লুকান';
    btn.setAttribute('aria-expanded', off ? 'false' : 'true'); btn.setAttribute('aria-label', t); btn.title = t;
    if (save) { try { localStorage.setItem(KEY, off ? '1' : '0'); } catch (e) {} }
  }
  var saved = false; try { saved = localStorage.getItem(KEY) === '1'; } catch (e) {}
  set(saved, false);
  btn.addEventListener('click', function () {
    set(!root.classList.contains('sideoff'), true);
    setTimeout(function () { window.dispatchEvent(new Event('resize')); }, 320);
  });
})();
