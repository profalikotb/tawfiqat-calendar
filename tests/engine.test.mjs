import { test } from "node:test"; import assert from "node:assert/strict"; import fs from "node:fs";
import * as E from "../js/engine.js";
const load = (f) => JSON.parse(fs.readFileSync(new URL(`../data/${f}`, import.meta.url)));
const cal = load("calendar-data.json"), rev = load("extraction-review.json");
const known = new Map(rev.filter((r) => r.field).map((r) => [`${r.y}/${r.m}/${r.field}`, r]));

test("ص 33: السنة الأولى كما في الكتاب", () => {
  assert.deepEqual(cal[0].m[0], [5, 22, 11, 16, 7]); assert.equal(cal[0].p[0], 33);
  const j = E.h2j(1, 1, 1); assert.equal(E.W[E.wd(j)], "الجمعة"); assert.equal(E.fmt("f", E.j2f(j)), "16 يوليو 622 م"); assert.equal(E.fmt("c", E.j2c(j)), "22 أبيب 338 ق"); assert.equal(E.fmt("g", E.j2greg(j)), "19 يوليو 622 م");
});
test("1500 سنة: كل خانة مطبوعة تطابق المحرك أو مسجلة في قائمة المراجعة", () => {
  assert.equal(cal.length, 1500); let same = 0, listed = 0;
  for (const r of cal) r.m.forEach((v, i) => {
    const j = E.h2j(r.y, i + 1), c = E.j2c(j), f = E.j2f(j);
    for (const [k, ok] of [["w", v[0] === E.wd(j)], ["c", v[1] === c.d && v[2] === c.m], ["f", v[3] === f.d && v[4] === f.m]]) if (ok) same++; else { assert.ok(known.has(`${r.y}/${i + 1}/${k}`), `${r.y}/${i + 1}/${k}`); listed++; }
  });
  assert.equal(same + listed, 54000); assert.ok(listed < 150);
});
test("في كل شهر شاهدان سليمان على الأقل من ثلاثة، إلا ما سقط صفه من الكتاب", () => {
  const n = {}; for (const r of rev) if (["w", "c", "f"].includes(r.field) && r.kind !== "unclear") n[`${r.y}/${r.m}`] = (n[`${r.y}/${r.m}`] || 0) + 1;
  assert.deepEqual(Object.entries(n).filter(([, c]) => c > 1).map(([k]) => k), ["387/1", "1477/12"]);
});
test("التحويل العكسي لكل يوم من 1 إلى 1500هـ", () => {
  for (let j = E.h2j(1), end = E.h2j(1501); j < end; j++) {
    const h = E.j2h(j), c = E.j2c(j), u = E.j2jul(j), g = E.j2greg(j), f = E.j2f(j);
    if (E.h2j(h.y, h.m, h.d) !== j || E.c2j(c.y, c.m, c.d) !== j || E.jul2j(u.y, u.m, u.d) !== j || E.greg2j(g.y, g.m, g.d) !== j || E.f2j(f.y, f.m, f.d) !== j) assert.fail(String(j));
  }
});
test("أطوال الشهور والسنوات الكبيسة", () => {
  for (let y = 1; y <= 1500; y++) for (let m = 1; m <= 12; m++) assert.equal((m < 12 ? E.h2j(y, m + 1) : E.h2j(y + 1)) - E.h2j(y, m), E.hLen(y, m));
  for (let y = 338; y < 1800; y++) assert.equal(E.c2j(y + 1, 1, 1) - E.c2j(y, 13, 1), E.cLen(y, 13));
  assert.equal(E.fLen(1500, 2, "j"), 29); assert.equal(E.fLen(1500, 2, "g"), 28); assert.equal(E.fLen(1900, 2, "f"), 28);
});
test("اليولياني والغريغوري وتحول 990هـ", () => {
  assert.equal(E.fmt("f", E.j2f(E.h2j(990, 8, 1))), "21 أغسطس 1582 م"); assert.equal(E.fmt("f", E.j2f(E.h2j(990, 9, 1))), "29 سبتمبر 1582 م");
  assert.ok(E.toJ("f", 1582, 9, 24).err); assert.equal(E.greg2j(1582, 10, 15), E.jul2j(1582, 10, 5));
});
test("حوادث معروفة بيومها", () => { // المنصورة وعين جالوت
  assert.equal(E.W[E.wd(E.h2j(658, 9, 25))], "الجمعة"); assert.equal(E.fmt("j", E.j2jul(E.h2j(658, 9, 25))), "3 سبتمبر 1260 م");
});
test("قراءة النص العربي", () => {
  const p = (s, d) => { const { cal, y, m, d: dd } = E.parse(s, d); return [cal, y, m, dd]; };
  assert.deepEqual(p("12 ربيع الأول سنة 11 هجرية"), ["h", 11, 3, 12]); assert.deepEqual(p("١٢ ربيع الأول سنة ١١ هـ"), ["h", 11, 3, 12]);
  assert.deepEqual(p("16 يوليو 622"), ["f", 622, 7, 16]); assert.deepEqual(p("22 أبيب 338"), ["c", 338, 11, 22]); assert.deepEqual(p("رمضان 8هـ"), ["h", 8, 9, null]); assert.deepEqual(p("656 هـ"), ["h", 656, null, null]);
  assert.deepEqual(p("1/3/11"), ["h", 11, 3, 1]); assert.deepEqual(p("1492 م"), ["f", 1492, null, null]); assert.deepEqual(p("5 جمادى الآخرة 1300"), ["h", 1300, 6, 5]); assert.deepEqual(p("غرة رجب 700"), ["h", 700, 7, 1]);
  assert.deepEqual(p("15 يوليو 1099 يولياني"), ["j", 1099, 7, 15]); assert.ok(E.parse("كلام").err); assert.ok(E.parse("5 رجب").err); assert.ok(E.span(E.parse("30 صفر 11")).err); assert.ok(E.span(E.parse("3 صفر 0")).err);
});
test("الفترات", () => { const a = E.h2j(1, 1, 1), b = E.h2j(11, 3, 12), d = E.diff("h", a, b); assert.deepEqual([d.y, d.m, d.d], [10, 2, 11]); assert.equal(d.days, b - a); });
test("النيل: لا أصفار مكان المفقود", () => { const n = load("nile-flood-data.json"); assert.equal(n.length, 1309); for (const r of n) if (r.d !== null) assert.ok(r.d >= 11 && r.d <= 26, String(r.y)); assert.ok(n.filter((r) => r.d === null).every((r) => r.s !== "ok")); assert.deepEqual([n[199].d, n[199].q], [17, 17]); });

