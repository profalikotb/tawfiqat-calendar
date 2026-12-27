// محرك التحويل: كل تاريخ يمر برقم اليوم اليولياني (JDN)
export const BOOK_FIRST = 1, BOOK_LAST = 1500;
export const H = ["محرم","صفر","ربيع الأول","ربيع الآخر","جمادى الأولى","جمادى الآخرة","رجب","شعبان","رمضان","شوال","ذو القعدة","ذو الحجة"];
export const F = ["يناير","فبراير","مارس","أبريل","مايو","يونيو","يوليو","أغسطس","سبتمبر","أكتوبر","نوفمبر","ديسمبر"];
export const C = ["توت","بابه","هاتور","كيهك","طوبه","أمشير","برمهات","برموده","بشنس","بؤونه","أبيب","مسرى","النسيء"];
export const W = ["الأحد","الاثنين","الثلاثاء","الأربعاء","الخميس","الجمعة","السبت"];
export const CAL = { h: "هجري", f: "إفرنكي", c: "قبطي", j: "يولياني", g: "غريغوري" };
export const SUF = { h: "هـ", f: "م", c: "ق", j: "م", g: "م" };
const LEAP = [2, 5, 7, 10, 13, 16, 18, 21, 24, 26, 29]; // نظام الكبس الذي جرى عليه الكتاب
const div = (a, b) => Math.floor(a / b);

export const hLeap = (y) => LEAP.includes((((y - 1) % 30) + 30) % 30 + 1);
export const hLen = (y, m) => (m === 12 ? (hLeap(y) ? 30 : 29) : m % 2 ? 30 : 29);
export function h2j(y, m = 1, d = 1) {
  const c = div(y - 1, 30), r = y - 1 - c * 30;
  return 1948440 + c * 10631 + r * 354 + LEAP.filter((q) => q <= r).length + 29 * (m - 1) + div(m, 2) + d - 1;
}
export function j2h(j) {
  let y = div(30 * (j - 1948440) + 10646, 10631);
  while (h2j(y) > j) y--; while (h2j(y + 1) <= j) y++;
  let m = 12; while (h2j(y, m) > j) m--;
  return { y, m, d: j - h2j(y, m) + 1 };
}
export function jul2j(y, m, d) { const a = div(14 - m, 12), Y = y + 4800 - a, M = m + 12 * a - 3; return d + div(153 * M + 2, 5) + 365 * Y + div(Y, 4) - 32083; }
export function greg2j(y, m, d) { const a = div(14 - m, 12), Y = y + 4800 - a, M = m + 12 * a - 3; return d + div(153 * M + 2, 5) + 365 * Y + div(Y, 4) - div(Y, 100) + div(Y, 400) - 32045; }
const ymd = (e) => { const m = div(5 * e + 2, 153); return { m: m + 3 - 12 * div(m, 10), d: e - div(153 * m + 2, 5) + 1, a: div(m, 10) }; };
export function j2jul(j) { const c = j + 32082, d = div(4 * c + 3, 1461), r = ymd(c - div(1461 * d, 4)); return { y: d - 4800 + r.a, m: r.m, d: r.d }; }
export function j2greg(j) { const a = j + 32044, b = div(4 * a + 3, 146097), c = a - div(146097 * b, 4), d = div(4 * c + 3, 1461), r = ymd(c - div(1461 * d, 4)); return { y: 100 * b + d - 4800 + r.a, m: r.m, d: r.d }; }
export const c2j = (y, m, d) => 1825030 + 365 * (y - 1) + div(y, 4) + 30 * (m - 1) + d - 1;
export function j2c(j) { const n = j - 1825030, y = div(4 * n + 1463, 1461), k = n - (365 * (y - 1) + div(y, 4)); return { y, m: div(k, 30) + 1, d: (k % 30) + 1 }; }
export const cLen = (y, m) => (m < 13 ? 30 : y % 4 === 3 ? 6 : 5);
export const wd = (j) => (((j + 1) % 7) + 7) % 7;

