/* পেনসিল: নোটের লেখার চারপাশে আঙুল/মাউস দিয়ে গোল দাগ — দাগ লেখার সাথে বাঁধা থাকে, সাবটপিক অনুযায়ী সেভ হয়, মোছা যায়।
   সেভ: localStorage  qb_pc_<hash> = [{s, e, q, c}]  (s/e = নোটের লেখায় অক্ষরের অবস্থান, q = লেখাটি, c = রং) */
(function () {
  var COLORS = { g: '#4B5563', r: '#DC2626', b: '#2563EB' };
  var st = { on: false, erase: false, color: 'g' };
  var bar, cv, ctx, pts = null, notes = null;

  /* সেভ: প্রোফাইল অনুযায়ী — এই ব্রাউজারে qb_pc_<প্রোফাইল> = {<সাবটপিক>: {m:[দাগ], upd}};
     Claude artifact-এ ডেটাবেসেও pencil/<প্রোফাইল> — অন্য ডিভাইসে একই নামে ঢুকলে দাগ ফিরে আসে */
  var pdb = null, pulledFor = null, pushT = null;
  function pid() { try { var p = JSON.parse(localStorage.getItem('bcsn-profile') || 'null'); return p && p.id && !p.admin ? p.id : null; } catch (e) { return null; } }
  function hk() { var h = (location.hash || '').replace(/^#/, ''); return /^s-/.test(h) ? h : null; }
  function lk() { return 'qb_pc_' + (pid() || 'anon'); }
  function all() { try { return JSON.parse(localStorage.getItem(lk()) || '{}') || {}; } catch (e) { return {}; } }
  function putAll(a) { try { localStorage.setItem(lk(), JSON.stringify(a)); } catch (e) {} }
  function load() { var h = hk(); if (!h) return []; var a = all(); return (a[h] && a[h].m) || []; }
  function save(list) { var h = hk(); if (!h) return; var a = all(); a[h] = { m: list, upd: Date.now() }; putAll(a); push(); }
  function push() {
    var id = pid(); if (!pdb || !id) return;
    clearTimeout(pushT);
    pushT = setTimeout(function () { try { pdb.doc('pencil/' + id).set({ marks: all(), upd: Date.now() }).catch(function () {}); } catch (e) {} }, 1500);
  }
  function pull() {
    var id = pid(); if (!pdb || !id || pulledFor === id) return; pulledFor = id;
    try {
      pdb.doc('pencil/' + id).get().then(function (snap) {
        if (pid() !== id) return;
        var r = snap && (typeof snap.data === 'function' ? snap.data() : snap), a = all(), ch = false;
        if (r && r.marks) for (var k in r.marks) { var x = r.marks[k]; if (x && (!a[k] || (x.upd || 0) > (a[k].upd || 0))) { a[k] = x; ch = true; } }
        if (remap(a)) ch = true; if (ch) { putAll(a); apply(); }
        push();
      }, function () {});
    } catch (e) {}
  }
  function migrate() {        /* আগের (প্রোফাইলহীন) দাগ বর্তমান প্রোফাইলে নিয়ে আসা */
    try {
      var a = all(), moved = false;
      for (var i = localStorage.length - 1; i >= 0; i--) {
        var k = localStorage.key(i); if (!k || k.indexOf('qb_pc_s-') !== 0) continue;
        var h = k.slice(6); if (!a[h]) a[h] = { m: JSON.parse(localStorage.getItem(k) || '[]'), upd: Date.now() };
        localStorage.removeItem(k); moved = true;
      }
      if (remap(a) || moved) putAll(a);
    } catch (e) {}
  }

  /* একসঙ্গে করা সাবটপিকের দাগ নতুন নোটে (লেখা মিলিয়ে জায়গা নিজেই খুঁজে নেয়) */
  function remap(a) {
    var al = (window.BCS_INDEX && window.BCS_INDEX.alias) || {}, ch = false;
    for (var o in al) { var k = o.replace(/_/g, '-'), n = al[o].replace(/_/g, '-'); if (!a[k]) continue; a[n] = { m: ((a[n] && a[n].m) || []).concat(a[k].m || []), upd: Date.now() }; delete a[k]; ch = true; }
    return ch;
  }

  /* নোটের সব লেখা (টেক্সট নোড) ক্রমানুসারে, প্রতিটির শুরু-অবস্থানসহ */
  function textNodes(root) {
    var w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
      acceptNode: function (n) { return n.parentNode.closest('svg,script,style,.pcbar') ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT; }
    }), out = [], pos = 0, n;
    while ((n = w.nextNode())) { out.push({ n: n, s: pos }); pos += n.nodeValue.length; }
    return out;
  }
  function fullText(nodes) { return nodes.map(function (x) { return x.n.nodeValue; }).join(''); }

  /* [s, e) অংশটুকু <span class="pc"> দিয়ে মোড়ানো (একাধিক টেক্সট নোডে ছড়ালেও) */
  function wrap(s, e, id, c, t) {
    textNodes(notes).forEach(function (x) {
      var a = Math.max(s, x.s), b = Math.min(e, x.s + x.n.nodeValue.length);
      if (a >= b) return;
      var node = x.n, from = a - x.s, to = b - x.s;
      if (to < node.nodeValue.length) node.splitText(to);
      if (from > 0) node = node.splitText(from);
      if (!node.nodeValue.trim()) return;
      var sp = document.createElement('span'); sp.className = 'pcm pcm-' + c + (t === 'u' ? ' pcu' : ''); sp.dataset.pc = id;
      node.parentNode.insertBefore(sp, node); sp.appendChild(node);
    });
  }
  function unwrapAll() {
    notes.querySelectorAll('span.pcm').forEach(function (sp) {
      var p = sp.parentNode; while (sp.firstChild) p.insertBefore(sp.firstChild, sp); p.removeChild(sp); p.normalize();
    });
  }
  function apply() {
    if (!notes) return;
    unwrapAll();
    var list = load(), txt = fullText(textNodes(notes)), changed = false;
    list.forEach(function (m, i) {
      if (txt.slice(m.s, m.e) !== m.q) {            // লেখা একটু বদলালে নিকটতম মিল খুঁজে নিই
        var best = -1, idx = txt.indexOf(m.q);
        while (idx >= 0) { if (best < 0 || Math.abs(idx - m.s) < Math.abs(best - m.s)) best = idx; idx = txt.indexOf(m.q, idx + 1); }
        if (best < 0) { m.dead = true; return; }
        m.s = best; m.e = best + m.q.length; changed = true;
      }
    });
    var live = list.filter(function (m) { return !m.dead; });
    if (changed || live.length !== list.length) save(live);
    live.sort(function (a, b) { return b.s - a.s; }).forEach(function (m, i) { wrap(m.s, m.e, String(m.s) + '_' + m.e, m.c || 'g', m.t || 'o'); });
  }

  /* আঁকা দাগের ভেতরে পড়া শব্দগুলো খুঁজে বের করা */
  function inside(x, y, poly) {
    var c = false;
    for (var i = 0, j = poly.length - 1; i < poly.length; j = i++) {
      var xi = poly[i][0], yi = poly[i][1], xj = poly[j][0], yj = poly[j][1];
      if (((yi > y) !== (yj > y)) && (x < (xj - xi) * (y - yi) / (yj - yi) + xi)) c = !c;
    }
    return c;
  }
  function circleFromStroke(poly) {
    if (poly.length < 6) return;
    var minx = 1e9, miny = 1e9, maxx = -1e9, maxy = -1e9;
    poly.forEach(function (p) { minx = Math.min(minx, p[0]); maxx = Math.max(maxx, p[0]); miny = Math.min(miny, p[1]); maxy = Math.max(maxy, p[1]); });
    var w = maxx - minx, h = maxy - miny;
    var a0 = poly[0], a1 = poly[poly.length - 1], gap = Math.hypot(a1[0] - a0[0], a1[1] - a0[1]);
    var closed = gap < 0.4 * Math.max(w, h);                 // যেখান থেকে শুরু সেখানে ফিরলে = গোল
    var under = !closed && w >= 18 && h <= Math.max(18, w * 0.3);   // এক দিকে সোজা টান = আন্ডারলাইন
    if (!under && (w < 14 || h < 8)) return;
    var ly = poly.reduce(function (a, p) { return a + p[1]; }, 0) / poly.length;
    var nodes = textNodes(notes), s = -1, e = -1, r = document.createRange();
    nodes.forEach(function (x) {
      var t = x.n.nodeValue, re = /\S+/g, m;
      while ((m = re.exec(t))) {
        r.setStart(x.n, m.index); r.setEnd(x.n, m.index + m[0].length);
        var b = r.getBoundingClientRect(); if (!b.width) continue;
        var cx = b.left + b.width / 2, cy = b.top + b.height / 2;
        if (under) { if (cx < minx - 4 || cx > maxx + 4 || ly < b.top + b.height * 0.45 || ly > b.bottom + 16) continue; }
        else if (cx < minx || cx > maxx || cy < miny || cy > maxy || !inside(cx, cy, poly)) continue;
        var a = x.s + m.index, z = a + m[0].length;
        if (s < 0 || a < s) s = a; if (z > e) e = z;
      }
    });
    if (s < 0) return;
    var q = fullText(nodes).slice(s, e);
    if (q.length > 400) return;                     // খুব বড় অংশ নয়
    var list = load().filter(function (m) { return m.e <= s || m.s >= e; });
    list.push({ s: s, e: e, q: q, c: st.color, t: under ? 'u' : 'o' }); save(list); apply();
  }

  function removeAt(target) {
    var sp = target.closest && target.closest('span.pcm'); if (!sp) return false;
    var p = sp.dataset.pc.split('_'), s = +p[0], e = +p[1];
    save(load().filter(function (m) { return !(m.s === s && m.e === e); })); apply(); return true;
  }

  /* আঁকার সময় দাগ দেখানোর ক্যানভাস */
  function ensureCanvas() {
    if (cv) return;
    cv = document.createElement('canvas'); cv.className = 'pccv'; document.body.appendChild(cv); ctx = cv.getContext('2d');
  }
  function sizeCanvas() { var d = window.devicePixelRatio || 1; cv.width = innerWidth * d; cv.height = innerHeight * d; ctx.setTransform(d, 0, 0, d, 0, 0); }
  function down(ev) {
    if (!st.on || !notes || ev.button > 0 || (bar && bar.contains(ev.target))) return;
    var nr = notes.getBoundingClientRect();
    if (ev.clientX < nr.left || ev.clientX > nr.right || ev.clientY < nr.top || ev.clientY > nr.bottom) return;
    if (st.erase) {
      var hit = document.elementsFromPoint(ev.clientX, ev.clientY).filter(function (el) { return el.closest && el.closest('span.pcm'); })[0];
      if (hit && removeAt(hit)) ev.preventDefault(); return;
    }
    ev.preventDefault(); ensureCanvas(); sizeCanvas(); cv.style.display = 'block';
    pts = [[ev.clientX, ev.clientY]];
    ctx.lineWidth = 2.6; ctx.lineCap = ctx.lineJoin = 'round'; ctx.strokeStyle = COLORS[st.color]; ctx.globalAlpha = .8;
    ctx.beginPath(); ctx.moveTo(ev.clientX, ev.clientY);
  }
  function move(ev) {
    if (!pts) return; ev.preventDefault();
    pts.push([ev.clientX, ev.clientY]); ctx.lineTo(ev.clientX, ev.clientY); ctx.stroke();
  }
  function up() {
    if (!pts) return; var p = pts; pts = null;
    setTimeout(function () { if (ctx) ctx.clearRect(0, 0, cv.width, cv.height); if (cv) cv.style.display = 'none'; }, 120);
    circleFromStroke(p);
  }

  function paintBar() {
    if (!bar) return;
    bar.classList.toggle('on', st.on);
    bar.querySelector('[data-pc=toggle]').setAttribute('aria-pressed', st.on);
    bar.querySelectorAll('[data-col]').forEach(function (b) { b.classList.toggle('sel', !st.erase && b.dataset.col === st.color); });
    bar.querySelector('[data-pc=erase]').classList.toggle('sel', st.erase);
    document.documentElement.classList.toggle('pcmode', st.on);
  }
  function buildBar() {
    bar = document.createElement('div'); bar.className = 'pcbar';
    bar.innerHTML = '<button type="button" class="pcbtn" data-pc="toggle" aria-label="পেনসিল দিয়ে গোল করুন" title="পেনসিল">✏️</button>'
      + '<div class="pcx"><button type="button" data-col="g" class="pcd" style="--c:' + COLORS.g + '" aria-label="ধূসর পেনসিল"></button>'
      + '<button type="button" data-col="r" class="pcd" style="--c:' + COLORS.r + '" aria-label="লাল পেনসিল"></button>'
      + '<button type="button" data-col="b" class="pcd" style="--c:' + COLORS.b + '" aria-label="নীল পেনসিল"></button>'
      + '<button type="button" data-pc="erase" class="pce" aria-label="ইরেজার: দাগে ছুঁয়ে মুছুন">ইরেজার</button>'
      + '<button type="button" data-pc="clear" class="pce">সব মুছুন</button>'
      + '<button type="button" data-pc="done" class="pce pcok">শেষ</button></div><p class="pch">গোল টানলে গোল দাগ, শব্দের নিচে সোজা টানলে আন্ডারলাইন</p>';
    document.body.appendChild(bar);
    var armed = 0;
    bar.addEventListener('click', function (ev) {
      var b = ev.target.closest('button'); if (!b) return;
      if (b.dataset.col) { st.color = b.dataset.col; st.erase = false; st.on = true; }
      else if (b.dataset.pc === 'toggle') { st.on = !st.on; st.erase = false; }
      else if (b.dataset.pc === 'erase') { st.erase = !st.erase; st.on = true; }
      else if (b.dataset.pc === 'done') { st.on = false; st.erase = false; }
      else if (b.dataset.pc === 'clear') {
        if (Date.now() - armed < 2500) { save([]); apply(); armed = 0; b.textContent = 'সব মুছুন'; }
        else { armed = Date.now(); b.textContent = 'নিশ্চিত? আবার চাপুন'; setTimeout(function () { b.textContent = 'সব মুছুন'; }, 2500); }
      }
      paintBar();
    });
  }

  function attach() {
    var n = document.querySelector('main .notes');
    if (n === notes) return;
    notes = n;
    if (bar) bar.hidden = !notes;
    pull();
    if (notes) apply(); else { st.on = false; st.erase = false; paintBar(); }
  }

  function init() {
    buildBar(); bar.hidden = true; migrate();
    if (window.claude && claude.use) claude.use('db').then(function (db) { if (!db) return; pdb = db; pulledFor = null; pull(); if (notes) apply(); }, function () {});
    document.addEventListener('pointerdown', down, { passive: false });
    document.addEventListener('pointermove', move, { passive: false });
    document.addEventListener('pointerup', up); document.addEventListener('pointercancel', up);
    var main = document.querySelector('main');
    if (main) new MutationObserver(function () { notes = null; attach(); }).observe(main, { childList: true });
    addEventListener('hashchange', function () { setTimeout(function () { notes = null; attach(); }, 60); });
    attach();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
