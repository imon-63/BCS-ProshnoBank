/* নোট ও প্রশ্ন রেন্ডার — মূল অ্যাপের লেখার নিয়ম হুবহু মেনে চলে
   নোট: ## শিরোনাম · > ভূমিকা · ! মনে রাখুন · !! সতর্কতা · - তালিকা · |টেবিল| (|* হাইলাইট সারি) · কী :: মান
   প্রশ্ন: {q, opts[], a, note, tag, src, ex} */
(function () {
  var U = window.U, esc = U.esc, inl = U.inl;
  var R = {};

  R.detail = function (src) {
    var lines = String(src || '').split(/\r?\n/), out = [], buf = null, bt = null;
    function flush() {
      if (!buf) return;
      if (bt === 'ul') out.push('<ul class="list">' + buf.join('') + '</ul>');
      else if (bt === 'dl') out.push('<dl class="facts">' + buf.join('') + '</dl>');
      else if (bt === 'tb') out.push('<div class="tbl"><table>' + buf.join('') + '</table></div>');
      buf = null; bt = null;
    }
    function push(t, h) { if (bt !== t) { flush(); buf = []; bt = t; } buf.push(h); }
    for (var i = 0; i < lines.length; i++) {
      var l = lines[i].trim(), m;
      if (!l) { flush(); continue; }
      if ((m = l.match(/^##\s*(.*)$/))) { flush(); out.push('<h3 class="sec">' + inl(m[1]) + '</h3>'); continue; }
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

  var TAGS = { hot: ['বহুবার এসেছে', 'hot'], 'new': ['নতুন আপডেট', 'new'], trap: ['ট্র্যাপ', 'trap'] };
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
    var h = '<article class="q' + state + '" data-i="' + n + '">'
      + '<div class="qtop"><span class="qn"><small>প্রশ্ন</small>' + U.bn((n + 1 < 10 ? '0' : '') + (n + 1)) + '</span>'
      + '<div class="qtags">' + R.tag(o.tag) + (o.src ? '<span class="src">বিগত: ' + esc(o.src) + '</span>' : '') + '</div></div>'
      + '<p class="qt">' + inl(o.q) + '</p>';
    if (prac && answered) {
      h += right
        ? '<div class="verdict ok"><span aria-hidden="true">✓</span><b>সঠিক উত্তর!</b></div>'
        : '<div class="verdict no"><span aria-hidden="true">✕</span><b>হয়নি</b> — সঠিক উত্তর <b>' + (LET[ai] || '') + '</b></div>';
    }
    if (mcq) {
      h += '<div class="opts">' + o.opts.map(function (op, k) {
        var cls = 'op', mark = LET[k] || '', lab = '';
        if (reveal && op === o.a) { cls += ' right'; mark = '✓'; lab = '<span class="ot">সঠিক</span>'; }
        else if (answered && k === pick) { cls += ' bad'; mark = '✕'; lab = '<span class="ot">আপনার উত্তর</span>'; }
        else if (reveal) cls += ' rest';
        var dis = prac && !answered ? '' : ' aria-disabled="true"';
        return '<button type="button" class="' + cls + '" data-op="' + k + '"' + dis + '><span class="ol">' + mark + '</span><span class="ox">' + inl(op) + '</span>' + lab + '</button>';
      }).join('') + '</div>';
    } else if (reveal) {
      h += '<div class="ans"><span class="al">উত্তর</span><span>' + inl(o.a || '—') + '</span></div>';
    } else {
      h += '<button type="button" class="peek" data-peek="1">উত্তর দেখুন</button>';
    }
    if (reveal && o.note) h += '<p class="pin">' + PIN + '<span>' + inl(o.note) + '</span></p>';
    if (reveal && o.ex) h += '<details class="ex"' + (prac && answered ? ' open' : '') + '><summary><span class="exi">' + BULB + '</span>কেন এই উত্তর?<span class="chev" aria-hidden="true"></span></summary><div class="exb">' + R.ex(o.ex) + '</div></details>';
    return h + '</article>';
  };

  window.R = R;
})();
