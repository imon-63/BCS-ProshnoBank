/* পড়ার মানচিত্র — নদ-নদী (#map-rivers) ও প্রাচীন সভ্যতা (#map-civ)।
   ডেটা: data/rivermap.js, data/civmap.js, বিস্তারিত data/mapinfo.js; সভ্যতার নিচের বিশ্ব মানচিত্র data/worldmap.js থেকে। */
(function () {
  'use strict';
  var U = window.U, esc = U.esc, bn = U.bn, V = '20261229d';
  var TABS = [['world', '#map', 'বিশ্ব'], ['rivers', '#map-rivers', 'নদ-নদী'], ['civ', '#map-civ', 'সভ্যতা']];
  window.MAPTABS = function (cur) {
    return '<nav class="sm-tabs" aria-label="মানচিত্র বাছুন">' + TABS.map(function (t) { return '<a href="' + t[1] + '"' + (t[0] === cur ? ' aria-current="page"' : '') + '>' + t[2] + '</a>'; }).join('') + '</nav>';
  };

  var files = {};
  function load(name, glob) {
    if (window[glob]) return Promise.resolve();
    return files[name] = files[name] || new Promise(function (ok, bad) {
      var s = document.createElement('script'); s.src = 'data/' + name + '.js?v=' + V;
      s.onload = ok; s.onerror = function () { delete files[name]; s.remove(); bad(); }; document.head.appendChild(s);
    });
  }

  /* Natural Earth অভিক্ষেপ — data/worldmap.js যেভাবে আঁকা */
  function project(lon, lat) {
    var f = lat * Math.PI / 180, a = f * f, b = a * a, S = 182.79;
    var x = lon * Math.PI / 180 * (0.8707 - 0.131979 * a + b * (-0.013791 + b * (0.003971 * a - 0.001529 * b)));
    var y = f * (1.007226 + a * (0.015085 + b * (-0.044475 + 0.028874 * a - 0.005916 * b)));
    return [500 + x * S, 252.7 - y * S];
  }
  function r2(n) { return Math.round(n * 100) / 100; }
  function blob(pts) {   /* কোণগুলো মসৃণ করে আনুমানিক এলাকা */
    var n = pts.length, d = '';
    for (var i = 0; i < n; i++) {
      var p = pts[i], q = pts[(i + 1) % n], m = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2], o = pts[(i + n - 1) % n];
      if (!i) d = 'M' + r2((o[0] + p[0]) / 2) + ',' + r2((o[1] + p[1]) / 2);
      d += 'Q' + r2(p[0]) + ',' + r2(p[1]) + ' ' + r2(m[0]) + ',' + r2(m[1]);
    }
    return d + 'Z';
  }
  function box(pts) { var b = [1e9, 1e9, -1e9, -1e9]; pts.forEach(function (p) { b = [Math.min(b[0], p[0]), Math.min(b[1], p[1]), Math.max(b[2], p[0]), Math.max(b[3], p[1])]; }); return b; }

  /* ---------- কনফিগ ---------- */
  var RK = { m: 'মহানদী', u: 'উত্তরাঞ্চল', c: 'মধ্য ও দক্ষিণ', e: 'সিলেট ও কুমিল্লা', h: 'চট্টগ্রাম ও পাহাড়ি' };
  var PK = { s: ['উৎস', '▲'], j: ['মিলনস্থল', '●'], b: ['বাঁধ ও সেতু', '■'], c: ['নদীতীরের শহর', '○'] };
  var CG = { me: 'মধ্যপ্রাচ্য', af: 'আফ্রিকা', eu: 'ইউরোপ', as: 'এশিয়া', am: 'আমেরিকা' };
  function th(a) { return '<thead><tr>' + a.map(function (x) { return '<th scope="col">' + x + '</th>'; }).join('') + '</tr></thead>'; }
  function go(id, n) { return '<button type="button" class="wm-tl" data-fid="' + esc(id) + '">' + esc(n) + '</button>'; }

  function riverCfg() {
    var D = window.BCS_RIVERS, X = window.BCS_INFO, items = {};
    D.rivers.forEach(function (r) { items[r.id] = { id: r.id, n: r.n, en: r.en, kind: RK[r.k], b: r.b, rows: [['উৎপত্তি', r.src], ['পতন বা মিলন', r.end]].concat((X.rivers[r.id] || {}).r || []), f: r.f.concat((X.rivers[r.id] || {}).f || []), col: 'rk-' + r.k }; });
    D.pts.forEach(function (p) { items[p.id] = { id: p.id, n: p.n, kind: PK[p.k][0], x: p.x, y: p.y, rows: [], f: p.f.concat(X.pts[p.id] || []), fw: 60, col: 'pk-' + p.k }; });
    var svg = '<rect class="sr-land" x="-600" y="-600" width="2200" height="1900"/><path class="sr-bd" d="' + D.bd + '"/><path class="sr-sea" d="' + D.sea + '"/>'
      + '<path class="sr-sea" d="M-600,' + (D.h - .5) + 'H1600V1300H-600Z"/><path class="sr-isl" d="' + D.isl + '"/><path class="sr-brd" d="' + D.brd + '"/>'
      + '<g class="g-rv">' + D.rivers.slice().sort(function (a, b) { return b.z - a.z; }).map(function (r) { return '<g class="sr-r rk-' + r.k + ' w' + r.z + '" data-id="' + r.id + '"><path class="sr-l" d="' + r.d + '"/><path class="wm-hit" d="' + r.d + '"/></g>'; }).join('') + '</g>';
    var labs = D.labs.map(function (l) { return { n: l.n, x: l.x, y: l.y, z: 1, cls: 'sl-' + l.k, w: l.k === 'bd' ? 0 : 5 }; })
      .concat(D.rivers.map(function (r) { return { id: r.id, n: r.n, x: r.x, y: r.y, z: r.z, cls: 'sl-rv', g: 'n', w: r.z }; }))
      .concat(D.pts.map(function (p) { return { id: p.id, n: p.n, x: p.x, y: p.y, z: p.z, cls: 'sl-' + p.k, sym: PK[p.k][1], g: p.k, w: { j: 1, s: 1, b: 2, c: 3 }[p.k] + p.z - 1 }; }));
    return {
      key: 'rivers', w: D.w, h: D.h, minW: 26, pad: 0, lv: [2.6, 5.5], items: items, svg: svg, labs: labs, aria: 'বাংলাদেশের নদ-নদীর উৎপত্তি, গতিপথ ও মিলনস্থলের মানচিত্র',
      views: [['বাংলাদেশ', D.view.bd], ['উৎসসহ পুরো পথ', D.view.all]],
      layers: [['n', 'নদীর নাম'], ['s', PK.s[0]], ['j', PK.j[0]], ['b', PK.b[0]], ['c', PK.c[0]]],
      eye: 'বাংলাদেশের ভূগোল', title: 'নদ-নদীর উৎপত্তি ও মিলন', sub: 'কোন নদী কোথা থেকে এসে কোথায় মিশেছে, মানচিত্রে দেখুন। নদী, চিহ্ন বা তালিকার নামে চাপ দিলে তথ্য আসবে।', quiz: ['#s-rivmap-01', 'এই মানচিত্রের প্রশ্ন'],
      below: function () {
        var js = D.pts.filter(function (p) { return p.k === 'j'; });
        return '<p class="sm-key">' + Object.keys(RK).map(function (k) { return '<span class="rk-' + k + '"><i></i>' + RK[k] + '</span>'; }).join('') + Object.keys(PK).map(function (k) { return '<span class="pk-' + k + '"><b>' + PK[k][1] + '</b>' + PK[k][0] + '</span>'; }).join('') + '</p>'
          + '<section class="sm-sec"><h2>মিলন ও বিভাজনের স্থান</h2><div class="wm-tw"><table class="sm-t">' + th(['স্থান', 'কী ঘটে', 'কোথায়']) + '<tbody>' + js.map(function (p) { return '<tr><td>' + go(p.id, p.n) + '</td><td>' + esc(p.f[0]) + '</td><td>' + esc((p.f[1] || 'উত্তরাখণ্ড, ভারত').replace('জেলা: ', '')) + '</td></tr>'; }).join('') + '</tbody></table></div></section>'
          + Object.keys(RK).map(function (k) { return '<section class="sm-sec rk-' + k + '"><h2>' + RK[k] + '</h2><div class="wm-tw"><table class="sm-t">' + th(['নদী', 'উৎপত্তি', 'কোথায় পড়েছে']) + '<tbody>' + D.rivers.filter(function (r) { return r.k === k; }).map(function (r) { return '<tr><td>' + go(r.id, r.n) + '</td><td>' + esc(r.src) + '</td><td>' + esc(r.end) + '</td></tr>'; }).join('') + '</tbody></table></div></section>'; }).join('')
          + '<p class="sm-src">নদীপথ, উপকূল ও সীমানা: © <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap contributors</a> (ODbL), সরল করে আঁকা। কয়েকটি নদীর মোহনার অংশ ও চিহ্নের অবস্থান আনুমানিক।</p>';
      }
    };
  }

  function yr(n) { return n < 0 ? bn(-n) + ' খ্রিপূ' : bn(n) + ' খ্রি'; }
  function civCfg() {
    var W = window.BCS_MAP, C = window.BCS_CIV, X = window.BCS_INFO.civ, items = {}, labs = [], areas = '';
    C.forEach(function (c) {
      var ps = c.a.map(function (p) { return project(p[0], p[1]); }), at = project(c.at[0], c.at[1]);
      items[c.id] = { id: c.id, n: c.n + (c.id === 'bengal' ? '' : ' সভ্যতা'), en: c.en, kind: CG[c.g], b: box(ps), rows: [['সময়', c.time], ['বর্তমান এলাকা', c.now], [c.g === 'am' || /সাগর|মালভূমি|পথ|তীর/.test(c.rv) ? 'অবস্থান' : 'নদী', c.rv]].concat(c.c.length ? [['নগর', c.c.map(function (x) { return x[0]; }).join(', ')]] : []).concat((X[c.id] || {}).r || []), f: c.f.concat((X[c.id] || {}).f || []), col: 'cg-' + c.g };
      areas += '<path class="sc-a cg-' + c.g + ' g-' + c.g + '" data-id="' + c.id + '" d="' + blob(ps) + '"/>';
      labs.push({ id: c.id, n: c.n, x: r2(at[0]), y: r2(at[1]), z: 1, cls: 'sl-civ', g: c.g, w: { egypt: 0, indus: 0, china: 0, greek: 0, rome: 0, maya: 0, inca: 0, sumer: 0 }[c.id] === 0 ? 0 : 2 });
      c.c.forEach(function (x, i) {
        var p = project(x[1], x[2]), id = c.id + '_' + i;
        items[id] = { id: id, n: x[0], kind: 'নগর', x: p[0], y: p[1], fw: 40, rows: [['সভ্যতা', c.n]], f: x[3] ? [x[3]] : [], col: 'cg-' + c.g };
        labs.push({ id: id, n: x[0], x: r2(p[0]), y: r2(p[1]), z: 2, cls: 'sl-c', sym: '●', g: c.g, w: 3 });
      });
    });
    var want = { r_nile: 1, r_indus: 1, r_huang: 1, r_yangtze: 1, r_tigris: 1, r_euphrates: 1, r_ganges: 1, r_brahmaputra: 1 };
    W.rivers.forEach(function (r) { if (want[r.id]) labs.push({ n: r.n.replace(/ \(.*/, ''), x: r.x, y: r.y, z: 2, cls: 'sl-rv', w: 4 }); });
    var svg = '<path class="sc-sea" d="' + W.frame + '"/>' + W.countries.map(function (c) { return '<path class="sc-land" d="' + c.d + '"/>'; }).join('')
      + W.rivers.filter(function (r) { return want[r.id]; }).map(function (r) { return '<path class="sc-rv" d="' + r.d + '"/>'; }).join('') + areas;
    var T0 = -3500, T1 = 1700, sp = T1 - T0, tl = C.slice().sort(function (a, b) { return a.t[0] - b.t[0]; });
    function view(a, b, c, d) { return project(a, b).concat(project(c, d)); }
    return {
      key: 'civ', w: W.w, h: W.h, minW: 18, lv: [4, 9], items: items, svg: svg, labs: labs, aria: 'বিশ্বের প্রাচীন সভ্যতার মানচিত্র',
      views: [['পুরো বিশ্ব', [0, 0, W.w, W.h]], ['মধ্যপ্রাচ্য ও ভূমধ্যসাগর', view(6, 46, 62, 13)], ['দক্ষিণ ও পূর্ব এশিয়া', view(60, 42, 122, 16)], ['আমেরিকা', view(-108, 26, -62, -31)]],
      layers: Object.keys(CG).map(function (k) { return [k, CG[k]]; }),
      eye: 'বিশ্ব ইতিহাস', title: 'প্রাচীন সভ্যতার মানচিত্র', sub: 'কোন সভ্যতা কোথায়, কোন নদীর তীরে আর কোন সময়ে গড়ে উঠেছিল। রঙিন এলাকা বা নামে চাপ দিলে তথ্য আসবে; জুম করলে নগরগুলো দেখা যাবে।', quiz: ['#s-civmap-01', 'এই মানচিত্রের প্রশ্ন'],
      below: function () {
        return '<section class="sm-sec"><h2>সময়রেখা</h2><div class="sc-tl"><div class="sc-ax" aria-hidden="true">' + [-3000, -2000, -1000, 1, 1000].map(function (y) { return '<span style="left:' + r2((y - T0) / sp * 100) + '%">' + (y === 1 ? '১ খ্রি' : yr(y)) + '</span>'; }).join('') + '</div>'
          + tl.map(function (c) { return '<button type="button" class="sc-row cg-' + c.g + '" data-fid="' + c.id + '"><span>' + esc(c.n) + '</span><span class="sc-bar"><i style="left:' + r2((c.t[0] - T0) / sp * 100) + '%;width:' + r2(Math.max(1, (c.t[1] - c.t[0]) / sp * 100)) + '%"></i></span><small>' + yr(c.t[0]) + ' – ' + yr(c.t[1]) + '</small></button>'; }).join('') + '</div></section>'
          + '<section class="sm-sec"><h2>সব সভ্যতা এক ছকে</h2><div class="wm-tw"><table class="sm-t">' + th(['সভ্যতা', 'বর্তমান এলাকা', 'নদী বা অবস্থান', 'মূল পরিচিতি']) + '<tbody>' + C.map(function (c) { return '<tr><td>' + go(c.id, c.n) + '</td><td>' + esc(c.now) + '</td><td>' + esc(c.rv) + '</td><td>' + esc(c.f[0]) + '</td></tr>'; }).join('') + '</tbody></table></div></section>'
          + '<p class="sm-src">সভ্যতার এলাকা ও সময়কাল আনুমানিক; মূল কেন্দ্র বোঝাতে আঁকা, সাম্রাজ্যের সর্বোচ্চ বিস্তার নয়। দেশের সীমানা আজকের।</p>';
      }
    };
  }

  /* ---------- পাতা ---------- */
  var cur = null, saved = {};
  function render(main, key) {
    if (cur) cur.off(); cur = null;
    main.innerHTML = '<div class="wm sm sm-' + key + '">' + window.MAPTABS(key) + '<div class="wm-stage"><div class="wm-loading">মানচিত্র লোড হচ্ছে…</div></div></div>';
    var root = main.firstChild;
    Promise.all([load('mapinfo', 'BCS_INFO')].concat(key === 'rivers' ? [load('rivermap', 'BCS_RIVERS')] : [load('worldmap', 'BCS_MAP'), load('civmap', 'BCS_CIV')])).then(function () {
      if (document.body.contains(root)) cur = mount(root, key === 'rivers' ? riverCfg() : civCfg());
    }, function () { root.querySelector('.wm-loading').textContent = 'মানচিত্র লোড হয়নি। ইন্টারনেট সংযোগ দেখে পাতাটি আবার খুলুন।'; });
  }

  function mount(root, C) {
    var S = saved[C.key] = saved[C.key] || { off: {} };
    root.innerHTML = window.MAPTABS(C.key) + '<header class="sm-head"><div><p>' + C.eye + '</p><h1>' + C.title + '</h1><p class="sm-sub">' + C.sub + '</p></div><a class="sm-quiz" href="' + C.quiz[0] + '">' + C.quiz[1] + ' →</a></header>'
      + '<div class="sm-bar"><div class="sm-views" role="group" aria-label="কোন অংশ দেখবেন">' + C.views.map(function (v, i) { return '<button type="button" data-view="' + i + '">' + v[0] + '</button>'; }).join('') + '</div>'
      + '<div class="wm-layers" role="group" aria-label="মানচিত্রে কী দেখাবে">' + C.layers.map(function (l) { return '<button type="button" class="wm-chip sk-' + l[0] + '" data-layer="' + l[0] + '" aria-pressed="' + !S.off[l[0]] + '">' + l[1] + '</button>'; }).join('') + '</div></div>'
      + '<div class="wm-stage"><svg class="wm-svg sm-svg" role="img" aria-label="' + C.aria + '">' + C.svg + '<g>' + C.labs.map(function (o) {
        return '<g class="pt sz' + o.z + (o.g ? ' g-' + o.g : '') + '"' + (o.id ? ' data-id="' + o.id + '"' : '') + ' data-w="' + o.w + '" transform="translate(' + o.x + ',' + o.y + ')"><g class="s">'
          + (o.sym ? '<text class="sym ' + o.cls + '" text-anchor="middle" y="4">' + o.sym + '</text><text class="lab ' + o.cls + '" x="8" y="4">' : '<text class="lab ' + o.cls + '" text-anchor="middle" y="4">') + esc(o.n) + '</text></g></g>';
      }).join('') + '</g></svg><div class="wm-ctrl"><button type="button" data-z="1.8" aria-label="জুম বাড়ান">+</button><button type="button" data-z="0.5556" aria-label="জুম কমান">−</button></div><aside class="wm-info" aria-live="polite" hidden></aside></div>'
      + '<div class="sm-below">' + C.below() + '</div>';
    /* মোবাইলে ছকের সারি কার্ড হয়; তখন প্রতিটি ঘরের পাশে কলামের নাম লাগে */
    [].forEach.call(root.querySelectorAll('.sm-t'), function (t) {
      var hs = [].map.call(t.querySelectorAll('th'), function (h) { return h.textContent; });
      [].forEach.call(t.querySelectorAll('tbody tr'), function (r) { [].forEach.call(r.children, function (c, i) { c.setAttribute('data-l', hs[i]); }); });
    });
    var svg = root.querySelector('.sm-svg'), stage = root.querySelector('.wm-stage'), infoEl = root.querySelector('.wm-info');
    var pts = [].slice.call(svg.querySelectorAll('.pt')), sc = [].slice.call(svg.querySelectorAll('.s')), vb, raf = 0, anim = 0, dc = 0, hl = null;
    pts.sort(function (a, b) { return a.getAttribute('data-w') - b.getAttribute('data-w'); });
    Object.keys(S.off).forEach(function (k) { if (S.off[k]) svg.classList.add('off-' + k); });

    function dims() { var r = svg.getBoundingClientRect(); return { w: r.width || 1, h: r.height || 1, l: r.left, t: r.top }; }
    function fit(b, k) {   /* পুরো বাক্সটা যেন দেখা যায় */
      var d = dims(), w = Math.max((b[2] - b[0]) * k, (b[3] - b[1]) * k * d.w / d.h, C.minW);
      return clamp({ x: (b[0] + b[2]) / 2 - w / 2, y: (b[1] + b[3]) / 2 - w * d.h / d.w / 2, w: w, h: w * d.h / d.w });
    }
    function clamp(v) {
      var r = v.h / v.w, maxW = Math.max(C.w, C.h / r), w = Math.max(C.minW, Math.min(maxW, v.w)), cx = v.x + v.w / 2, cy = v.y + v.h / 2;
      v = { w: w, h: w * r, x: cx - w / 2, y: cy - w * r / 2 };
      v.x = v.w >= C.w ? (C.w - v.w) / 2 : Math.max(0, Math.min(C.w - v.w, v.x));
      v.y = v.h >= C.h ? (C.h - v.h) / 2 : Math.max(0, Math.min(C.h - v.h, v.y)); return v;
    }
    function paint() {
      raf = 0; var d = dims(), u = vb.w / d.w, ppu = 1 / u, lv = ppu < C.lv[0] ? 1 : ppu < C.lv[1] ? 2 : 3;
      svg.setAttribute('viewBox', [vb.x, vb.y, vb.w, vb.h].map(function (n) { return n.toFixed(2); }).join(' '));
      sc.forEach(function (g) { g.setAttribute('transform', 'scale(' + u.toFixed(4) + ')'); });
      svg.setAttribute('data-l', lv); S.vb = vb;
      clearTimeout(dc); dc = setTimeout(declutter, 90);
    }
    function set(v) { vb = clamp(v); if (!raf) raf = requestAnimationFrame(paint); }
    function fly(to) {
      cancelAnimationFrame(anim); var f = vb, t0 = performance.now(), dur = window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 1 : 420;
      (function step(now) {
        var p = Math.max(0, Math.min(1, (now - t0) / dur)), e = 1 - Math.pow(1 - p, 3), g = function (k) { return f[k] + (to[k] - f[k]) * e; };
        set({ x: g('x'), y: g('y'), w: g('w'), h: g('h') }); if (p < 1) anim = requestAnimationFrame(step);
      })(t0);
    }
    function zoomed(f, sx, sy) { var d = dims(), px = vb.x + (sx - d.l) / d.w * vb.w, py = vb.y + (sy - d.t) / d.h * vb.h; return clamp({ x: px - (px - vb.x) / f, y: py - (py - vb.y) / f, w: vb.w / f, h: vb.h / f }); }
    /* নামের ওপর নাম পড়লে কম গুরুত্বেরটা লুকাই; চিহ্ন থেকে যায় */
    function declutter() {
      if (!document.body.contains(svg)) return;
      pts.forEach(function (p) { p.classList.remove('nolab'); });
      var kept = [], d = dims(), rs = pts.map(function (p) { return p.lastChild.lastChild.getBoundingClientRect(); });
      var order = pts.map(function (p, i) { return i; }).sort(function (a, b) { return (pts[b].classList.contains('hl') - pts[a].classList.contains('hl')) || a - b; });
      order.forEach(function (i) {
        var r = rs[i]; if (!r.width || r.right < d.l || r.left > d.l + d.w || r.bottom < d.t || r.top > d.t + d.h) return;
        if (kept.some(function (k) { return r.left < k.right + 2 && r.right > k.left - 2 && r.top < k.bottom - 2 && r.bottom > k.top + 2; })) pts[i].classList.add('nolab'); else kept.push(r);
      });
    }
    function select(id) {
      [].forEach.call(svg.querySelectorAll('.hl'), function (n) { n.classList.remove('hl'); }); hl = id;
      var o = C.items[id]; svg.classList.toggle('has-hl', !!o); if (!o) { infoEl.hidden = true; declutter(); return; }
      [].forEach.call(svg.querySelectorAll('[data-id="' + id + '"]'), function (n) { n.classList.add('hl'); });
      infoEl.innerHTML = '<div class="wm-ih"><span class="wm-kind ' + o.col + '">' + esc(o.kind) + '</span><button type="button" data-close aria-label="বন্ধ করুন">✕</button></div><h3>' + esc(o.n) + '</h3>' + (o.en ? '<p class="wm-en" lang="en">' + esc(o.en) + '</p>' : '')
        + (o.rows.length ? '<dl>' + o.rows.map(function (r) { return '<dt>' + r[0] + '</dt><dd>' + esc(r[1]) + '</dd>'; }).join('') + '</dl>' : '') + (o.f.length ? '<ul>' + o.f.map(function (f) { return '<li>' + esc(f) + '</li>'; }).join('') + '</ul>' : '');
      infoEl.hidden = false; infoEl.scrollTop = 0; declutter();
    }
    function focus(id) {
      var o = C.items[id]; if (!o) return;
      stage.scrollIntoView({ behavior: 'smooth', block: 'center' });
      select(id);
      var b = o.b ? o.b : [o.x - o.fw / 2, o.y - o.fw / 4, o.x + o.fw / 2, o.y + o.fw / 4], k = o.b ? 1.3 : 1, d = dims(), p = infoEl.getBoundingClientRect();
      /* তথ্যের প্যানেল যে অংশ ঢাকে তা বাদ দিয়ে খোলা জায়গার মাঝখানে বসাই */
      var side = p.width < d.w * .7, fx = side ? Math.max(.4, (p.left - d.l) / d.w) : 1, fy = side ? 1 : Math.max(.4, (p.top - d.t) / d.h);
      var w = Math.max((b[2] - b[0]) * k / fx, (b[3] - b[1]) * k / fy * d.w / d.h, C.minW), h = w * d.h / d.w;
      fly(clamp({ x: (b[0] + b[2]) / 2 - w * fx / 2, y: (b[1] + b[3]) / 2 - h * fy / 2, w: w, h: h }));
    }

    var ptr = {}, start = null, moved = false, pinch = null;
    svg.addEventListener('pointerdown', function (e) {
      cancelAnimationFrame(anim); svg.setPointerCapture(e.pointerId); ptr[e.pointerId] = [e.clientX, e.clientY]; var k = Object.keys(ptr);
      if (k.length === 1) { start = { x: e.clientX, y: e.clientY, vb: vb }; moved = false; } else if (k.length === 2) { pinch = { d: Math.hypot(ptr[k[0]][0] - ptr[k[1]][0], ptr[k[0]][1] - ptr[k[1]][1]) || 1, w: vb.w }; moved = true; }
    });
    svg.addEventListener('pointermove', function (e) {
      if (!ptr[e.pointerId]) return; ptr[e.pointerId] = [e.clientX, e.clientY]; var k = Object.keys(ptr);
      if (pinch && k.length >= 2) { var a = ptr[k[0]], b = ptr[k[1]], d2 = Math.hypot(a[0] - b[0], a[1] - b[1]) || 1; set(zoomed(vb.w / (pinch.w * pinch.d / d2), (a[0] + b[0]) / 2, (a[1] + b[1]) / 2)); return; }
      if (!start) return; var dx = e.clientX - start.x, dy = e.clientY - start.y;
      if (!moved && Math.abs(dx) + Math.abs(dy) > 6) { moved = true; svg.classList.add('drag'); }
      if (moved) { var u = start.vb.w / dims().w; set({ x: start.vb.x - dx * u, y: start.vb.y - dy * u, w: start.vb.w, h: start.vb.h }); }
    });
    function end(e) {
      var tap = e.type === 'pointerup' && start && !moved; delete ptr[e.pointerId]; pinch = null; start = null; svg.classList.remove('drag');
      if (tap) { var el = document.elementFromPoint(e.clientX, e.clientY), g = el && el.closest('[data-id]'); select(g && svg.contains(g) ? g.getAttribute('data-id') : null); }
    }
    svg.addEventListener('pointerup', end); svg.addEventListener('pointercancel', end);
    svg.addEventListener('wheel', function (e) { e.preventDefault(); set(zoomed(Math.exp(-e.deltaY * (e.deltaMode ? .05 : .0018)), e.clientX, e.clientY)); }, { passive: false });
    root.addEventListener('click', function (e) {
      var b = e.target.closest('button'); if (!b) return; var d = dims(), a = function (n) { return b.getAttribute(n); };
      if (a('data-z')) fly(zoomed(+a('data-z'), d.l + d.w / 2, d.t + d.h / 2));
      else if (a('data-view')) { select(null); fly(fit(C.views[a('data-view')][1], 1)); }
      else if (b.hasAttribute('data-close')) select(null);
      else if (a('data-fid')) focus(a('data-fid'));
      else if (a('data-layer')) { var k = a('data-layer'), off = a('aria-pressed') === 'true'; b.setAttribute('aria-pressed', !off); S.off[k] = off; svg.classList.toggle('off-' + k, off); declutter(); }
    });
    function onSize() { if (!document.body.contains(svg)) { off(); return; } var d = dims(); set({ x: vb.x, y: vb.y, w: vb.w, h: vb.w * d.h / d.w }); }
    function off() { window.removeEventListener('resize', onSize); cancelAnimationFrame(anim); clearTimeout(dc); }
    window.addEventListener('resize', onSize);
    vb = S.vb || fit(C.views[0][1], 1); onSize();
    return { off: off };
  }

  /* নোটের ওপরে মানচিত্রের লিংক */
  var NOTE = { s_rivmap_01: 'rivers', s_bdga_02: 'rivers', s_gapge1_02: 'rivers', s_xb05_03: 'rivers', s_civmap_01: 'civ', s_gapin4_01: 'civ', s_xi06_01: 'civ' };
  window.SMAP = { render: render, link: function (sid) {
    var k = NOTE[sid]; if (!k) return '';
    return '<a class="sm-link sm-link-' + k + '" href="#map-' + k + '"><b>' + (k === 'rivers' ? 'নদ-নদীর মানচিত্র' : 'সভ্যতার মানচিত্র') + '</b><span>' + (k === 'rivers' ? 'উৎপত্তি, গতিপথ ও মিলনস্থল দেখুন' : 'অবস্থান, নদী, নগর ও সময়রেখা দেখুন') + ' →</span></a>';
  } };
})();
