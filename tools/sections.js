#!/usr/bin/env node
/* প্রতিটি প্রশ্ন নোটের কোন "## অংশ"-এর, তা মেলায় → data/<topic>.js-এ সাবটপিকের sec: [[প্রশ্নের ক্রম…], …]
   (sec-এর ক্রম = নোটের ## শিরোনামের ক্রম)। প্রশ্ন বা নোট বদলালে আবার চালান:  node tools/sections.js   */
const fs = require('fs'), path = require('path'), ROOT = path.join(__dirname, '..') + '/', w = global.window = {};
const run = f => (0, eval)(fs.readFileSync(ROOT + f, 'utf8')); run('data/index.js'); const I = w.BCS_INDEX; I.files.forEach(f => run('data/' + f + '.js')); const D = w.BCSDATA, BD = '০১২৩৪৫৬৭৮৯';
const clean = s => String(s == null ? '' : s).normalize('NFC').replace(/[\u200b-\u200f\ufeff]/g, '').replace(/[০-৯]/g, d => BD.indexOf(d)).replace(/য\u09bc/g, 'য়').replace(/ড\u09bc/g, 'ড়').replace(/ঢ\u09bc/g, 'ঢ়').replace(/(\d),(?=\d)/g, '$1').toLowerCase();
const STOP = new Set('কে কী কি কোন কোনটি কোনটা কাকে কার কারা কত কতটি কয়টি কবে কখন কোথায় নিচের নিম্নের হয় হয়েছিল হয়েছে হলো হবে ছিল ছিলেন আছে থেকে ও এবং এর এই সেই যে তা একটি একজন করে করেন করেছিলেন করা বলা বলে হয়ে জন্য না নয় বা মধ্যে সালে সাল সঠিক উত্তর দ্বারা দিয়ে নাম নামে অবস্থিত বাংলাদেশ বাংলাদেশের দেশ দেশের সংবিধানের কোনো তার তাঁর সব প্রতি পর আগে সাথে সঙ্গে যায় ছাড়া মনে রাখুন প্রশ্ন আসে the a an of is are was were in on to which what who for following one correct choose and or with from as at by be it its that this not word means meaning sentence'.split(' '));
const stem = t => { if (/[a-z]/.test(t)) return t.length > 4 ? t.replace(/(ing|ed|es|s)$/, '') : t; for (const s of ['গুলোর', 'গুলির', 'গুলো', 'গুলি', 'দের', 'টির', 'টিকে', 'টিতে', 'য়ের', 'ের', 'টি', 'টা', 'কে', 'তে', 'রা', 'র', 'ে', 'ী', 'ি']) if (t.length - s.length >= 3 && t.endsWith(s)) return t.slice(0, -s.length); return t; };
const tok = s => clean(s).replace(/[^\u0980-\u09ffa-z0-9.]+/g, ' ').split(' ').map(t => t.replace(/^\.+|\.+$/g, '')).filter(t => t && !STOP.has(t) && (t.length > 1 || /\d/.test(t))).map(stem);
const flat = s => clean(s).replace(/[^\u0980-\u09ffa-z0-9]+/g, '');
let all = 0, got = 0, sN = 0, s5 = 0, s0 = 0; const LOG = [];
for (const s of I.subtopics) {
  const B = D[s.topicId][s.id]; delete B.sec; if (s.paper || !B.questions || !B.questions.length) continue;
  const secs = []; let part = '', cur = null;
  String(B.detail || '').split('\n').forEach(l => { let m; if ((m = l.match(/^#\s+(.*)$/))) { part = m[1]; return; } if ((m = l.match(/^#{2,}\s*(.*)$/))) { cur = { h: m[1], part, x: [] }; secs.push(cur); return; } if (cur) cur.x.push(l); });
  if (!secs.length) continue;
  secs.forEach(c => { const T = c.x.join('\n').replace(/^:::.*$/gm, ''); c.f = flat(c.h + T); c.m = new Map(); tok(T).forEach(t => c.m.set(t, 1)); tok(c.part).forEach(t => c.m.set(t, Math.max(c.m.get(t) || 0, 1.1))); tok(c.h).forEach(t => c.m.set(t, 1.6)); });
  const df = new Map(); secs.forEach(c => c.m.forEach((_, t) => df.set(t, (df.get(t) || 0) + 1)));
  const idf = t => Math.log(1 + secs.length / (df.get(t) || .5)) + .15;
  const out = secs.map(() => []), sco = secs.map(() => []), low = secs.map(() => []);
  B.questions.forEach((q, i) => {
    if (!q.opts || q.opts.length < 2 || q.opts.indexOf(q.a) < 0) return; all++;
    const qt = [...new Set(tok(q.q))], at = [...new Set(tok(q.a))], et = [...new Set(tok(q.ex || ''))].slice(0, 25), quo = (clean(q.q).match(/[‘“'"”’]([^‘“'"”’]{3,})[’”'"“‘]/g) || []).map(flat).filter(x => x.length > 3), af = flat(q.a);
    const tot = qt.reduce((a, t) => a + idf(t), 0) + 1.5 * at.reduce((a, t) => a + idf(t), 0) || 1;
    const R = secs.map((c, k) => {
      let v = 0, n = 0, d = 0; const rare = Math.max(1, secs.length * .3); [...qt, ...at].forEach(t => { if (c.m.get(t) && df.get(t) <= rare) d++; }); qt.forEach(t => { const x = c.m.get(t); if (x) { v += x * idf(t); n++; } }); at.forEach(t => { const x = c.m.get(t); if (x) { v += 1.5 * x * idf(t); n++; } });
      if (af.length > 3 && c.f.includes(af)) v += tot * .12; quo.forEach(z => { if (c.f.includes(z)) v += tot * .35; });
      let e = 0; et.forEach(t => { const x = c.m.get(t); if (x) e += x * idf(t); }); v += Math.min(tot * .15, e * .12);
      return { k, v: v / tot, n, d, a: af.length > 1 && c.f.includes(af) };
    }).sort((a, b) => b.v - a.v);
    const b = R[0], min = secs.length === 1 ? 0 : .3; if (b.v < min || (b.n < 1 && secs.length > 1)) return; got++;
    out[b.k].push(i); R.slice(1, 4).forEach(r => { if (r.d && r.v >= .55 && r.v >= b.v * .7) sco[r.k].push([r.v, i]); }); R.slice(1).forEach(r => { if (r.v >= .4 && r.n > 1 && r.d && r.a) low[r.k].push([r.v, i]); });
  });
  /* কম প্রশ্ন পড়লে ভালো মেলে এমন আরও কিছু প্রশ্ন */
  out.forEach((o, k) => { if (o.length < 12) sco[k].sort((a, b) => b[0] - a[0]).slice(0, 12 - o.length).forEach(x => o.push(x[1])); if (o.length < 6) low[k].sort((a, b) => b[0] - a[0]).forEach(x => { if (o.length < 6 && !o.includes(x[1])) o.push(x[1]); }); o.sort((a, b) => a - b); sN++; if (o.length >= 5) s5++; if (o.length < 3) s0++; });
  B.sec = out; if (process.argv.includes('--log')) secs.forEach((c, k) => LOG.push([s.id, c.h, out[k].length, out[k].slice(0, 40).sort(() => Math.random() - .5).slice(0, 4).map(i => B.questions[i].q.replace(/\n/g, ' ').slice(0, 70) + ' → ' + B.questions[i].a.slice(0, 25)).join(' ## ')].join(' | ')));
}
for (const t of I.files) fs.writeFileSync(ROOT + 'data/' + t + '.js', '(window.BCSDATA=window.BCSDATA||{})["' + t + '"]=' + JSON.stringify(D[t]) + ';');
if (LOG.length) fs.writeFileSync('/tmp/sec.txt', LOG.join('\n'));
console.log('প্রশ্ন মিলেছে ' + got + '/' + all + ' · অংশ ' + sN + 'টি, ৫+ প্রশ্ন ' + s5 + 'টিতে, ৩-এর কম ' + s0 + 'টিতে');
