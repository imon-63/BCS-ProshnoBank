/* নোট ও প্রশ্ন রেন্ডার — মূল অ্যাপের লেখার নিয়ম হুবহু মেনে চলে
   নোট: ## শিরোনাম · > ভূমিকা · ! মনে রাখুন · !! সতর্কতা · - তালিকা · |টেবিল| (|* হাইলাইট সারি) · কী :: মান
   প্রশ্ন: {q, opts[], a, note, tag, src, ex} */
(function () {
  var U = window.U, esc = U.esc, inl = U.inl;
  var R = {};


  /* গণিত শর্টকাট ব্লক — ::: fx শিরোনাম (সূত্র বক্স) · ::: vis boat|tank|train|work (ছবি) · ::: sc ব্যাজ (উদাহরণ কার্ড)
     লাইনের শুরু: T শিরোনাম · ? প্রশ্ন · W লিখিত ধাপ · S শর্টকাট · A উত্তর · N টিপস · ভগ্নাংশ [[লব|হর]] */
  var scN = 0;
  function fr(h) { return h.replace(/\[\[([^|\]]+)\|([^\]]+)\]\]/g, '<span class="fr"><span>$1</span><span>$2</span></span>'); }
  function il(s) { return fr(inl(s)); }
  var VIS = {
    boat: '<svg viewBox="0 0 560 170" role="img" aria-label="অনুকূলে ও প্রতিকূলে নৌকা"><g fill="none" stroke-linecap="round"><path d="M10 120 q20 -10 40 0 t40 0 t40 0 t40 0 t40 0 t40 0" stroke="#38BDF8" stroke-width="4"/><path d="M300 120 q20 -10 40 0 t40 0 t40 0 t40 0 t40 0 t40 0" stroke="#38BDF8" stroke-width="4"/></g><path d="M50 100 h150 l-25 22 h-100 z" fill="#16A34A"/><path d="M95 100 a30 26 0 0 1 60 0 z" fill="#22C55E" stroke="#14532D" stroke-width="2"/><path d="M100 86 h40 m-10 -8 l10 8 l-10 8" stroke="#DC2626" stroke-width="5" fill="none"/><path d="M340 100 h150 l-25 22 h-100 z" fill="#16A34A"/><path d="M385 100 a30 26 0 0 1 60 0 z" fill="#22C55E" stroke="#14532D" stroke-width="2"/><path d="M430 86 h-40 m10 -8 l-10 8 l10 8" stroke="#DC2626" stroke-width="5" fill="none"/><path d="M215 150 h110 m-14 -10 l14 10 l-14 10" stroke="#0284C7" stroke-width="5" fill="none"/><text x="125" y="40" text-anchor="middle" class="vt" fill="#15803D">অনুকূলে → N + S</text><text x="415" y="40" text-anchor="middle" class="vt" fill="#B91C1C">প্রতিকূলে ← N − S</text><text x="270" y="140" text-anchor="middle" class="vs" fill="#0369A1">স্রোত (S)</text></svg>',
    tank: '<svg viewBox="0 0 560 190" role="img" aria-label="নল ও চৌবাচ্চা"><rect x="190" y="50" width="180" height="120" rx="10" fill="#E0F2FE" stroke="#0369A1" stroke-width="4"/><rect x="194" y="105" width="172" height="61" rx="6" fill="#38BDF8"/><path d="M60 62 h130" stroke="#16A34A" stroke-width="14"/><path d="M370 150 h130" stroke="#DC2626" stroke-width="14"/><path d="M175 62 v22" stroke="#16A34A" stroke-width="8"/><path d="M380 150 v22" stroke="#DC2626" stroke-width="6" stroke-dasharray="4 6"/><text x="100" y="40" text-anchor="middle" class="vt" fill="#15803D">পূরণ করে (+)</text><text x="460" y="128" text-anchor="middle" class="vt" fill="#B91C1C">খালি করে (−)</text><text x="280" y="88" text-anchor="middle" class="vs" fill="#0C4A6E">১ মিনিটে অংশ = [[১|সময়]]</text></svg>',
    train: '<svg viewBox="0 0 560 170" role="img" aria-label="ট্রেন, খুঁটি ও প্ল্যাটফর্ম"><path d="M10 130 h540" stroke="#64748B" stroke-width="5"/><rect x="40" y="80" width="170" height="44" rx="10" fill="#F97316"/><rect x="55" y="90" width="26" height="16" rx="3" fill="#FFF7ED"/><rect x="95" y="90" width="26" height="16" rx="3" fill="#FFF7ED"/><rect x="135" y="90" width="26" height="16" rx="3" fill="#FFF7ED"/><circle cx="75" cy="128" r="8" fill="#334155"/><circle cx="175" cy="128" r="8" fill="#334155"/><rect x="250" y="60" width="8" height="70" fill="#7C3AED"/><rect x="320" y="112" width="210" height="16" rx="4" fill="#A78BFA"/><text x="254" y="45" text-anchor="middle" class="vs" fill="#6D28D9">খুঁটি: দূরত্ব = ট্রেন</text><text x="425" y="100" text-anchor="middle" class="vs" fill="#6D28D9">প্ল্যাটফর্ম: ট্রেন + প্ল্যাটফর্ম</text><text x="125" y="160" text-anchor="middle" class="vs" fill="#C2410C">সময় = দূরত্ব ÷ বেগ</text></svg>',
    work: '<svg viewBox="0 0 560 160" role="img" aria-label="কাজ ও সময়"><g font-size="40"><circle cx="70" cy="60" r="22" fill="#F472B6"/><rect x="50" y="86" width="40" height="44" rx="12" fill="#EC4899"/><circle cx="140" cy="60" r="22" fill="#60A5FA"/><rect x="120" y="86" width="40" height="44" rx="12" fill="#3B82F6"/></g><path d="M200 95 h90 m-14 -10 l14 10 l-14 10" stroke="#16A34A" stroke-width="5" fill="none"/><rect x="310" y="45" width="220" height="90" rx="14" fill="#FEF3C7" stroke="#D97706" stroke-width="3"/><text x="420" y="85" text-anchor="middle" class="vt" fill="#92400E">লোক × দিন = মোট কাজ</text><text x="420" y="117" text-anchor="middle" class="vs" fill="#B45309">একসাথে: [[ab|a+b]] দিন</text></svg>'
  };
  R.block = function (kind, meta, L) {
    if (kind === 'vc') {
      var V = {}; L.forEach(function (x) { if (x.charAt(1) === ' ') (V[x.charAt(0)] = V[x.charAt(0)] || []).push(x.slice(2).trim()); });
      var w = (V.W || [''])[0].split('|'), word = w[0].trim(), pos = (w[1] || '').trim();
      var re = word ? new RegExp('\\b(' + word.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '\\w*)', 'i') : null;
      var ex = (V.E || []).map(function (e) { var t = esc(e); return re ? t.replace(re, '<mark>$1</mark>') : t; });
      function chips(a, c) { return (a || []).join(',').split(',').map(function (x) { return x.trim(); }).filter(Boolean).map(function (x) { return '<span class="' + c + '">' + esc(x) + '</span>'; }).join(''); }
      return '<div class="vc"><div class="vc-h"><b class="vc-w">' + esc(word) + '</b>' + (pos ? '<i class="vc-p">' + esc(pos) + '</i>' : '') + '</div>'
        + (V.M ? '<div class="vc-m">' + il(V.M.join('; ')) + '</div>' : '')
        + (V.Y ? '<div class="vc-r"><small>সমার্থক</small>' + chips(V.Y, 'vy') + '</div>' : '')
        + (V.X ? '<div class="vc-r"><small>বিপরীত</small>' + chips(V.X, 'vx') + '</div>' : '')
        + ex.map(function (e, k) { return '<p class="vc-e">' + e + '</p>' + (V.B && V.B[k] ? '<p class="vc-b">' + il(V.B[k]) + '</p>' : ''); }).join('')
        + (V.R ? '<p class="vc-n">' + il(V.R.join(' ')) + '</p>' : '') + '</div>';
    }
    if (kind === 'fig') return window.FIGCARD ? window.FIGCARD((meta || '').trim(), L, il) : '';
    if (kind === 'vis') { var v = VIS[(meta || '').trim()] || ''; return v ? '<figure class="scv">' + fr(v) + '</figure>' : ''; }
    var c = ' c' + (scN++ % 5), T = '', Q = '', W = [], S = [], A = '', N = [], X = [];
    L.forEach(function (x) {
      var k = x.charAt(0), v = x.slice(1).trim();
      if (x.charAt(1) !== ' ') { if (x) X.push(il(x)); return; }
      if (k === 'T') T = il(v); else if (k === '?') Q = il(v); else if (k === 'W') W.push(il(v));
      else if (k === 'S') S.push(il(v)); else if (k === 'A') A = il(v); else if (k === 'N') N.push(il(v)); else X.push(il(x));
    });
    if (kind === 'fx') return '<div class="fx' + c + '"><div class="fx-h">' + il(meta || 'সূত্র') + '</div>'
      + X.concat(W, S).map(function (x) { return '<p>' + x + '</p>'; }).join('')
      + N.map(function (x) { return '<p class="fx-n">' + x + '</p>'; }).join('') + '</div>';
    return '<div class="sc' + c + '">'
      + '<div class="sc-h"><span class="sc-t">' + (T || 'উদাহরণ') + '</span>' + (meta ? '<span class="sc-f">' + il(meta) + '</span>' : '') + '</div>'
      + (Q ? '<div class="sc-q"><b>প্রশ্ন:</b> ' + Q + '</div>' : '')
      + '<div class="sc-g">'
      + (W.length ? '<div class="sc-w"><b class="sc-l">সমাধান (লিখিত):</b><ol>' + W.map(function (x) { return '<li>' + x + '</li>'; }).join('') + '</ol></div>' : '')
      + (S.length ? '<div class="sc-s"><b class="sc-l">শর্টকাট:</b>' + S.map(function (x) { return '<p>' + x + '</p>'; }).join('') + '</div>' : '')
      + '</div>'
      + (A ? '<div class="sc-a">উত্তর: ' + A + '</div>' : '')
      + N.map(function (x) { return '<div class="sc-n">' + x + '</div>'; }).join('') + '</div>';
  };

  R.detail = function (src) {
    var lines = String(src || '').split(/\r?\n/), out = [], buf = null, bt = null;
    scN = 0;
    var book = null, m0 = String(src || '').match(/^\s*@book\s*(.*)\n/);
    if (m0) { book = m0[1]; lines = lines.slice(String(src).slice(0, m0[0].length).split(/\r?\n/).length - 1); }
    function flush() {
      if (!buf) return;
      if (bt === 'ul') out.push('<ul class="list">' + buf.join('') + '</ul>');
      else if (bt === 'dl') out.push('<dl class="facts">' + buf.join('') + '</dl>');
      else if (bt === 'tb') out.push('<div class="tbl"><table>' + buf.join('') + '</table></div>');
      else if (bt === 'vg') out.push('<div class="vg">' + buf.join('') + '</div>');
      buf = null; bt = null;
    }
    function push(t, h) { if (bt !== t) { flush(); buf = []; bt = t; } buf.push(h); }
    for (var i = 0; i < lines.length; i++) {
      var l = lines[i].trim(), m;
      if (!l) { flush(); continue; }
      if ((m = l.match(/^:::\s*(sc|fx|vis|vc|fig)\b\s*(.*)$/))) {
        if (m[1] !== 'vc') flush(); var blk = [];
        while (++i < lines.length && lines[i].trim() !== ':::') blk.push(lines[i].trim());
        var h = R.block(m[1], m[2], blk);
        if (m[1] === 'vc') { if (bt !== 'vg') { flush(); buf = []; bt = 'vg'; } buf.push(h); } else out.push(h);
        continue;
      }
      if ((m = l.match(/^#\s+(.*)$/))) { flush(); out.push('<h2 class="part">' + inl(m[1]) + '</h2>'); continue; }
      if ((m = l.match(/^#{2,}\s*(.*)$/))) { flush(); out.push('<h3 class="sec">' + inl(m[1]) + '</h3>'); continue; }
      if ((m = l.match(/^>\s*(.*)$/))) { flush(); out.push('<p class="lede">' + inl(m[1]) + '</p>'); continue; }
      if ((m = l.match(/^!!\s*(?:\[([^\]]*)\])?\s*(.*)$/))) { flush();
        out.push('<div class="key warn"><span class="ki" aria-hidden="true">!</span><p><b class="kl">' + esc(m[1] || 'সতর্কতা') + ' —</b> ' + inl(m[2]) + '</p></div>'); continue; }
      if ((m = l.match(/^!\s*(?:\[([^\]]*)\])?\s*(.*)$/))) { flush();
        out.push('<div class="key"><span class="ki" aria-hidden="true">✦</span><p><b class="kl">' + esc(m[1] || 'মনে রাখুন') + ' —</b> ' + inl(m[2]) + '</p></div>'); continue; }
      if ((m = l.match(/^[-*]\s+(.*)$/))) { push('ul', '<li>' + inl(m[1]) + '</li>'); continue; }
      if (l.charAt(0) === '|') {
        var hot = l.indexOf('|*') === 0;
        var body = (hot ? l.slice(2) : l.slice(1)).replace(/\|\s*$/, '');
        var cells = body.split('|').map(function (c) { return c.trim(); });
        if (bt !== 'tb') push('tb', '<thead><tr>' + cells.map(function (c) { return '<th>' + inl(c) + '</th>'; }).join('') + '</tr></thead>');
        else push('tb', '<tr' + (hot ? ' class="hot"' : '') + '>' + cells.map(function (c) { return '<td>' + inl(c) + '</td>'; }).join('') + '</tr>');
        continue;
      }
      if ((m = l.match(/^([^:]{1,40})\s*::\s*(.*)$/))) { push('dl', '<div class="fact"><dt>' + inl(m[1]) + '</dt><dd>' + inl(m[2]) + '</dd></div>'); continue; }
      flush(); out.push('<p>' + inl(l) + '</p>');
    }
    flush();
    if (book !== null) {
      var bp = book.split('|');
      return '<article class="book"><div class="book-top"><span class="book-ch">' + il(bp[0] || '') + '</span><span class="book-nm">' + il(bp[1] || 'গণিতের শর্টকাট ও সূত্র') + '</span></div>'
        + '<div class="book-body">' + out.join('') + '</div><div class="book-foot"><span>' + il(bp[2] || '') + '</span><span>BCS প্রশ্নব্যাংক</span></div></article>';
    }
    return out.join('');
  };

  /* ব্যাখ্যা: → ঠিক যুক্তি · ✗ ভুল অপশন · - তালিকা · অন্য লাইন = তথ্য
     প্রতিটি লাইন একটি টাইমলাইন-ধাপ হয়ে দেখায় */
  R.ex = function (src) {
    var out = [], ul = null;
    function li(kind, ico, html) { out.push('<li class="st ' + kind + '"><span class="sti" aria-hidden="true">' + ico + '</span><div class="stx">' + html + '</div></li>'); }
    String(src || '').split(/\r?\n/).forEach(function (ln) {
      var t = ln.trim();
      if (!t) { if (ul) { li('info', '•', '<ul>' + ul.join('') + '</ul>'); ul = null; } return; }
      var m = t.match(/^[-*]\s+(.*)$/);
      if (m) { (ul = ul || []).push('<li>' + inl(m[1]) + '</li>'); return; }
      if (ul) { li('info', '•', '<ul>' + ul.join('') + '</ul>'); ul = null; }
      var c = t.charAt(0);
      if (c === '→') li('ok', '✓', '<span class="stl">যুক্তি</span>' + inl(t.slice(1).trim()));
      else if (c === '✗') li('no', '✕', '<span class="stl">কেন ভুল</span>' + inl(t.slice(1).trim()));
      else li('info', 'i', inl(t));
    });
    if (ul) li('info', '•', '<ul>' + ul.join('') + '</ul>');
    return '<ol class="tl">' + out.join('') + '</ol>';
  };

  var TAGS = { hot: ['বহুবার এসেছে', 'hot'], 'new': ['নতুন আপডেট', 'new'], trap: ['ট্র্যাপ', 'trap'], iba: ['IBA ধাঁচ', 'iba'] };
  R.tag = function (tag) {
    if (!tag) return '';
    var sp = String(tag).trim().split(/\s+/), k = sp[0], rest = sp.slice(1).join(' ');
    if (TAGS[k]) return '<span class="tag ' + TAGS[k][1] + '">' + esc(rest || TAGS[k][0]) + '</span>';
    return '<span class="tag new">' + esc(tag) + '</span>';
  };
  R.tagKey = function (tag) { return tag ? String(tag).trim().split(/\s+/)[0] : ''; };

  var LET = ['ক', 'খ', 'গ', 'ঘ', 'ঙ', 'চ'];
  R.LET = LET;
  R.isMcq = function (o) { return o.opts && o.opts.length > 1; };

  /* mode: 'read' উত্তরসহ · 'prac' প্র্যাকটিস; pick = বেছে নেওয়া অপশনের সূচক */
  var BULB = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-4 10.5c.7.7 1 1.5 1 2.5h6c0-1 .3-1.8 1-2.5A6 6 0 0 0 12 3z"/></svg>';
  var PIN = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M12 17v5M5 17h14l-2-4V5H7v8z"/></svg>';
  R.q = function (o, n, mode, pick, open) {
    var mcq = R.isMcq(o), prac = mode === 'prac', answered = pick !== undefined;
    var reveal = !prac || answered || (!mcq && open);
    var right = mcq && answered && o.opts[pick] === o.a, ai = mcq ? o.opts.indexOf(o.a) : -1;
    var state = prac && answered ? (right ? ' is-ok' : ' is-no') : '';
    /* ছাপা প্রশ্নব্যাংকের বিন্যাস: প্রশ্ন → অপশন → সবুজ ঘরে উত্তরের অক্ষর ও পাশে ব্যাখ্যা → আরও কোথায় এসেছে */
    var big = mcq ? Math.max.apply(null, o.opts.map(function (t) { return String(t).length; })) : 0;
    var h = '<article class="q' + state + '" data-i="' + n + '"><div class="qt"><b class="qno">' + U.bn(n + 1) + '.</b><p>' + inl(o.q) + '</p>' + R.tag(o.tag) + '</div>';
    if (mcq) {
      h += '<div class="opts ' + (big <= 11 && o.opts.length === 4 ? 'o4' : big <= 34 ? 'o2' : 'o1') + '">' + o.opts.map(function (op, k) {
        var cls = 'op', mark = LET[k] || '', lab = '';
        if (prac && answered && op === o.a) cls += ' right';
        else if (answered && k === pick) cls += ' bad';
        var dis = prac && !answered ? '' : ' aria-disabled="true"';
        return '<button type="button" class="' + cls + '" data-op="' + k + '"' + dis + '><span class="ol">' + mark + '</span><span class="ox">' + inl(op) + '</span>' + lab + '</button>';
      }).join('') + '</div>';
    } else if (!reveal) h += '<button type="button" class="peek" data-peek="1">উত্তর দেখুন</button>';
    if (reveal) {
      h += '<div class="bx"><span class="bx-l" role="img" aria-label="সঠিক উত্তর">' + (mcq ? (LET[ai] || '✓') : '✓') + '</span><div class="bx-t">'
        + (prac && answered ? '<p class="bx-v">' + (right ? 'সঠিক হয়েছে।' : 'হয়নি। আপনার উত্তর ছিল ' + (LET[pick] || '') + '।') + '</p>' : '')
        + '<p class="bx-a">' + inl(o.a || '—') + '</p>' + (o.ex ? '<div class="bx-e">' + R.ex(o.ex) + '</div>' : '') + (o.note ? '<p class="pin">' + PIN + '<span>' + inl(o.note) + '</span></p>' : '') + '</div></div>';
    }
    var src = String(o.also || o.src || '').split(';').map(function (s) { return s.trim(); }).filter(Boolean);
    if (src.length) h += '<p class="also"><b>' + (src.length > 1 ? 'যেসব পরীক্ষায় এসেছে' : 'এসেছে') + '</b> ' + src.map(esc).join('<i>·</i>') + '</p>';
    return h + '</article>';
  };

  window.R = R;
})();
