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
  var MARK = { g_bd: 'বা', g_intl: 'আ', g_geo: 'ভূ', g_bank: '৳', g_sci: 'বি', g_eng: 'En', g_bangla: 'অ', g_math: 'গ', g_ethics: 'নৈ', g_law: 'আই', g_current: 'সা', g_sports: 'খে' };
  function gIdx(gid) { for (var i = 0; i < G.length; i++) if (G[i].id === gid) return i; return 0; }
  function gMark(g) { return MARK[g.id] || String(g.name || '?').slice(0, 1); }

  /* ---------- অগ্রগতি (এই ব্রাউজারে) ---------- */
  /* ---------- প্রোফাইল: নাম দিয়ে ঢোকা; অগ্রগতি নাম অনুযায়ী এই ব্রাউজারে + ডেটাবেসে ---------- */
  function hashId(str) { var h = 5381, h2 = 52711; for (var i = 0; i < str.length; i++) { var c = str.charCodeAt(i); h = (h * 33) ^ c; h2 = (h2 * 31) ^ c; } return 'p_' + (h >>> 0).toString(36) + (h2 >>> 0).toString(36); }
  function blankP() { return { done: {}, seen: {}, res: {}, last: '', upd: 0 }; }
  var ME = U.store.get('bcsn-profile', null), P = blankP(), pdb = null, saveT = null;
  function loadLocal() {
    P = blankP(); if (!ME) return;
    var d = U.store.get('bcsn-p-' + ME.id, null);
    if (!d && !U.store.get('bcsn-migrated', 0)) { /* আগের (নামহীন) অগ্রগতি প্রথম প্রোফাইলে নিয়ে আসা */
      d = { done: U.store.get('bcsn-done', {}), seen: U.store.get('bcsn-seen', {}), res: U.store.get('bcsn-res', {}), last: U.store.get('bcsn-last', ''), upd: 1 };
      U.store.set('bcsn-migrated', 1);
    }
    if (d) for (var k in P) if (d[k] != null) P[k] = d[k];
  }
  function mergeP(r) {
    if (!r) return false;
    var ch = false, k;
    ['done', 'seen'].forEach(function (f) { for (k in (r[f] || {})) if (!P[f][k]) { P[f][k] = 1; ch = true; } });
    for (k in (r.res || {})) { var a = P.res[k], b = r.res[k]; if (!a || (b.at || 0) > (a.at || 0)) { P.res[k] = b; ch = true; } }
    if ((r.upd || 0) > (P.upd || 0) && r.last && r.last !== P.last) { P.last = r.last; ch = true; }
    return ch;
  }
  function save() {
    if (!ME) return;
    P.upd = Date.now(); U.store.set('bcsn-p-' + ME.id, P);
    if (!pdb) return;
    clearTimeout(saveT);
    saveT = setTimeout(function () {
      try { pdb.doc('profiles/' + ME.id).set({ name: ME.name, done: P.done, seen: P.seen, res: P.res, last: P.last, upd: P.upd }).catch(function () {}); } catch (e) {}
    }, 1500);
  }
  function loadRemote() {
    if (!pdb || !ME) return;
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
    loadLocal(); loadRemote(); return true;
  }
  loadLocal();
  if (window.claude && claude.use) claude.use('db').then(function (db) { if (!db) return; pdb = db; loadRemote(); }, function () {});
  function status(sid) {
    if (P.done[sid]) return 'done';
    var r = P.res[sid];
    if (r && r.ok + r.wrong > 0 && r.ok / (r.ok + r.wrong) < 0.5) return 'weak';
    if (P.seen[sid]) return 'part';
    return 'none';
  }

  /* ---------- অবস্থা ---------- */
  var S = { view: 'home', sel: null, q: '', filter: 0, open: {}, mode: 'read', ans: {}, peek: {}, subset: null, start: 0, mapF: 0 };
  var FILT = [['সব', null], ['চলমান', 'part'], ['বাকি', 'none'], ['দুর্বল', 'weak']];

  /* ---------- সাইডবার ---------- */
  function ring(p, size, stroke, label) {
    var r = (size - stroke) / 2, c = 2 * Math.PI * r, d = (p * c).toFixed(1);
    return '<svg class="ring" width="' + size + '" height="' + size + '" viewBox="0 0 ' + size + ' ' + size + '" role="img" aria-label="' + esc(label) + '">'
      + '<circle cx="' + size / 2 + '" cy="' + size / 2 + '" r="' + r + '" fill="none" class="rt" stroke-width="' + stroke + '"/>'
      + '<circle cx="' + size / 2 + '" cy="' + size / 2 + '" r="' + r + '" fill="none" class="rv" stroke-width="' + stroke + '" stroke-linecap="round" stroke-dasharray="' + d + ' ' + c.toFixed(1) + '" transform="rotate(-90 ' + size / 2 + ' ' + size / 2 + ')"/></svg>';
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
          if (want && status(s.id) !== want) return false;
          if (!q) return true;
          return (s.name || '').toLowerCase().indexOf(q) > -1 || (t.name || '').toLowerCase().indexOf(q) > -1 || (g.name || '').toLowerCase().indexOf(q) > -1;
        });
        if (!vis.length) return;
        shown += vis.length;
        var node = tdn === ss.length ? 'full' : (tdn || tpart) ? 'some' : 'zero';
        tHtml += '<div class="tp"><span class="node ' + node + '" aria-hidden="true">' + (node === 'full' ? '✓' : '') + '</span>'
          + '<div class="tph"><span>' + esc(t.name) + '</span><span class="tc' + (node === 'full' ? ' ok' : '') + '">' + bn(tdn) + '/' + bn(ss.length) + '</span></div>'
          + '<div class="subs">' + vis.map(function (s) {
            var st = status(s.id), cur = S.sel === s.id && S.view !== 'home';
            return '<a class="sub ' + st + (cur ? ' cur' : '') + '" href="#' + U.toHash(s.id) + '"' + (cur ? ' aria-current="page"' : '') + '>'
              + ICON[st] + '<span class="sn">' + esc(s.name) + '</span><span class="badge">' + (st === 'weak' ? 'দুর্বল' : bn(s.nq || 0)) + '</span></a>';
          }).join('') + '</div></div>';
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
    var weak = ORDER.filter(function (id) { return status(id) === 'weak'; }).slice(0, 4);
    var h = '<div class="home">'
      + '<section class="hero"><div class="ht"><p class="eyebrow">বিসিএস প্রিলিমিনারি · ব্যাংক · সরকারি চাকরি</p>'
      + '<h1>' + (ME ? esc(ME.name) + ', আজ কোন সাবটপিক শেষ করবেন?' : 'আজ কোন সাবটপিক শেষ করবেন?') + '</h1>'
      + '<p class="hs">' + bn(G.length) + 'টি বিষয়, ' + bn(T.length) + 'টি টপিক, ' + bn(SUBS.length) + 'টি সাবটপিক আর ' + bn(nq.toLocaleString('en-IN')) + 'টি প্রশ্ন — প্রতিটির নোট ও ব্যাখ্যাসহ।</p>'
      + (last ? '<a class="cont" href="#' + U.toHash(last.id) + '"><span><small>' + (P.last ? 'যেখানে ছিলেন' : 'শুরু করুন') + ' · ' + esc(lg ? lg.name : '') + '</small><b>' + esc(last.name) + '</b></span><span class="go">পড়ুন →</span></a>' : '')
      + '</div><div class="hr">' + ring(p, 168, 16, bn(Math.round(p * 100)) + '% সম্পন্ন') + '<div class="hrt"><b>' + bn(Math.round(p * 100)) + '%</b><small>' + bn(n) + '/' + bn(ORDER.length) + ' সাবটপিক</small></div></div></section>';
    if (weak.length) {
      h += '<section class="weakbox"><h2>আবার দেখা দরকার</h2><div class="wl">' + weak.map(function (id) {
        var s = byId[id], r = P.res[id];
        return '<a href="#' + U.toHash(id) + '"><b>' + esc(s.name) + '</b><small>শেষবার ' + bn(r.ok) + '/' + bn(r.ok + r.wrong) + ' সঠিক</small></a>';
      }).join('') + '</div></section>';
    }
    h += '<h2 class="h2">বিষয়সমূহ</h2><div class="ggrid">' + G.map(function (g) {
      var tps = topicsOf(g.id), all = 0, dn = 0, q = 0, first = null;
      tps.forEach(function (t) { subsOf(t.id).forEach(function (s) { all++; q += s.nq || 0; if (P.done[s.id]) dn++; if (!first) first = s.id; }); });
      var pc = all ? Math.round(dn / all * 100) : 0;
      return '<a class="gcard c' + (gIdx(g.id) % 6) + '" href="#' + (first ? U.toHash(first) : 'home') + '" data-gopen="' + esc(g.id) + '">'
        + '<span class="gm">' + esc(gMark(g)) + '</span><b>' + esc(g.name) + '</b>'
        + '<small>' + bn(tps.length) + ' টপিক · ' + bn(all) + ' সাবটপিক · ' + bn(q.toLocaleString('en-IN')) + ' প্রশ্ন</small>'
        + '<span class="bar"><i style="width:' + pc + '%"></i></span><span class="pc">' + bn(pc) + '% শেষ</span></a>';
    }).join('') + '</div><p class="fine">' + (ME ? 'অগ্রগতি “' + esc(ME.name) + '” নামে জমা থাকে' + (window.claude ? ' — অন্য ডিভাইসে একই নাম দিয়ে ঢুকলে ফিরে পাবেন।' : ' (এই ব্রাউজারে)।') : '') + '</p></div>';
    $('main').innerHTML = h;
  }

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
    var head = '<header class="top"><div class="tl"><p class="crumb"><a href="#home">হোম</a> › ' + esc(g ? g.name : '') + ' › ' + esc(t ? t.name : '') + '</p><h1>' + esc(s.name) + '</h1></div>'
      + '<div class="tr"><button type="button" class="btn' + (P.done[s.id] ? ' on' : '') + '" data-act="done">' + (P.done[s.id] ? '✓ পড়া শেষ' : 'পড়া শেষ চিহ্নিত করুন') + '</button></div></header>';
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
    var notes = '<article class="notes"><div class="chips"><span class="chip t">' + bn(qs.length) + 'টি প্রশ্ন</span>'
      + (hot ? '<span class="chip a">' + bn(hot) + 'টি বহুবার এসেছে</span>' : '') + '<span class="chip">~' + bn(mins) + ' মিনিটের পড়া</span></div>'
      + (R.detail(f.detail) || '<p class="muted">এই সাবটপিকে এখনো বিস্তারিত লেখা হয়নি।</p>')
      + '<nav class="pn">' + (nb.prev ? '<a href="#' + U.toHash(nb.prev.id) + '"><small>আগের</small><b>← ' + esc(nb.prev.name) + '</b></a>' : '<span></span>')
      + (nb.next ? '<a class="nx" href="#' + U.toHash(nb.next.id) + '"><small>পরের</small><b>' + esc(nb.next.name) + ' →</b></a>' : '') + '</nav></article>';
    $('main').innerHTML = head + '<div class="panes">' + notes + '<section class="qs" id="qs" aria-label="প্রশ্ন"></section></div>'
      + (qs.length ? '<button type="button" class="qfab" data-qsheet="open"><span>প্রশ্ন অনুশীলন</span><b>' + bn(qs.length) + '</b></button>' : '');
    renderQs(f); qsheet(S.qopen);
  }
  function renderQs(f) {
    var sc = scoreOf(f), prac = S.mode === 'prac', items = list(f);
    var h = '<div class="qbar"><button type="button" class="qclose" data-qsheet="close" aria-label="বন্ধ করুন">← নোটে ফিরুন</button><span class="qbt">' + esc((byId[S.sel] || {}).name || '') + '</span></div><div class="qhead"><h2>প্রশ্ন</h2><span class="cnt">' + bn(items.length) + 'টি</span>' + (S.subset ? '<span class="chip a">শুধু ভুলগুলো</span>' : '') + '<span class="sp1"></span><div class="seg" role="group" aria-label="মোড"><button type="button" data-act="read" aria-pressed="' + (S.mode === 'read') + '">উত্তরসহ পড়া</button><button type="button" data-act="prac" aria-pressed="' + (S.mode === 'prac') + '">প্র্যাকটিস মোড</button></div></div>';
    if (prac && sc.tot) {
      var done = sc.ok + sc.wrong;
      h += '<div class="score"><span>স্কোর ' + bn(sc.ok) + '/' + bn(done) + '</span><span class="sb"><i style="width:' + (done ? sc.ok / done * 100 : 0) + '%"></i></span>'
        + '<span class="sm">' + bn(done) + '/' + bn(sc.tot) + ' উত্তর</span><button type="button" data-act="result"' + (done ? '' : ' disabled') + '>ফলাফল দেখুন</button></div>';
    }
    h += items.map(function (x) { return R.q(x.o, x.i, S.mode, S.ans[x.i], S.peek[x.i]); }).join('') || '<p class="muted">এই সাবটপিকে কোনো প্রশ্ন নেই।</p>';
    $('qs').innerHTML = h;
  }

  /* মোবাইলে প্রশ্নগুলো নোটের নিচে নয়, উপরে আলাদা পর্দায় খোলে */
  function qsheet(on) {
    S.qopen = !!on; document.documentElement.classList.toggle('qopen', S.qopen);
    var q = $('qs'); if (q && on) q.scrollTop = 0;
  }

  function topMain() {
    if (window.innerWidth > 1000) return;
    var go = function () { var mn = $('main'); if (mn) window.scrollTo(0, mn.getBoundingClientRect().top + window.pageYOffset); };
    go(); setTimeout(go, 60); setTimeout(go, 400);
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
      + '<circle cx="90" cy="90" r="74" fill="none" stroke="#5EEAD4" stroke-width="16" stroke-linecap="round" stroke-dasharray="' + okL.toFixed(1) + ' ' + C.toFixed(1) + '" transform="rotate(-90 90 90)"/>'
      + '<circle cx="90" cy="90" r="74" fill="none" stroke="#FCA5A5" stroke-width="16" stroke-dasharray="' + wL.toFixed(1) + ' ' + C.toFixed(1) + '" stroke-dashoffset="-' + okL.toFixed(1) + '" transform="rotate(-90 90 90)"/>'
      + '<text x="90" y="94" text-anchor="middle" font-weight="800" font-size="42" fill="#fff">' + bn(marks) + '</text><text x="90" y="122" text-anchor="middle" font-size="15" fill="#CCFBF1">' + bn(sc.tot) + ' নম্বরের মধ্যে</text></svg>'
      + '<div><p class="rk">' + esc(s.name) + (S.subset ? ' · শুধু ভুলগুলো' : '') + '</p><h2>' + msg + '</h2><div class="pills">'
      + '<span>✓ ' + bn(sc.ok) + ' সঠিক</span><span>✕ ' + bn(sc.wrong) + ' ভুল (−' + bn(sc.wrong * 0.5) + ')</span><span>○ ' + bn(sc.skip) + ' ফাঁকা</span><span>সময় ' + bn(Math.floor(secs / 60)) + ':' + bn(String(secs % 60).padStart(2, '0')) + '</span></div></div></section>'
      + '<div class="kpis"><div class="kpi"><small>নির্ভুলতা</small><b>' + bn(acc) + '%</b><span>যতগুলোর উত্তর দিয়েছেন</span></div>'
      + '<div class="kpi"><small>প্রতি প্রশ্নে গড়</small><b>' + bn(done ? Math.round(secs / done) : 0) + ' সে.</b><span>প্রিলিতে লক্ষ্য ৩৬ সে.</span></div>'
      + '<div class="kpi a"><small>“বহুবার এসেছে” প্রশ্নে</small><b>' + bn(hot[0]) + '/' + bn(hot[1]) + '</b><span>পরীক্ষার জন্য সবচেয়ে জরুরি</span></div>'
      + '<div class="kpi r"><small>“ট্র্যাপ” প্রশ্নে</small><b>' + bn(trap[0]) + '/' + bn(trap[1]) + '</b><span>ফাঁদ চেনার দক্ষতা</span></div></div>'
      + '<section class="card"><div class="ch"><h2>প্রশ্নের মানচিত্র</h2><div class="seg" role="group" aria-label="ফিল্টার">' + MF.map(function (m, i) { return '<button type="button" data-mf="' + i + '" aria-pressed="' + (S.mapF === i) + '">' + m[0] + '</button>'; }).join('') + '</div></div><div class="tiles">' + tiles + '</div></section>'
      + '<div class="ra"><button type="button" class="btn pri" data-act="retry-wrong"' + (wrongs.length ? '' : ' disabled') + '>ভুল ' + bn(wrongs.length) + 'টি আবার প্র্যাকটিস করুন</button><button type="button" class="btn" data-act="retry-all">পুরো সেট আবার</button>'
      + (nb.next ? '<a class="btn" href="#' + U.toHash(nb.next.id) + '">পরের সাবটপিক: ' + esc(nb.next.name) + ' →</a>' : '') + '</div>'
      + (wrongs.length ? '<h2 class="h2">ভুল প্রশ্নগুলো — ব্যাখ্যাসহ</h2><div class="wq">' + wrongs.map(function (x) { return R.q(x.o, x.i, 'prac', S.ans[x.i]); }).join('') + '</div>' : '')
      + '</div>';
    $('main').innerHTML = h;
  }

  /* ---------- আমার ফলাফল (সব প্র্যাকটিসের ইতিহাস) ---------- */
  function renderResults() {
    var ids = Object.keys(P.res).filter(function (id) { return byId[id] && P.res[id].ok + P.res[id].wrong > 0; });
    ids.sort(function (a, b) { var x = P.res[a], y = P.res[b]; return x.ok / (x.ok + x.wrong) - y.ok / (y.ok + y.wrong); });
    var tOk = 0, tW = 0; ids.forEach(function (id) { tOk += P.res[id].ok; tW += P.res[id].wrong; });
    var acc = tOk + tW ? Math.round(tOk / (tOk + tW) * 100) : 0;
    var h = '<header class="top"><div class="tl"><p class="crumb"><a href="#home">হোম</a> › আমার ফলাফল</p><h1>আমার ফলাফল</h1></div></header><div class="res">';
    if (!ids.length) {
      h += '<div class="state"><h3>এখনো কোনো প্র্যাকটিস দেননি</h3><p>যেকোনো সাবটপিকে “প্র্যাকটিস” চালু করে উত্তর দিন, তারপর “ফলাফল দেখুন” চাপুন — ফলাফল এখানে জমা থাকবে।</p></div></div>';
      $('main').innerHTML = h; return;
    }
    h += '<div class="kpis"><div class="kpi"><small>প্র্যাকটিস করা সাবটপিক</small><b>' + bn(ids.length) + '</b><span>মোট ' + bn(SUBS.length) + 'টির মধ্যে</span></div>'
      + '<div class="kpi"><small>মোট নির্ভুলতা</small><b>' + bn(acc) + '%</b><span>' + bn(tOk) + ' সঠিক · ' + bn(tW) + ' ভুল</span></div>'
      + '<div class="kpi r"><small>দুর্বল সাবটপিক</small><b>' + bn(ids.filter(function (id) { return status(id) === 'weak'; }).length) + '</b><span>৫০%-এর কম সঠিক</span></div></div>'
      + '<section class="card"><div class="ch"><h2>সাবটপিক অনুযায়ী — দুর্বলগুলো আগে</h2></div><div class="hist">' + ids.map(function (id) {
        var r = P.res[id], s = byId[id], t = topicOf[s.topicId], p = Math.round(r.ok / (r.ok + r.wrong) * 100);
        var c = p >= 80 ? 'g' : p >= 50 ? 'a' : 'r';
        return '<a class="hrow" href="#' + U.toHash(id) + '"><span class="hn"><b>' + esc(s.name) + '</b><small>' + esc(t ? t.name : '') + '</small></span>'
          + '<span class="hb"><i class="' + c + '" style="width:' + p + '%"></i></span><span class="hp ' + c + '">' + bn(p) + '%</span><span class="hc">' + bn(r.ok) + '/' + bn(r.ok + r.wrong) + '</span></a>';
      }).join('') + '</div></section></div>';
    $('main').innerHTML = h;
  }

  /* ---------- নাম দিয়ে ঢোকা ---------- */
  function renderLogin() {
    var known = U.store.get('bcsn-known', []);
    var gate = $('pgate'); if (!gate) { gate = document.createElement('div'); gate.id = 'pgate'; gate.className = 'pgate'; gate.setAttribute('role', 'dialog'); gate.setAttribute('aria-modal', 'true'); gate.setAttribute('aria-label', 'নাম দিয়ে ঢুকুন'); document.body.appendChild(gate); }
    document.documentElement.classList.add('gated');
    gate.innerHTML = '<div class="plogin"><span class="pl-logo" aria-hidden="true">' + (document.querySelector('.logo') || {}).innerHTML + '</span>'
      + '<h1>স্বাগতম! আপনার নাম লিখুন</h1><p class="muted">শুধু নাম দিলেই হবে — কোন সাবটপিক পড়েছেন, কোথায় থেমেছেন আর প্র্যাকটিসের ফলাফল এই নামে জমা থাকবে।' + (window.claude ? ' অন্য ডিভাইসে একই নাম লিখলে অগ্রগতি ফিরে পাবেন।' : ' অগ্রগতি এই ব্রাউজারে জমা থাকে।') + '</p>'
      + '<form id="pform" class="pform" autocomplete="off"><label class="sr" for="pname">আপনার নাম</label><input id="pname" maxlength="40" placeholder="যেমন: রাফি আহমেদ" required' + (ME ? ' value="' + esc(ME.name) + '"' : '') + '><button class="btn pri" type="submit">শুরু করুন →</button></form>'
      + (known.length ? '<div class="pknown"><small>এই ব্রাউজারে আগে যাঁরা ঢুকেছেন</small><div>' + known.map(function (n) { return '<button type="button" class="btn" data-known="' + esc(n) + '">' + esc(n) + '</button>'; }).join('') + '</div></div>' : '')
      + '<p class="fine">নাম মনে রাখুন — বানান হুবহু একই হতে হবে (ছোট-বড় হাতের অক্ষর আলাদা ধরা হয় না)।</p></div>';
    var inp = $('pname'); if (inp) setTimeout(function () { try { inp.focus(); } catch (e) {} }, 30);
  }
  function closeGate() { var g = $('pgate'); if (g) g.remove(); document.documentElement.classList.remove('gated'); }
  function enter(name) { if (!login(name)) { U.toast('নাম লিখুন'); return; } closeGate(); U.toast('স্বাগতম, ' + ME.name + '!'); location.hash = P.last && byId[P.last] ? U.toHash(P.last) : 'home'; route(); }

  /* ---------- আমার প্রোফাইল ---------- */
  function renderProfile() {
    if (!ME) return renderLogin();
    var n = 0, seen = 0; ORDER.forEach(function (id) { if (P.done[id]) n++; if (P.seen[id]) seen++; });
    var tOk = 0, tW = 0, np = 0; for (var k in P.res) if (byId[k]) { tOk += P.res[k].ok; tW += P.res[k].wrong; np++; }
    var acc = tOk + tW ? Math.round(tOk / (tOk + tW) * 100) : 0, last = byId[P.last];
    var h = '<header class="top"><div class="tl"><p class="crumb"><a href="#home">হোম</a> › আমার প্রোফাইল</p><h1>' + esc(ME.name) + '</h1></div>'
      + '<div class="tr"><button type="button" class="btn" data-pact="switch">অন্য নামে ঢুকুন</button></div></header><div class="res">'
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
      + '<p class="fine">অগ্রগতি “' + esc(ME.name) + '” নামে ' + (window.claude ? 'এই ব্রাউজারে ও অনলাইনে জমা থাকে। অন্য ডিভাইসে একই নাম দিয়ে ঢুকলে সব ফিরে পাবেন।' : 'এই ব্রাউজারে জমা থাকে।') + '</p></div>';
    $('main').innerHTML = h;
  }

  /* ---------- রুট ---------- */
  function route() {
    var h = (location.hash || '').replace(/^#/, '');
    if (!ME) { S.view = 'login'; renderTree(); renderMe(); renderLogin(); return; }
    if (S.qopen && !hashMap[h]) qsheet(false);
    if (h === 'profile') { S.view = 'profile'; }
    else if (h === 'result' && S.sel && byId[S.sel]) { S.view = 'result'; }
    else if (h === 'results') { S.view = 'results'; }
    else if (hashMap[h]) {
      var sid = hashMap[h];
      if (S.sel !== sid) { S.qopen = false; S.mode = U.store.get('bcsn-mode', 'prac') === 'read' ? 'read' : 'prac'; S.ans = {}; S.peek = {}; S.subset = null; S.start = Date.now(); }
      S.sel = sid; S.view = 'study'; P.seen[sid] = 1; P.last = sid; save();
      var t = topicOf[byId[sid].topicId]; if (t) S.open[t.groupId] = true;
    } else { S.view = 'home'; }
    renderTree(); renderMe();
    if (S.view === 'home') renderHome(); else if (S.view === 'profile') renderProfile(); else if (S.view === 'results') renderResults(); else if (S.view === 'result') renderResult(); else renderStudy();
    [].forEach.call(document.querySelectorAll('#mnav a'), function (a) { var on = a.getAttribute('data-v') === S.view; if (on) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); });
    window.scrollTo(0, 0); if (S.view === 'study') topMain();
    var cur = window.innerWidth > 1000 && document.querySelector('.sub.cur'); if (cur && cur.scrollIntoView) cur.scrollIntoView({ block: 'nearest' });
  }

  /* ---------- ইভেন্ট ---------- */
  $('q').addEventListener('input', function (e) { S.q = e.target.value; renderTree(); });
  $('filt').addEventListener('click', function (e) { var b = e.target.closest('[data-f]'); if (!b) return; S.filter = +b.getAttribute('data-f'); renderFilt(); renderTree(); });
  $('tree').addEventListener('click', function (e) { var b = e.target.closest('[data-g]'); if (!b) return; var id = b.getAttribute('data-g'); S.open[id] = !S.open[id]; renderTree(); });
  document.addEventListener('submit', function (e) { if (e.target.id !== 'pform') return; e.preventDefault(); enter($('pname').value); });
  document.addEventListener('click', function (e) { var kn = e.target.closest('[data-known]'); if (kn) enter(kn.getAttribute('data-known')); });
  $('main').addEventListener('click', function (e) {
    var qsb = e.target.closest('[data-qsheet]'); if (qsb) { qsheet(qsb.getAttribute('data-qsheet') === 'open'); return; }
    var pa = e.target.closest('[data-pact]'); if (pa) { ME = null; U.store.set('bcsn-profile', null); P = blankP(); route(); return; }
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
  window.addEventListener('hashchange', route);

  renderFilt();
  route();
})();
