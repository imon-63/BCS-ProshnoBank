#!/usr/bin/env node
/* একই সাবটপিকে একই প্রশ্ন দুবার আছে কি না দেখে।
   node tools/dedupe.js          → শুধু দেখায়; পাওয়া গেলে exit 1 (পুশের আগে চালান)
   node tools/dedupe.js --fix    → সবচেয়ে সম্পূর্ণটি রেখে বাকিগুলো সরায়, তথ্য এক করে
   নিয়ম: উত্তর এক + প্রশ্নের মূল শব্দ এক (শুধু জিজ্ঞাসার শব্দ, বিভক্তি, চিহ্ন বা ক্রম আলাদা) = ডুপ্লিকেট।
   উত্তর আলাদা হলে, বা দেশ-নাম-সংখ্যা আলাদা হলে, আলাদা প্রশ্ন ধরা হয়।
   বিগত আসল প্রশ্নপত্রে (paper / t_past) হাত দেওয়া হয় না। */
const fs = require('fs'), path = require('path'), ROOT = path.join(__dirname, '..') + '/', FIX = process.argv.includes('--fix'), LOG = process.argv.includes('--log');
const w = global.window = {}; const run = f => (0, eval)(fs.readFileSync(ROOT + f, 'utf8'));
run('data/index.js'); const I = w.BCS_INDEX; I.files.forEach(f => run('data/' + f + '.js')); const D = w.BCSDATA;
const BD = '০১২৩৪৫৬৭৮৯';
const clean = s => String(s == null ? '' : s).normalize('NFC').replace(/[\u200b-\u200f\ufeff]/g, '').replace(/[০-৯]/g, d => BD.indexOf(d)).replace(/য\u09bc/g, 'য়').replace(/ড\u09bc/g, 'ড়').replace(/ঢ\u09bc/g, 'ঢ়').toLowerCase();
const SYM = /[+\-−–×÷*/=<>√²³⁴°%^∠π△:]|_{2,}/g;
const nA = s => clean(s).replace(/\((?:[^)]*)\)/g, m => /[a-z\u0980-\u09ff]/.test(m) ? '' : m).replace(/(\d)\s*(টি|টা|জন|সালে|সাল|খ্রিস্টাব্দে|খ্রিষ্টাব্দে|খ্রি|খ্রিস্টাব্দ|খ্রিষ্টাব্দ)(?=$|[\s।.])/g, '$1').replace(/\.(?!\d)/g, '').replace(/[“”‘’"'`,;!?।()\[\]{}\s\-–—]+/g, '');
const STOP = new Set('কে কী কি কোন কোনটি কোনটা কোনগুলো কাকে কার কারা কত কতটি কতজন কয় কয়টি কয়জন কবে কখন কোথায় কোথা কেমন নিচের নিম্নের নিম্নোক্ত নীচের নিম্নলিখিত হয় হয়েছিল হয়েছে হল হলো হবে ছিল ছিলেন আছে আছেন হচ্ছে থেকে ও এবং এর এই সেই যে তা একটি একজন করে করেন করেছিলেন করেছেন করা করেছে বলা বলে বলতে বোঝায় বুঝায় বোঝানো নাম নামে নামটি অবস্থিত মধ্যে সালে সাল সালের খ্রিস্টাব্দে খ্রিষ্টাব্দে সঠিক উত্তর উত্তরটি দ্বারা দিয়ে জন্য কোনটির কিসের কীসের বের নির্ণয় করুন কর মান the a an of is are was were in on to which what who whom whose when where by for following one correct choose select answer did does do has have had been be it its that this with from as at name called'.split(' '));
const SYN = { 'রচয়িতা': 'লেখক', 'লিখেছেন': 'লেখক', 'রচনা': 'লেখক', 'লেখা': 'লেখক', 'রচিত': 'লেখক', 'প্রতিষ্ঠিত': 'প্রতিষ্ঠা', 'স্থাপিত': 'প্রতিষ্ঠা', 'গঠিত': 'গঠন', 'অনুষ্ঠিত': 'অনুষ্ঠান', 'স্বাক্ষরিত': 'স্বাক্ষর', 'প্রকাশিত': 'প্রকাশ', 'সদরদপ্তর': 'সদর', 'দপ্তর': '', 'কার্যালয়': '', 'সর্বোচ্চ': 'সর্বোচ্চ', 'বৃহত্তম': 'বড়', 'ক্ষুদ্রতম': 'ছোট', 'written': 'wrote', 'author': 'wrote', 'writer': 'wrote', 'synonym': 'synonym', 'synonyms': 'synonym', 'antonyms': 'antonym', 'meaning': 'mean', 'means': 'mean' };
/* এগুলো থাকা-না-থাকায় প্রশ্ন বদলে যায় */
const KEY = /^(না|নয়|নেই|নহে|নি|ভুল|অশুদ্ধ|শুদ্ধ|ব্যতীত|ছাড়া|বাদে|প্রথম|দ্বিতীয়|তৃতীয়|শেষ|সর্বশেষ|বড়|ছোট|সর্বোচ্চ|সর্বনিম্ন|একমাত্র|আগে|পরে|not|except|incorrect|wrong|first|last|second|only|never|no|opposite|synonym|antonym|plural|singular|noun|verb|adjective|adverb|সমার্থক|বিপরীত|বিপরীতার্থক|প্রতিশব্দ|লেখক|প্রকাশ|জন্ম|মৃত্যু|উপন্যাস|নাটক|কাব্য|কাব্যগ্রন্থ|গল্প|প্রবন্ধ|চরিত্র|সন্ধি|সমাস|উৎস|ভাষা|শব্দ|মুদ্রা|রাজধানী)$/;
const stem = t => { if (/[a-z]/.test(t)) return t; for (const s of ['গুলোর', 'গুলির', 'গুলো', 'গুলি', 'দের', 'টির', 'টিকে', 'টিতে', 'য়ের', 'ের', 'টি', 'টা', 'কে', 'তে', 'রা', 'র', 'ে']) if (t.length - s.length >= 3 && t.endsWith(s)) return t.slice(0, -s.length); return t; };
function toks(q) {
  const c = clean(q).replace(/\(\d+\)\s*$/, ''), mth = /[+=<>√²³^×÷]/.test(c), sym = (c.match(SYM) || []).filter(x => mth || !/^[-–:]$/.test(x)), set = [];
  c.replace(/[^\u0980-\u09ffa-z0-9.]+/g, ' ').split(' ').forEach(t => { t = t.replace(/^\.+|\.+$/g, ''); if (!t || STOP.has(t)) return; if (SYN[t] !== undefined) t = SYN[t]; const s = STOP.has(t) || KEY.test(t) ? t : stem(t); if (s && !STOP.has(s)) set.push(SYN[s] !== undefined ? SYN[s] : s); });
  return { t: [...new Set(set.filter(Boolean))], ord: set.join(' '), sym: sym.join(''), mth };
}
/* একই শব্দের বানানভেদ (জসীম/জসিম) */
const lev1 = (a, b) => { if (a === b) return true; if (/\d/.test(a + b) || Math.min(a.length, b.length) < 5 || Math.abs(a.length - b.length) > 1) return false; const f = s => s.replace(/ী/g, 'ি').replace(/ূ/g, 'ু').replace(/ণ/g, 'ন').replace(/[শষ]/g, 'স').replace(/্য/g, '').replace(/ঁ/g, ''); return f(a) === f(b); };
/* উত্তর এক হলে এই শব্দগুলোর থাকা-না-থাকায় প্রশ্ন বদলায় না */
const NOISE = new Set('আগত এসে আস আসে এসেছে এসেছ গৃহীত শব্দ শব্দট শব্দটি শব্দের বাক্য বাক্যে বাক্যটি বাক্যটিতে বানান বানানটি বাংলা বাংলায় বাংলার ভাষায় ভাষার বাংলাদেশ বাংলাদেশে উদাহরণ নিষ্পন্ন অন্তর্গত পরিচিত খ্যাত লেখক কবি রচয়িতা গ্রন্থ গ্রন্থট কাব্যগ্রন্থ উপন্যাস নাটক গল্প কবিতা বাগধারা বাগধার প্রবাদ প্রকৃত প্রকৃতপক্ষে অর্থ অর্থে ব্যবহৃত বিখ্যাত অনুসারে অনুযায়ী অনুষ্ঠান প্রতিষ্ঠান দেশ দেশে শহর শহরে তারিখ দিন পালিত ব্যক্তি ব্যক্তিকে সংখ্যা রূপ সময় হয়েছে হয়ে মোট বর্তমানে বিশ্বের পৃথিবীর বাংলাদেশি উপাধি ছদ্মনাম পুরো পূর্ণ বর্ণমালা বর্ণমালায় ব্যাকরণ ব্যাকরণে কাজী ঠাকুর ইসলাম লেখেন লিখেন আন্তর্জাতিক বিশ্ব জাতীয় প্রকার প্রকারের বিভক্ত ধরন ধরনের সম্পর্ক সম্পর্কে মূলত সাধারণত উল্লেখিত উল্লেখ বর্ণিত হিসেবে হিসাবে চালু শুরু রয়েছে থাকে থাকেন পাওয়া যায় দেওয়া যেটি যা যাকে কোথাকার কার্যকর এক কথায় তৈরি তৈরী word words phrase idiom famous essay novel poem drama play book poet wrote known below above sentence here used use means mean type kind part speech underlined bold expression best option appropriate form there these'.split(' ').flatMap(t => [t, stem(t), SYN[t] || t]));
const quoted = q => (clean(q).match(/[‘“'"”’]([^‘“'"”’]{2,})[’”'"“‘]/g) || []).map(nA).sort().join('|');
const EN = t => /[a-z]/.test(t);
function same(x, y) {
  if (x.sym !== y.sym) return false;
  const da = x.t.filter(a => !y.t.some(b => lev1(a, b))), db = y.t.filter(a => !x.t.some(b => lev1(a, b)));
  if (!da.length && !db.length) {
    /* ইংরেজি বাক্য বা অঙ্কে শব্দের ক্রমও এক হতে হবে */
    if ((x.t.filter(EN).length > 3 || x.sym || x.t.filter(z => /\d/.test(z)).length > 1) && x.ord !== y.ord) return false;
    return x.t.length > 0 || x.raw === y.raw;
  }
  /* একই উদ্ধৃতি ('…') + একই উত্তর */
  const HARD = t => /\d/.test(t) || /^(না|নয়|নেই|নহে|নি|ভুল|অশুদ্ধ|ব্যতীত|ছাড়া|বাদে|প্রথম|দ্বিতীয়|তৃতীয়|শেষ|সর্বশেষ|not|except|incorrect|wrong|first|last|second|never|no|plural|singular)$/.test(t);
  if (!x.gen && x.quo && x.quo === y.quo && !x.mth && !y.mth && x.quo.length >= 3 && ![...da, ...db].some(HARD)) return true;
  if (!x.sym && [...da, ...db].every(t => NOISE.has(t))) {
    const core = x.t.filter(t => !NOISE.has(t) && y.t.some(b => lev1(t, b))).length;
    if (core >= 2 || (core && x.quo && x.quo === y.quo)) return true;
  }
  if (da.length && db.length) return false;
  const ex = da.length ? da : db, sh = Math.min(x.t.length, y.t.length), ans = x.a;
  /* একটিতে ১টি বাড়তি বর্ণনা-শব্দ: উত্তর নির্দিষ্ট নাম হলে তবেই এক ধরা হয় */
  if (ex.length > 1 || sh < 3 || x.sym || x.t.concat(y.t).some(EN) || ex.some(t => KEY.test(t) || /\d/.test(t))) return false;
  return ans.length >= 5 && !/^\d/.test(ans) && !/\d{3,}/.test(ans);
}
const rank = q => (q.src ? 4 : 0) + (q.also ? 1 : 0) + Math.min(3, String(q.ex || '').length / 80) + (q.note ? 1 : 0) + ((q.opts || []).length >= 4 ? 1.5 : 0) + (q.tag ? .5 : 0);
const CAND = [];
const splitS = s => String(s || '').split(';').map(z => z.trim()).filter(Boolean);
function merge(keep, o) {
  if (String(o.ex || '').length > 25 && String(keep.ex || '').length < 12) keep.ex = o.ex;
  if (!keep.note && o.note) keep.note = o.note; if (!keep.tag && o.tag) keep.tag = o.tag;
  const a = [...new Set([...splitS(keep.also || keep.src), ...splitS(o.also || o.src)])];
  if (a.length) { if (!keep.src) keep.src = o.src || a[0]; if (a.length > 1) keep.also = a.join('; '); }
}
const pf = process.argv.find(a => a.startsWith('--pairs=')), PAIR = new Set();   /* হাতে মিলিয়ে দেখা জোড়া */
if (pf) JSON.parse(fs.readFileSync(pf.slice(8), 'utf8')).forEach(p => { PAIR.add(p[0] + '|' + p[1]); PAIR.add(p[1] + '|' + p[0]); });
let gone = 0, subs = 0; const touched = new Set(), rows = [];
for (const s of I.subtopics) {
  if (s.paper || /^t_past/.test(s.topicId)) continue; const B = D[s.topicId][s.id], Q = B.questions || [], by = new Map(), drop = new Set();
  Q.forEach((q, i) => { const a = nA(q.a), k = toks(q.q); k.a = a; k.i = i; k.raw = nA(q.q); k.quo = quoted(q.q); k.gen = /^t_x/.test(s.topicId); if (!by.has(a)) by.set(a, []); by.get(a).push(k); });
  for (const g of by.values()) for (let i = 0; i < g.length; i++) { if (drop.has(g[i].i)) continue; let grp = [g[i]]; for (let j = i + 1; j < g.length; j++) if (!drop.has(g[j].i) && (g[i].raw === g[j].raw || PAIR.has(Q[g[i].i].q + '|' + Q[g[j].i].q) || same(g[i], g[j]))) grp.push(g[j]); if (process.argv.includes('--cand')) for (let j = i + 1; j < g.length; j++) if (!grp.includes(g[j]) && !drop.has(g[j].i)) { const A = g[i].t, C = g[j].t, n = A.filter(z => C.includes(z)).length; if (n >= 1 && n / Math.min(A.length, C.length) >= .67 && n / (A.length + C.length - n) >= .6) CAND.push([s.id, Q[g[i].i].q, Q[g[j].i].q, g[i].a, A.filter(z => C.includes(z)).join(' '), A.filter(z => !C.includes(z)).join(' '), C.filter(z => !A.includes(z)).join(' ')].join(' | ')); }
    if (grp.length < 2) continue;
    grp.sort((x, y) => rank(Q[y.i]) - rank(Q[x.i]) || y.t.length - x.t.length || x.i - y.i); const K = Q[grp[0].i]; for (const z of grp.slice(1)) { drop.add(z.i); rows.push([s.id, K.q, Q[z.i].q, K.a]); merge(K, Q[z.i]); } if (drop.has(g[i].i)) continue; }
  if (drop.size) { gone += drop.size; subs++; touched.add(s.topicId); B.questions = Q.filter((_, i) => !drop.has(i)); s.nq = B.questions.length; if (B.sec) delete B.sec; }
}
if (process.argv.includes('--cand')) fs.writeFileSync('/tmp/cand.txt', CAND.join('\n'));
console.log('ডুপ্লিকেট: ' + gone + 'টি, ' + subs + 'টি সাবটপিকে');
if (LOG) fs.writeFileSync('/tmp/dups.txt', rows.map(r => r.join(' | ')).join('\n'));
if (FIX && gone) { for (const t of touched) fs.writeFileSync(ROOT + 'data/' + t + '.js', '(window.BCSDATA=window.BCSDATA||{})["' + t + '"]=' + JSON.stringify(D[t]) + ';'); fs.writeFileSync(ROOT + 'data/index.js', 'window.BCS_INDEX=' + JSON.stringify(I) + ';'); console.log('ঠিক করা হয়েছে'); }
else if (gone) process.exitCode = 1;
