/* OMR বৃত্তের মাঠ: বৃত্তগুলো ভরাট হয়ে পরীক্ষার নাম লেখে; আঙুল/মাউস ছুঁলে কাছের বৃত্ত গোলাপি হয় */
(function () {
  var WORDS = ['বিসিএস', 'ব্যাংক', 'NSI', 'সফলতা'], still = window.matchMedia && matchMedia('(prefers-reduced-motion:reduce)').matches;
  function mount(host, gate, opt) {
    if (!host || host._omr) return; host._omr = 1;
    opt = opt || {}; var WL = opt.words || WORDS, PC = opt.pal, dark = !PC || PC[1] === '#FFFFFF';
    var cv = document.createElement('canvas'), cx = cv.getContext('2d'); host.appendChild(cv);
    var W, H, P, cols, rows, dpr, cell = [], wi = 0, raf = 0, mx = -999, my = -999, next = 0, last = 0, seen = true;
    function mask(word) {
      var o = document.createElement('canvas'); o.width = cols; o.height = rows; var c = o.getContext('2d', { willReadFrequently: true });
      var wide = W > 760 && !gate, bx = wide ? cols * .5 : cols * .04, bw = wide ? cols * .47 : cols * .92, by = 0, bh = gate && W < 760 ? rows * .42 : gate ? rows : rows;
      if (opt.words) { if (wide) { bx = cols * .62; bw = cols * .36; } else { bx = cols * .5; bw = cols * .48; } }
      if (gate && W >= 760) { bx = cols * .04; bw = cols * .5; }
      var S = 4; o.width = cols * S; o.height = rows * S; c.fillStyle = '#fff'; c.textAlign = 'center'; c.textBaseline = 'middle';
      var fs = bh * S * .8; c.font = '800 ' + fs + 'px "Noto Sans Bengali",sans-serif'; var m = c.measureText(word).width; if (m > bw * S) { fs *= bw * S / m; c.font = '800 ' + fs + 'px "Noto Sans Bengali",sans-serif'; }
      var mt = c.measureText(word), mid = (mt.actualBoundingBoxAscent - mt.actualBoundingBoxDescent) / 2;
      c.fillText(word, (bx + bw / 2) * S, (by + bh / 2) * S + mid);
      var d = c.getImageData(0, 0, o.width, o.height).data, out = [];
      for (var y = 0; y < rows; y++) for (var x = 0; x < cols; x++) { var a = 0; for (var j = 0; j < S; j++) for (var i = 0; i < S; i++) a += d[((y * S + j) * o.width + x * S + i) * 4 + 3]; out.push(a / (S * S * 255) > .42 ? 1 : 0); }
      return out;
    }
    function aim(t) { var m = mask(WL[wi]); for (var i = 0; i < cell.length; i++) { cell[i].to = m[i]; cell[i].at = t + (cell[i].x / W) * 700 + cell[i].r * 420; } }
    function size() {
      var b = host.getBoundingClientRect(); if (!b.width) return; W = b.width; H = b.height; dpr = Math.min(2, window.devicePixelRatio || 1);
      P = W < 760 ? Math.max(8, W / 44) : Math.max(11, W / 104); cols = Math.ceil(W / P); rows = Math.ceil(H / P); cv.width = W * dpr; cv.height = H * dpr;
      cell = []; for (var y = 0; y < rows; y++) for (var x = 0; x < cols; x++) cell.push({ x: (x + .5) * P, y: (y + .5) * P, v: 0, to: 0, at: 0, r: Math.random(), h: 0 });
      aim(performance.now()); if (still) { cell.forEach(function (c) { c.v = c.to; }); draw(); }
    }
    function draw() {
      cx.setTransform(dpr, 0, 0, dpr, 0, 0); cx.clearRect(0, 0, W, H); var R = P * .36, i, c;
      cx.lineWidth = Math.max(.8, P * .075); cx.strokeStyle = PC ? (dark ? 'rgba(255,255,255,.26)' : 'rgba(0,0,0,.2)') : 'rgba(190,240,222,.24)'; cx.beginPath();
      for (i = 0; i < cell.length; i++) { c = cell[i]; if (c.v < .95) { cx.moveTo(c.x + R, c.y); cx.arc(c.x, c.y, R, 0, 6.2832); } } cx.stroke();
      cx.fillStyle = PC ? PC[2] : '#FFD84A'; cx.beginPath(); for (i = 0; i < cell.length; i++) { c = cell[i]; if (c.v > .02) { var q = R * 1.12 * c.v; cx.moveTo(c.x + q, c.y); cx.arc(c.x, c.y, q, 0, 6.2832); } } cx.fill();
      cx.fillStyle = PC ? (dark ? '#fff' : PC[3]) : '#FF7A59'; cx.beginPath(); for (i = 0; i < cell.length; i++) { c = cell[i]; if (c.h > .03) { var z = R * 1.12 * c.h; cx.moveTo(c.x + z, c.y); cx.arc(c.x, c.y, z, 0, 6.2832); } } cx.fill();
    }
    function tick(t) {
      raf = 0; if (!host.isConnected) { ro && ro.disconnect(); window.removeEventListener('pointermove', mv); return; }
      if (seen && !document.hidden && t - last > 30) {
        last = t; if (!next) next = t + 4600; if (t > next) { wi = (wi + 1) % WL.length; if (WL.length > 1) aim(t); next = t + 5200; }
        for (var i = 0; i < cell.length; i++) { var c = cell[i]; if (t > c.at) c.v += (c.to - c.v) * .22; var dx = c.x - mx, dy = c.y - my, n = dx * dx + dy * dy < 3600 ? 1 : 0; c.h += (n - c.h) * (n ? .4 : .05); }
        draw();
      }
      raf = requestAnimationFrame(tick);
    }
    function mv(e) { var b = host.getBoundingClientRect(); mx = e.clientX - b.left; my = e.clientY - b.top; }
    var ro = window.ResizeObserver ? new ResizeObserver(function () { var b = host.getBoundingClientRect(); if (Math.abs(b.width - W) > 2 || Math.abs(b.height - H) > 40) size(); }) : null;
    var go = function () { size(); if (ro) ro.observe(host); if (still) return; window.addEventListener('pointermove', mv, { passive: true }); if (window.IntersectionObserver) new IntersectionObserver(function (e) { seen = e[0].isIntersecting; }).observe(host); raf = requestAnimationFrame(tick); };
    if (document.fonts && document.fonts.load) Promise.race([document.fonts.load('800 60px "Noto Sans Bengali"', 'বিসিএস'), new Promise(function (r) { setTimeout(r, 1500); })]).then(go, go); else go();
  }
  window.OMRF = { mount: mount };
})();