import { matches, pick, line, nearest, era, ERAS } from "../js/today.js";
test("في مثل هذا اليوم: لكل يوم حادثة لها عنوان، ومطابقتها صحيحة", () => {
  const L = load("historical-events.json"), t = E.greg2j(2026, 12, 27); let far = 0;
  for (let k = 0; k < 720; k++) { const j = t + k, h = E.j2h(j), f = E.j2f(j); for (const { e, by } of matches(L, j)) by === "h" ? assert.deepEqual([e.m, e.d], [h.m, h.d]) : assert.deepEqual([e.g.m, e.g.d], [f.m, f.d]); const p = pick(L, j); assert.ok(p.list.length); far = Math.max(far, Math.abs(p.off)); }
  assert.ok(far <= 2, String(far)); assert.ok(matches(L, t).some((x) => x.e.h === "عودة الظاهر بيبرس من الشام إلى مصر"));
  for (const e of L) if (e.d) assert.ok(e.d <= E.hLen(e.y, e.m), JSON.stringify(e));
});
test("عبر الزمن: الشريط يصل إلى أقرب عنوان، والعصور مرتبة", () => {
  const T = line(load("historical-events.json")), h = { m: 7, d: 17 }; assert.ok(T.length > 400);
  for (let y = 1; y <= 1310; y++) { const e = T[nearest(T, y, h)], best = Math.min(...T.map((x) => Math.abs(x.y - y))); assert.equal(Math.abs(e.y - y), best); assert.ok(era(y).y <= y); }
  assert.deepEqual(ERAS.map((e) => e.y), ERAS.map((e) => e.y).sort((a, b) => a - b)); assert.equal(era(661).n, "الدولة المملوكية"); assert.equal(era(567).n, "الدولة الأيوبية");
});
import { ummAlQura, BOOKS } from "../js/others.js";
test("المصادر الأخرى: أم القرى وأوائل الشهور والحوليات", () => {
  const u = ummAlQura(E.greg2j(2026, 12, 27)); assert.deepEqual([u.d, u.m, u.y], [18, 7, 1448]); assert.equal(ummAlQura(E.h2j(658)), null);
  for (const [y, m, w, k, b] of load("month-firsts.json")) { assert.equal(E.wd(E.h2j(y, m) + k), w); assert.ok(Math.abs(k) <= 2 && BOOKS[b]); }
  const A = load("annals.json"); assert.ok(Object.keys(A).length > 900); for (const y in A) for (const b in A[y]) { const [lo, hi] = BOOKS[b].r.match(/\d+/g).map(Number); assert.ok(y >= lo && y <= hi, b + y); }
});
import { world, sameDay, inYear } from "../js/others.js";
test("حوادث العالم: تواريخ صحيحة ومطابقة لليوم والسنة", () => {
  const W = world(load("world-events.json")); assert.ok(W.length > 160);
  for (const e of W) if (e.d) { const g = e.j >= E.greg2j(1582, 10, 15) && !load("world-events.json").find((r) => r[4] === e.t)[3] ? E.j2greg(e.j) : E.j2jul(e.j); assert.deepEqual([g.y, g.m, g.d], [e.y, e.m, e.d]); }
  assert.equal(new Set(W.map((e) => e.t)).size, W.length); assert.ok(sameDay(W, { m: 12, d: 27 }).some((e) => e.y === 1831)); assert.equal(E.W[E.wd(W.find((e) => e.y === 1492 && e.d).j)], "الجمعة"); assert.ok(inYear(W, 857).some((e) => e.y === 1453));
});
import { shakir } from "../js/others.js";
test("دليل محمود شاكر: جزء لكل سنة بلا فجوات", () => {
  for (let y = 1; y <= 1412; y++) assert.ok(shakir(y).length, String(y));
  assert.equal(shakir(661)[0][2], 7); assert.equal(shakir(1000)[0][2], 8); assert.equal(shakir(1415).length, 0);
});
import { volOf, startPage } from "../js/reader.js";
test("قارئ محمود شاكر: رقم الجزء من اسم الملف وصفحة البدء", () => {
  const T = { "الجزء الثامن: العهد العثماني.pdf": 8, "الجزء السابع عشر: تركيا 1342 - 1409هـ 1924 - 1989م.pdf": 17, "الجزء الخامس_ الدولة العباسية ج 1.pdf": 5, "الجزء السادس: الدولة العباسية ج 2.pdf": 6, "07_110797.pdf": 7, "ج8.pdf": 8, "الجزء الحادي عشر بلاد العراق.pdf": 11, "الجزء الثالث.pdf": 3, "كتاب.pdf": 0, "الجزء ٧.pdf": 7 };
  for (const k in T) assert.equal(volOf(k), T[k], k);
  assert.equal(volOf("Noor-Book.com_التاريخ_الإسلامي_10.pdf"), 11); assert.equal(volOf("Noor-Book.com_التاريخ_الإسلامي.pdf"), 1); assert.equal(volOf("Noor-Book_com_التاريخ_الإسلامي_19.pdf"), 22); assert.equal(volOf("Noor-Book.com_التاريخ_الإسلامي_20.pdf"), 0);
  assert.equal(startPage({}, 900, 7, 328), 86); assert.equal(startPage({}, 900, 7, 300), 1); assert.equal(startPage({ 900: 90 }, 900, 7, 328), 90); assert.equal(startPage({ 1000: 90 }, 990, 8, 10), 90);
});
import { VOL, SIZE, byPages, place } from "../js/shakir-index.js";
test("فهرس محمود شاكر: الصفحات داخل الأجزاء والسنين مرتبة", () => {
  for (const v in VOL) { const { n, y = [], c } = VOL[v]; assert.equal(byPages(n), Number(v)); for (const [p] of c) assert.ok(p >= 1 && p <= n); y.forEach(([a, p], i) => { assert.ok(p >= 1 && p <= n); if (i) assert.ok(a >= y[i - 1][0], v + ":" + a); }); }
  assert.equal(new Set(Object.values(SIZE)).size, Object.keys(VOL).length);
  assert.deepEqual(place(8, 1000), { p: 126, t: "مراد الثالث" }); assert.deepEqual(place(6, 500), { p: 232, t: "المستظهر" }); assert.equal(place(14, 1380), null);
});
