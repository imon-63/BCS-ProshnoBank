/* বিশ্ব মানচিত্র — BCS-এর জন্য। ডেটা data/worldmap.js (Natural Earth থেকে), প্রথমবার খুললে লোড হয়। */
(function () {
  'use strict';
  var NS = 'http://www.w3.org/2000/svg';
  var BN = ['০', '১', '২', '৩', '৪', '৫', '৬', '৭', '৮', '৯'];
  function bn(n) { return String(n).replace(/\d/g, function (d) { return BN[+d]; }); }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }

  var CONT_COL = { as: [27, 92, 76], af: [45, 90, 72], eu: [262, 70, 84], na: [330, 72, 84], sa: [142, 55, 70], oc: [174, 55, 72] };
  var LAYERS = [
    ['cn', 'দেশ'], ['cap', 'রাজধানী'], ['oc', 'মহাসাগর'], ['sea', 'সাগর-উপসাগর'], ['st', 'প্রণালী ও খাল'],
    ['rv', 'নদী'], ['mt', 'পর্বত ও শৃঙ্গ'], ['ds', 'মরুভূমি'], ['gr', 'অক্ষরেখা']
  ];
  var KIND = { cn: 'দেশ', cap: 'রাজধানী', oc: 'মহাসাগর', sea: 'সাগর ও উপসাগর', st: 'প্রণালী ও খাল', rv: 'নদী', mt: 'পর্বত ও শৃঙ্গ', ds: 'মরুভূমি', lk: 'হ্রদ', gr: 'অক্ষ ও দ্রাঘিমা রেখা', x: 'বিশেষ স্থান', ct: 'মহাদেশ' };

  var M = null, IDX = {}, st = null, loading = false;

  function load(cb) {
    if (window.BCS_MAP) { cb(); return; }
    if (loading) return; loading = true;
    var s = document.createElement('script'); s.src = 'data/worldmap.js?v=20261214';
    s.onload = function () { loading = false; cb(); };
    s.onerror = function () { loading = false; var el = document.getElementById('wmStage'); if (el) el.innerHTML = '<p class="wm-err">মানচিত্র লোড হয়নি। ইন্টারনেট সংযোগ দেখে পাতাটি আবার খুলুন।</p>'; };
    document.head.appendChild(s);
  }

  function index() {
    if (M) return; M = window.BCS_MAP; IDX = {};
    function put(list, kind) { list.forEach(function (o) { if (o.id) { o.kind = kind; IDX[o.id] = o; } }); }
    put(M.countries, 'cn'); put(M.caps, 'cap'); put(M.oceans, 'oc'); put(M.seas, 'sea'); put(M.straits, 'st'); put(M.rivers, 'rv');
    put(M.ranges, 'mt'); put(M.peaks, 'mt'); put(M.deserts, 'ds'); put(M.lakes.filter(function (l) { return l.id; }), 'lk');
    put(M.special, 'x'); put(M.conts, 'ct'); put(M.grat, 'gr');
    M.capByIso = {}; M.caps.forEach(function (c) { if (c.iso) M.capByIso[c.iso] = c; });
  }

  function hue(c, i) { var b = CONT_COL[c] || [200, 20, 85]; var j = ((i * 37) % 7) - 3; return 'hsl(' + (b[0] + j * 3) + ',' + b[1] + '%,' + (b[2] + j * 1.6) + '%)'; }

  /* ---------- SVG ---------- */
  function svgMarkup() {
    var h = [], W = M.w, H = M.h;
    h.push('<defs><linearGradient id="wmSea" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#CFEAF8"/><stop offset=".5" stop-color="#B7DFF4"/><stop offset="1" stop-color="#CFEAF8"/></linearGradient>'
      + '<pattern id="wmSand" width="5" height="5" patternUnits="userSpaceOnUse"><rect width="5" height="5" fill="#F3CF86"/><circle cx="1.3" cy="1.3" r=".55" fill="#C8963E"/><circle cx="3.8" cy="3.6" r=".45" fill="#D9A550"/></pattern>'
      + '<pattern id="wmMtn" width="4" height="4" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="4" height="4" fill="#B98A5A"/><rect width="1.6" height="4" fill="#8B5E34"/></pattern></defs>');
    h.push('<path class="wm-water" d="' + M.frame + '"/>');
    h.push('<g class="k-gr">' + M.grat.map(function (g) { return '<path class="wm-grat" data-id="' + g.id + '" d="' + g.d + '"/>'; }).join('') + '</g>');
    h.push('<g class="wm-land">' + M.countries.map(function (c, i) {
      return '<path class="wm-c' + (c.id === 'BGD' ? ' bd' : '') + '" data-id="' + esc(c.id) + '" fill="' + (c.id === 'BGD' ? '#16A34A' : hue(c.c, i)) + '" d="' + c.d + '"/>';
    }).join('') + '</g>');
    h.push('<g class="k-ds">' + M.deserts.map(function (d) { return '<path class="wm-ds" data-id="' + d.id + '" d="' + d.d + '"/>'; }).join('') + '</g>');
    h.push('<g class="k-mt">' + M.ranges.map(function (d) { return '<path class="wm-mt' + (d.pl ? ' pl' : '') + '" data-id="' + d.id + '" d="' + d.d + '"/>'; }).join('') + '</g>');
    h.push('<g class="wm-lakes">' + M.lakes.map(function (l) { return '<path class="wm-lake"' + (l.id ? ' data-id="' + l.id + '"' : '') + ' d="' + l.d + '"/>'; }).join('') + '</g>');
    h.push('<g class="k-rv">' + M.rivers.map(function (r) { return '<g data-id="' + r.id + '"><path class="wm-rv" d="' + r.d + '"/><path class="wm-hit" d="' + r.d + '"/></g>'; }).join('') + '</g>');
    /* লেবেল ও চিহ্ন — প্রতিটি .s গ্রুপ জুম অনুযায়ী উল্টো স্কেল হয়, তাই লেখা সবসময় একই মাপে */
    function pt(o, kind, cls, sym, anchor) {
      var lab = '<text class="lab ' + cls + '"' + (sym ? ' x="7" y="4"' : ' text-anchor="middle" y="4"') + '>' + esc(o.n) + '</text>';
      if (anchor === 'm' && sym) lab = '<text class="lab ' + cls + '" text-anchor="middle" y="15">' + esc(o.n) + '</text>';
      return '<g class="pt k-' + kind + ' z' + (o.z || 1) + '" data-id="' + esc(o.id) + '" transform="translate(' + o.x + ',' + o.y + ')"><g class="s">'
        + (sym ? '<text class="sym ' + cls + '" text-anchor="middle" y="4">' + sym + '</text>' : '') + lab + '</g></g>';
    }
    h.push('<g class="wm-labs">');
    M.oceans.forEach(function (o) { h.push(pt(o, 'oc', 'l-oc')); });
    M.seas.forEach(function (o) { h.push(pt(o, 'sea', 'l-sea')); });
    M.countries.forEach(function (c) { if (c.x != null) h.push(pt({ id: c.id, n: c.n, x: c.x, y: c.y, z: c.z }, 'cn', 'l-cn' + (c.id === 'BGD' ? ' l-bd' : ''))); });
    M.deserts.forEach(function (o) { if (o.x != null) h.push(pt(o, 'ds', 'l-ds')); });
    M.ranges.forEach(function (o) { if (o.x != null) h.push(pt(o, 'mt', 'l-mt')); });
    M.lakes.forEach(function (o) { if (o.id) h.push(pt(o, 'sea', 'l-lk')); });
    M.rivers.forEach(function (o) { h.push(pt(o, 'rv', 'l-rv')); });
    M.special.forEach(function (o) { h.push(pt(o, 'oc', 'l-x', '▼')); });
    M.straits.forEach(function (o) { h.push(pt(o, 'st', 'l-st' + (o.k === 'c' ? ' l-canal' : ''), o.k === 'c' ? '≋' : '◆')); });
    M.peaks.forEach(function (o) { h.push(pt(o, 'mt', 'l-pk', '▲')); });
    M.caps.forEach(function (o) { h.push(pt(o, 'cap', 'l-cap' + (o.iso === 'BGD' ? ' l-dhaka' : ''), '★')); });
    h.push('</g>');
    return '<svg id="wmSvg" class="wm-svg" xmlns="' + NS + '" role="img" aria-label="বিশ্ব মানচিত্র: দেশ, রাজধানী, মহাসাগর, সাগর, প্রণালী, নদী, পর্বত ও মরুভূমি" viewBox="0 0 ' + W + ' ' + H + '">' + h.join('') + '</svg>';
  }

  /* ---------- ভিডিও ও PDF ---------- */
  var MV = '?v=20261215';
  var CHAPTERS = [[0, 'শুরু'], [19, 'অক্ষরেখা'], [42, 'মহাদেশ'], [69, 'মহাসাগর'], [102, 'বাংলাদেশ'], [131, 'সাগর'], [165, 'প্রণালী ও খাল'], [220, 'নদী'], [245, 'পর্বত'], [278, 'মরুভূমি'], [304, 'সারাংশ']];
  function mmss(s) { return bn(Math.floor(s / 60)) + ':' + bn(('0' + (s % 60)).slice(-2)); }
  function mediaMarkup() {
    return '<section class="wm-media" id="wmMedia" aria-labelledby="wmMediaH"><div class="wm-mh"><h2 id="wmMediaH">ভিডিও ও PDF</h2><p>মানচিত্রটা আগে ভিডিওতে বুঝে নিন, তারপর PDF থেকে মনে রাখুন।</p></div><div class="wm-mg">'
      + '<div class="wm-vid"><div class="wm-vbox"><video id="wmVideo" controls preload="metadata" playsinline poster="media/map-poster.jpg' + MV + '"><source src="media/map-video.mp4' + MV + '" type="video/mp4">আপনার ব্রাউজারে ভিডিও চলে না।</video></div>'
      + '<div class="wm-vmeta"><b>বিশ্ব মানচিত্র — ভিডিও পাঠ</b><span>৫ মিনিট ৩০ সেকেন্ড · বাংলা ভয়েস · ১১ অধ্যায়</span></div>'
      + '<div class="wm-chaps" role="group" aria-label="ভিডিওর অধ্যায়">' + CHAPTERS.map(function (c) { return '<button type="button" data-t="' + c[0] + '"><i>' + mmss(c[0]) + '</i>' + c[1] + '</button>'; }).join('') + '</div></div>'
      + '<a class="wm-pdf" href="media/BCS_World_Geography_Bangla.pdf' + MV + '" target="_blank" rel="noopener"><span class="wm-pcov"><img src="media/pdf-cover.jpg' + MV + '" alt="" loading="lazy"></span>'
      + '<span class="wm-pt"><small>PDF · ৩৪ পৃষ্ঠা · ২.৪ MB</small><b>বিশ্ব ভূগোল — BCS স্টাডি গাইড</b><span>প্রণালী, খাল, সাগর-উপসাগর, মহাসাগর, নদী, পর্বত, মরুভূমি — মানচিত্র আর MCQ সহ, স্পষ্ট বাংলা ফন্টে।</span><em>PDF খুলুন →</em></span></a>'
      + '</div></section>';
  }
  function bindMedia() {
    var v = document.getElementById('wmVideo'), go = document.getElementById('wmGoMedia'), sec = document.getElementById('wmMedia');
    if (go && sec) go.onclick = function () { sec.scrollIntoView({ behavior: 'smooth', block: 'start' }); };
    [].forEach.call(document.querySelectorAll('.wm-chaps button'), function (b) {
      b.addEventListener('click', function () { if (!v) return; v.currentTime = +b.getAttribute('data-t'); var p = v.play(); if (p && p.catch) p.catch(function () {}); });
    });
    if (v) v.addEventListener('timeupdate', function () {
      var t = v.currentTime, bs = document.querySelectorAll('.wm-chaps button'), cur = 0;
      CHAPTERS.forEach(function (c, i) { if (t >= c[0]) cur = i; });
      [].forEach.call(bs, function (b, i) { b.classList.toggle('on', i === cur && t > 0); });
    });
  }

  /* ---------- তালিকা ---------- */
  function li(o, i, sub) {
    return '<li><button type="button" class="wm-li" data-fid="' + esc(o.id) + '"><span class="wm-n">' + bn(i + 1) + '</span><span class="wm-lt"><b>' + esc(o.n) + '</b>'
      + (sub ? '<small>' + esc(sub) + '</small>' : '') + '</span></button></li>';
  }
  function card(cls, title, icon, items) {
    return '<section class="wm-card2 ' + cls + '"><h3><span aria-hidden="true">' + icon + '</span>' + title + '</h3><ol>' + items.join('') + '</ol></section>';
  }
  function listsMarkup() {
    var oc = M.oceans.filter(function (o) { return o.id !== 'o_pacific2'; });
    var capRows = M.caps.map(function (c) {
      return '<tr><td><button type="button" class="wm-tl" data-fid="' + esc(c.iso || c.id) + '">' + esc(c.co) + '</button></td><td><button type="button" class="wm-tl" data-fid="' + esc(c.id) + '">★ ' + esc(c.n) + '</button></td><td>' + esc(c.m) + '</td></tr>';
    }).join('');
    var h = '<div class="wm-grid">'
      + card('k1', 'মহাদেশ', '🌏', M.conts.map(function (o, i) { return li(o, i, o.f[0]); }))
      + card('k2', 'মহাসাগর', '🌊', oc.map(function (o, i) { return li(o, i, o.f[0]); }))
      + card('k3', 'সাগর ও উপসাগর', '⚓', M.seas.map(function (o, i) { return li(o, i, o.f[0]); }))
      + card('k4', 'প্রণালী ও খাল', '⛴', M.straits.map(function (o, i) { return li(o, i, o.f[0]); }))
      + card('k5', 'প্রধান নদী', '〰', M.rivers.map(function (o, i) { return li(o, i, o.f[0]); }))
      + card('k6', 'পর্বতমালা ও মালভূমি', '⛰', M.ranges.map(function (o, i) { return li(o, i, o.f[0]); }))
      + card('k7', 'সর্বোচ্চ শৃঙ্গ', '▲', M.peaks.map(function (o, i) { return li(o, i, o.f[0]); }))
      + card('k8', 'মরুভূমি', '🏜', M.deserts.map(function (o, i) { return li(o, i, o.f[0]); }))
      + card('k9', 'হ্রদ ও বিশেষ স্থান', '💧', M.lakes.filter(function (l) { return l.id; }).concat(M.special).map(function (o, i) { return li(o, i, o.f[0]); }))
      + '</div>'
      + '<section class="wm-card2 wm-caps"><h3><span aria-hidden="true">★</span>দেশ, রাজধানী ও মুদ্রা</h3><div class="wm-tw"><table><thead><tr><th>দেশ</th><th>রাজধানী</th><th>মুদ্রা</th></tr></thead><tbody>' + capRows + '</tbody></table></div></section>'
      + '<section class="wm-card2 wm-key"><h3><span aria-hidden="true">✔</span>BCS-এর মূল তথ্য</h3><ul>' + M.key.map(function (k) { return '<li><span>' + esc(k[0]) + '</span><b>' + esc(k[1]) + '</b></li>'; }).join('') + '</ul></section>';
    return h;
  }

  /* ---------- পাতা ---------- */
  function render(main) {
    main.innerHTML = '<div class="wm">' + (window.MAPTABS ? window.MAPTABS('world') : '') + '<header class="wm-head"><div><p class="wm-eye">BCS ভূগোল · এক নজরে</p><h1>বিশ্ব মানচিত্র</h1>'
      + '<p class="wm-sub">দেশ, রাজধানী, মহাসাগর, সাগর-উপসাগর, প্রণালী, নদী, পর্বত আর মরুভূমি — যেকোনো নাম বা জায়গায় চাপ দিলে BCS-এর তথ্য দেখাবে। দুই আঙুলে বা স্ক্রলে জুম করুন, টেনে সরান।</p>'
      + '<button type="button" class="wm-vbtn" id="wmGoMedia"><span aria-hidden="true">▶</span>ভিডিও ও PDF</button></div></header>'
      + '<div class="wm-layers" id="wmLayers" role="group" aria-label="মানচিত্রে কী দেখাবে">' + LAYERS.map(function (l) {
        return '<button type="button" class="wm-chip c-' + l[0] + '" data-layer="' + l[0] + '" aria-pressed="' + (st && st.off[l[0]] ? 'false' : 'true') + '">' + l[1] + '</button>';
      }).join('') + '</div>'
      + '<div class="wm-stage" id="wmStage"><div class="wm-loading">মানচিত্র লোড হচ্ছে…</div></div>'
      + '<div id="wmLists" class="wm-lists"></div></div>';
    load(function () { index(); mount(); });
  }

  function mount() {
    var stage = document.getElementById('wmStage'); if (!stage) return;
    stage.innerHTML = svgMarkup()
      + '<div class="wm-ctrl"><button type="button" data-z="in" aria-label="জুম বাড়ান">+</button><button type="button" data-z="out" aria-label="জুম কমান">−</button><button type="button" data-z="fit" aria-label="পুরো বিশ্ব দেখুন">⤢</button></div>'
      + '<aside class="wm-info" id="wmInfo" hidden></aside>';
    document.getElementById('wmLists').innerHTML = '<div class="wm-legend" aria-label="মহাদেশের রঙ"><span class="wm-lgt">মহাদেশের রঙ:</span>' + M.conts.map(function (c) { return '<button type="button" data-fid="' + c.id + '"><i style="background:' + hue(c.k, 3) + '"></i>' + esc(c.n) + '</button>'; }).join('')
      + '<span><i style="background:#16A34A;box-shadow:0 0 0 1.5px #DC2626"></i>বাংলাদেশ</span><span><i class="sw-ds"></i>মরুভূমি</span><span><i class="sw-mt"></i>পর্বত</span><span><i class="sw-rv"></i>নদী</span></div>' + mediaMarkup() + listsMarkup();
    bindMedia();
    var svg = document.getElementById('wmSvg');
    st = st || { off: {}, vb: null };
    st.svg = svg; st.stage = stage; st.scaled = svg.querySelectorAll('.s');
    Object.keys(st.off).forEach(function (k) { if (st.off[k]) svg.classList.add('off-' + k); });
    fitInitial(); bind();
  }

  /* ---------- ভিউবক্স, জুম, প্যান ---------- */
  function dims() { var r = st.svg.getBoundingClientRect(); return { w: r.width || 1, h: r.height || 1, l: r.left, t: r.top }; }
  function fitInitial() {
    var d = dims(), vh = d.h / d.w;
    if (st.vb) { st.vb.h = st.vb.w * vh; clampApply(); return; }
    var w = Math.min(M.w, M.h / vh);
    var cx = w < M.w ? 640 : M.w / 2;   /* মোবাইলে শুরুতে এশিয়া-আফ্রিকা-ইউরোপ মাঝখানে */
    st.vb = { x: cx - w / 2, y: 0, w: w, h: w * vh };
    clampApply();
  }
  function fitAll() { var d = dims(); st.vb = { x: 0, y: 0, w: M.w, h: M.w * d.h / d.w }; animateTo(st.vb, true); }
  function clamp(v) {
    var minW = 40;
    if (v.w < minW) { var c = v.x + v.w / 2, m = v.y + v.h / 2, r = v.h / v.w; v.w = minW; v.h = minW * r; v.x = c - v.w / 2; v.y = m - v.h / 2; }
    if (v.w > M.w) { var r2 = v.h / v.w; v.w = M.w; v.h = M.w * r2; }
    v.x = Math.max(0, Math.min(M.w - v.w, v.x));
    if (v.h >= M.h) v.y = (M.h - v.h) / 2; else v.y = Math.max(0, Math.min(M.h - v.h, v.y));
    return v;
  }
  var raf = 0;
  function clampApply() { clamp(st.vb); if (!raf) raf = requestAnimationFrame(apply); }
  function apply() {
    raf = 0; var v = st.vb, d = dims(), u = v.w / d.w;
    st.svg.setAttribute('viewBox', v.x.toFixed(2) + ' ' + v.y.toFixed(2) + ' ' + v.w.toFixed(2) + ' ' + v.h.toFixed(2));
    var tr = 'scale(' + u.toFixed(4) + ')';
    for (var i = 0; i < st.scaled.length; i++) st.scaled[i].setAttribute('transform', tr);
    var ppu = 1 / u, lv = ppu < 1.3 ? 1 : ppu < 2.6 ? 2 : 3;
    if (st.lv !== lv) { st.lv = lv; st.svg.setAttribute('data-l', lv); }
    clearTimeout(st.dc); st.dc = setTimeout(declutter, 140);
  }

  /* একটার ওপর আরেকটা নাম পড়লে কম গুরুত্বেরটা লুকাই (চিহ্ন থাকে) */
  var RANK = { oc: 0, x: 6, cap: 2, st: 3, sea: 4, cn: 5, mt: 6, ds: 6, lk: 7, rv: 8 };
  function declutter() {
    if (!st || !document.body.contains(st.svg)) return;
    var items = [];
    [].forEach.call(st.svg.querySelectorAll('.pt'), function (g) {
      g.classList.remove('cx');
      var lab = g.querySelector('.lab'); if (!lab) return;
      var r = lab.getBoundingClientRect(); if (!r.width) return;
      var id = g.getAttribute('data-id'), o = IDX[id] || {}, k = o.kind || 'cn';
      var pr = id === 'BGD' ? -1 : g.classList.contains('hl') ? -2 : (RANK[k] == null ? 9 : RANK[k]) + (o.z || 1) * 0.1;
      items.push({ g: g, r: r, pr: pr });
    });
    items.sort(function (a, b) { return a.pr - b.pr; });
    var kept = [], pad = 2;
    items.forEach(function (it) {
      var r = it.r, hit = false;
      for (var i = 0; i < kept.length; i++) { var q = kept[i]; if (r.left < q.right + pad && r.right + pad > q.left && r.top < q.bottom && r.bottom > q.top) { hit = true; break; } }
      if (hit && it.pr > -1) it.g.classList.add('cx'); else kept.push(r);
    });
  }
  function zoomAt(f, sx, sy) {
    var d = dims(), v = st.vb, px = v.x + (sx - d.l) / d.w * v.w, py = v.y + (sy - d.t) / d.h * v.h;
    var nw = v.w / f, nh = v.h / f;
    st.vb = { x: px - (px - v.x) / f, y: py - (py - v.y) / f, w: nw, h: nh }; clampApply();
  }
  var anim = 0;
  function animateTo(target, raw) {
    cancelAnimationFrame(anim);
    var from = { x: st.vb.x, y: st.vb.y, w: st.vb.w, h: st.vb.h }, to = raw ? target : clamp(target), t0 = performance.now(), dur = 420;
    if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) dur = 1;
    (function step(now) {
      var p = Math.min(1, (now - t0) / dur), e = 1 - Math.pow(1 - p, 3);
      st.vb = { x: from.x + (to.x - from.x) * e, y: from.y + (to.y - from.y) * e, w: from.w + (to.w - from.w) * e, h: from.h + (to.h - from.h) * e };
      if (p < 1) { apply(); anim = requestAnimationFrame(step); } else clampApply();
    })(t0);
  }

  function bind() {
    var svg = st.svg, ptrs = {}, start = null, moved = false, pinch = null;
    svg.addEventListener('pointerdown', function (e) {
      svg.setPointerCapture(e.pointerId); ptrs[e.pointerId] = { x: e.clientX, y: e.clientY };
      var ids = Object.keys(ptrs);
      if (ids.length === 1) { start = { x: e.clientX, y: e.clientY, vb: { x: st.vb.x, y: st.vb.y, w: st.vb.w, h: st.vb.h } }; moved = false; pinch = null; }
      if (ids.length === 2) { var a = ptrs[ids[0]], b = ptrs[ids[1]]; pinch = { d: Math.hypot(a.x - b.x, a.y - b.y), w: st.vb.w }; moved = true; }
    });
    svg.addEventListener('pointermove', function (e) {
      if (!ptrs[e.pointerId]) return;
      ptrs[e.pointerId] = { x: e.clientX, y: e.clientY };
      var ids = Object.keys(ptrs);
      if (ids.length >= 2 && pinch) {
        var a = ptrs[ids[0]], b = ptrs[ids[1]], dd = Math.hypot(a.x - b.x, a.y - b.y) || 1;
        var targetW = pinch.w * pinch.d / dd;               /* আঙুল যত ছড়াবে, দৃশ্য তত ছোট (জুম বেশি) */
        zoomAt(st.vb.w / targetW, (a.x + b.x) / 2, (a.y + b.y) / 2); return;
      }
      if (!start) return;
      var dx = e.clientX - start.x, dy = e.clientY - start.y;
      if (!moved && Math.abs(dx) + Math.abs(dy) > 6) { moved = true; svg.classList.add('drag'); }
      if (moved) { var d = dims(), u = start.vb.w / d.w; st.vb = { x: start.vb.x - dx * u, y: start.vb.y - dy * u, w: start.vb.w, h: start.vb.h }; clampApply(); }
    });
    function up(e) {
      var wasTap = start && !moved && Object.keys(ptrs).length === 1;
      delete ptrs[e.pointerId];
      if (Object.keys(ptrs).length < 2) pinch = null;
      if (!Object.keys(ptrs).length) { svg.classList.remove('drag'); if (wasTap) tap(e); start = null; }
    }
    svg.addEventListener('pointerup', up); svg.addEventListener('pointercancel', function (e) { delete ptrs[e.pointerId]; start = null; pinch = null; svg.classList.remove('drag'); });
    svg.addEventListener('wheel', function (e) { e.preventDefault(); zoomAt(Math.exp(-e.deltaY * (e.deltaMode ? 0.05 : 0.0018)), e.clientX, e.clientY); }, { passive: false });
    svg.addEventListener('dblclick', function (e) { zoomAt(2, e.clientX, e.clientY); });
    st.stage.addEventListener('click', function (e) {
      var z = e.target.closest('[data-z]');
      if (z) { var d = dims(), k = z.getAttribute('data-z'); if (k === 'fit') fitAll(); else zoomAtAnim(k === 'in' ? 1.8 : 1 / 1.8, d.l + d.w / 2, d.t + d.h / 2); return; }
      var c = e.target.closest('.wm-info [data-close]'); if (c) { info(null); return; }
    });
    document.getElementById('wmLayers').addEventListener('click', function (e) {
      var b = e.target.closest('[data-layer]'); if (!b) return;
      var k = b.getAttribute('data-layer'), on = b.getAttribute('aria-pressed') !== 'true';
      b.setAttribute('aria-pressed', on); st.off[k] = !on; st.svg.classList.toggle('off-' + k, !on); declutter();
    });
    document.getElementById('wmLists').addEventListener('click', function (e) {
      var b = e.target.closest('[data-fid]'); if (!b) return;
      focus(b.getAttribute('data-fid'), true);
    });
    window.addEventListener('resize', onResize);
  }
  function onResize() { if (!st || !document.body.contains(st.svg)) { window.removeEventListener('resize', onResize); return; } fitInitial(); }
  function zoomAtAnim(f, sx, sy) {
    var d = dims(), v = st.vb, px = v.x + (sx - d.l) / d.w * v.w, py = v.y + (sy - d.t) / d.h * v.h;
    animateTo({ x: px - (px - v.x) / f, y: py - (py - v.y) / f, w: v.w / f, h: v.h / f });
  }

  function tap(e) {
    var el = document.elementFromPoint(e.clientX, e.clientY), g = el && el.closest('[data-id]');
    if (!g || !st.svg.contains(g)) { info(null); return; }
    var id = g.getAttribute('data-id'), o = IDX[id];
    if (!o) { info(null); return; }
    highlight(id); info(o); declutter();
  }

  function highlight(id) {
    [].forEach.call(st.svg.querySelectorAll('.hl'), function (n) { n.classList.remove('hl'); });
    [].forEach.call(st.svg.querySelectorAll('[data-id="' + (window.CSS && CSS.escape ? CSS.escape(id) : id) + '"]'), function (n) { n.classList.add('hl'); });
  }

  function info(o) {
    var box = document.getElementById('wmInfo'); if (!box) return;
    if (!o) { box.hidden = true; [].forEach.call(st.svg.querySelectorAll('.hl'), function (n) { n.classList.remove('hl'); }); return; }
    var facts = (o.f || []).slice(), sub = o.en || '', kind = KIND[o.kind] || '';
    if (o.kind === 'cn') {
      var cap = M.capByIso[o.id], cn = { as: 'এশিয়া', af: 'আফ্রিকা', eu: 'ইউরোপ', na: 'উত্তর আমেরিকা', sa: 'দক্ষিণ আমেরিকা', oc: 'ওশেনিয়া' }[o.c];
      facts = ['মহাদেশ: ' + cn];
      if (cap) { facts.push('রাজধানী: ' + cap.n); facts.push('মুদ্রা: ' + cap.m); if (cap.f) facts.push(cap.f); }
    } else if (o.kind === 'cap') {
      sub = o.co + '-এর রাজধানী'; facts = ['মুদ্রা: ' + o.m].concat(o.f ? [o.f] : []);
    } else if (o.id && o.id.indexOf('p_') === 0) kind = 'শৃঙ্গ';
    else if (o.pl) kind = 'মালভূমি';
    box.innerHTML = '<div class="wm-ih"><span class="wm-kind k-' + esc(o.kind) + '">' + esc(kind) + '</span><button type="button" data-close aria-label="বন্ধ করুন">✕</button></div>'
      + '<h3>' + esc(o.n) + '</h3>' + (sub ? '<p class="wm-en">' + esc(sub) + '</p>' : '')
      + (facts.length ? '<ul>' + facts.map(function (f) { return '<li>' + esc(f) + '</li>'; }).join('') + '</ul>' : '');
    box.hidden = false;
  }

  function focus(id, scroll) {
    var o = IDX[id]; if (!o || !st) return;
    var layer = { cn: 'cn', cap: 'cap', oc: 'oc', sea: 'sea', lk: 'sea', st: 'st', rv: 'rv', mt: 'mt', ds: 'ds', x: 'oc', gr: 'gr' }[o.kind];
    if (layer && st.off[layer]) { st.off[layer] = false; st.svg.classList.remove('off-' + layer); var b = document.querySelector('[data-layer="' + layer + '"]'); if (b) b.setAttribute('aria-pressed', 'true'); }
    if (scroll) { var top = st.stage.getBoundingClientRect().top + window.scrollY - 70; window.scrollTo({ top: Math.max(0, top), behavior: 'smooth' }); }
    var d = dims(), r = d.h / d.w, w;
    if (o.kind === 'ct') { w = 380; }
    else if (o.kind === 'gr') { w = M.w; }
    else if (o.b) { var bw = o.b[2] - o.b[0], bh = o.b[3] - o.b[1]; w = Math.max(bw * 1.6, bh * 1.6 / r, 70); }
    else w = o.kind === 'oc' ? 420 : 150;
    w = Math.min(w, M.w);
    var cx = o.b ? (o.b[0] + o.b[2]) / 2 : o.x, cy = o.b ? (o.b[1] + o.b[3]) / 2 : o.y;
    if (o.kind === 'gr') { cx = M.w / 2; cy = st.vb.y + st.vb.h / 2; }
    if (o.kind === 'cn' && o.x != null && o.b && (o.b[2] - o.b[0]) > 300) { cx = o.x; cy = o.y; w = Math.min(w, 420); }
    animateTo({ x: cx - w / 2, y: cy - w * r / 2, w: w, h: w * r });
    highlight(o.id); info(o);
    setTimeout(declutter, 480);
  }

  window.WMAP = { render: render };
})();