// الكتاب يؤرخ باليولياني، ثم بالغريغوري ابتداءً من أول رمضان 990هـ
export const SWITCH = h2j(990, 9, 1);
export const j2f = (j) => (j >= SWITCH ? j2greg(j) : j2jul(j));
export function f2j(y, m, d) { const g = greg2j(y, m, d); if (g >= SWITCH) return g; const u = jul2j(y, m, d); return u < SWITCH ? u : null; }
const leapG = (y) => (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0;
export const fLen = (y, m, cal) => [31, (cal === "g" || (cal !== "j" && y > 1582) ? leapG(y) : ((y % 4) + 4) % 4 === 0) ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31][m - 1];
export const mLen = (cal, y, m) => (cal === "h" ? hLen(y, m) : cal === "c" ? cLen(y, m) : fLen(y, m, cal));
export const MON = { h: H, f: F, j: F, g: F, c: C };

export function toJ(cal, y, m, d) {
  if (![y, m, d].every(Number.isInteger)) return { err: "أكمل التاريخ بأرقام صحيحة." };
  if (y < 1) return { err: "السنة تبدأ من 1." };
  if (y > 9999) return { err: "السنة أكبر من المدى المدعوم (9999)." };
  if (m < 1 || m > MON[cal].length) return { err: "رقم الشهر غير صحيح." };
  const n = mLen(cal, y, m);
  if (d < 1 || d > n) return { err: `${MON[cal][m - 1]} ${y} ${SUF[cal]} عدد أيامه ${n}.` };
  const j = cal === "h" ? h2j(y, m, d) : cal === "c" ? c2j(y, m, d) : cal === "j" ? jul2j(y, m, d) : cal === "g" ? greg2j(y, m, d) : f2j(y, m, d);
  if (j === null) return { err: "هذا اليوم ساقط بين التقويمين: ينتقل الكتاب من 18 سبتمبر 1582 (يولياني) إلى 29 سبتمبر 1582 (غريغوري). اختر اليولياني أو الغريغوري صراحة." };
  return { j };
}
export const from = (cal, j) => (cal === "h" ? j2h(j) : cal === "c" ? j2c(j) : cal === "j" ? j2jul(j) : cal === "g" ? j2greg(j) : j2f(j));
export const fmt = (cal, o) => `${o.d} ${MON[cal][o.m - 1]} ${o.y} ${SUF[cal]}`;
export const inBook = (j) => j >= h2j(BOOK_FIRST) && j < h2j(BOOK_LAST + 1);

// ---- قراءة التاريخ المكتوب ----
export const digits = (s) => String(s).replace(/[٠-٩]/g, (c) => c.charCodeAt(0) - 1632).replace(/[۰-۹]/g, (c) => c.charCodeAt(0) - 1776);
export const norm = (s) => digits(s).replace(/[\u064B-\u0652\u0640\u200e\u200f]/g, "").replace(/[أإآ]/g, "ا").replace(/ى/g, "ي").replace(/ة/g, "ه").replace(/ؤ/g, "و").replace(/ئ/g, "ي").replace(/\s+/g, " ").trim();
const NAMES = [
  ["h", 3, "ربيع الاول|ربيع اول"], ["h", 4, "ربيع الاخر|ربيع الثاني|ربيع ثاني|ربيع ثان|ربيع اخر"], ["h", 5, "جمادي الاولي|جمادي الاول|جماد الاول|جماد اول|جمادي اول"],
  ["h", 6, "جمادي الاخره|جمادي الثانيه|جمادي الثاني|جماد الثاني|جماد ثاني|جمادي الاخر|جماد الاخر"], ["h", 1, "المحرم|محرم"], ["h", 2, "صفر"], ["h", 7, "رجب"], ["h", 8, "شعبان"], ["h", 9, "رمضان"], ["h", 10, "شوال"],
  ["h", 11, "ذو القعده|ذي القعده|القعده"], ["h", 12, "ذو الحجه|ذي الحجه|الحجه"],
  ["f", 1, "يناير|كانون الثاني|جانفي"], ["f", 2, "فبراير|شباط|فيفري"], ["f", 3, "مارس|اذار"], ["f", 4, "ابريل|نيسان|افريل"], ["f", 5, "مايو|ايار|ماي"], ["f", 6, "يونيو|يونيه|حزيران|جوان"], ["f", 7, "يوليو|يوليه|تموز|جويليه"], ["f", 8, "اغسطس|اب|اوت"], ["f", 9, "سبتمبر|ايلول"], ["f", 10, "اكتوبر|تشرين الاول"], ["f", 11, "نوفمبر|تشرين الثاني"], ["f", 12, "ديسمبر|كانون الاول"],
  ["c", 1, "توت"], ["c", 2, "بابه|بابا"], ["c", 3, "هاتور"], ["c", 4, "كيهك|كياك"], ["c", 5, "طوبه|طوبي"], ["c", 6, "امشير"], ["c", 7, "برمهات"], ["c", 8, "برموده"], ["c", 9, "بشنس"], ["c", 10, "بوونه|بونه"], ["c", 11, "ابيب"], ["c", 12, "مسري"], ["c", 13, "النسيء|النسي|نسيء|نسي"],
].flatMap(([c, m, s]) => s.split("|").map((n) => [n, c, m])).sort((a, b) => b[0].length - a[0].length);
export function parse(text, def = "h") {
  let s = " " + norm(text).replace(/ء/g, "ء") + " ", cal = null, mo = null;
  if (/يولياني/.test(s)) cal = "j"; else if (/غريغوري|جريجوري/.test(s)) cal = "g"; else if (/قبطي|للشهداء| ق /.test(s) || /\dق /.test(s)) cal = "c"; else if (/هجري|هـ|\d ?ه[ .]/.test(s)) cal = "h"; else if (/ميلادي|افرنكي|افرنجي|\d ?م[ .]/.test(s)) cal = "f";
  for (const [n, c, m] of NAMES) { const at = s.search(new RegExp(`(^|[^\\u0621-\\u064A])${n}(?![\\u0621-\\u064A])`)); if (at >= 0) { mo = { c, m }; s = s.replace(n, " # "); break; } }
  if (mo) { if (!cal || (mo.c !== "f" && cal !== mo.c) || (mo.c === "f" && !"fjg".includes(cal))) { if (cal && cal !== mo.c) return { err: `اسم الشهر ${CAL[mo.c]} لكن التقويم المكتوب ${CAL[cal]}.` }; cal = mo.c; } }
  cal ||= def;
  const nums = (s.match(/\d+/g) || []).map(Number);
  if (mo) {
    const bi = s.indexOf("#"), before = (s.slice(0, bi).match(/\d+/g) || []).map(Number), after = (s.slice(bi).match(/\d+/g) || []).map(Number);
    let d = before.at(-1) ?? null; if (d === null && /(غره|اول|مستهل) *$/.test(s.slice(0, bi).trim())) d = 1;
    const y = after.at(-1) ?? null; if (y === null) return { err: "اكتب السنة بعد اسم الشهر." };
    return { cal, y, m: mo.m, d };
  }
  if (nums.length === 3) return nums[0] > 31 ? { cal, y: nums[0], m: nums[1], d: nums[2] } : { cal, y: nums[2], m: nums[1], d: nums[0] };
  if (nums.length === 2) return { cal, y: Math.max(...nums), m: Math.min(...nums), d: null };
  if (nums.length === 1) return { cal, y: nums[0], m: null, d: null };
  return { err: "لم أجد تاريخًا في النص. مثال: 12 ربيع الأول سنة 11 هجرية." };
}
// مدى التاريخ: يوم أو شهر أو سنة
export function span(p) {
  if (p.err) return p;
  const n = MON[p.cal].length;
  if (p.m && p.d) { const r = toJ(p.cal, p.y, p.m, p.d); return r.err ? r : { ...p, a: r.j, b: r.j, unit: "day" }; }
  const m1 = p.m || 1, m2 = p.m || n, a = toJ(p.cal, p.y, m1, 1); if (a.err) return a;
  const b = toJ(p.cal, p.y, m2, mLen(p.cal, p.y, m2)); return b.err ? b : { ...p, a: a.j, b: b.j, unit: p.m ? "month" : "year" };
}
// الفرق بالسنين والشهور والأيام داخل تقويم واحد
export function diff(cal, j1, j2) {
  if (j1 > j2) [j1, j2] = [j2, j1];
  const A = from(cal, j1), n = MON[cal].length; let t = 0;
  const at = (k) => { const i = A.m - 1 + k, y = A.y + div(i, n), m = i - div(i, n) * n + 1; return toJ(cal, y, m, Math.min(A.d, mLen(cal, y, m))).j ?? Infinity; };
  while (at(t + n) <= j2) t += n; while (at(t + 1) <= j2) t++;
  return { y: div(t, n), m: t % n, d: j2 - at(t), days: j2 - j1 };
}
