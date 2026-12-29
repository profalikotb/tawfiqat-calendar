// مصادر أخرى تُعرض بجانب الكتاب ولا تُخلط به: تقويم أم القرى، والحوليات، وأوائل الشهور كما نص عليها المؤرخون
import * as E from "./engine.js";

export const BOOKS = {
  T: { n: "تاريخ الطبري", a: "الطبري (ت 310هـ)", r: "1–302هـ", id: 9783, s: "أقدم الحوليات الكبرى" },
  K: { n: "الكامل في التاريخ", a: "ابن الأثير (ت 630هـ)", r: "1–628هـ", id: 21712, s: "المشرق والمغرب ومصر والشام" },
  N: { n: "النجوم الزاهرة", a: "ابن تغري بردي (ت 874هـ)", r: "20–872هـ", id: 11988, s: "ملوك مصر والقاهرة" },
  S: { n: "السلوك لمعرفة دول الملوك", c: "السلوك", a: "المقريزي (ت 845هـ)", r: "568–844هـ", id: 6667, s: "مصر الأيوبية والمملوكية" },
  J: { n: "عجائب الآثار", a: "الجبرتي (ت 1237هـ)", r: "1106–1236هـ", id: 11998, s: "مصر العثمانية ومحمد علي" },
};
let fmt; try { fmt = new Intl.DateTimeFormat("en-u-ca-islamic-umalqura-nu-latn", { day: "numeric", month: "numeric", year: "numeric", timeZone: "UTC" }); } catch {}
const raw = (j) => { const p = Object.fromEntries(fmt.formatToParts(new Date((j - 2440587.5) * 864e5)).map((x) => [x.type, parseInt(x.value, 10)])); return { y: p.year ?? p.relatedYear, m: p.month, d: p.day }; };
// يُستعمل ما في المتصفح بعد اختباره بيومين معروفين، وإلا فلا يُعرض شيء
const sure = (() => { try { const a = raw(E.greg2j(2024, 7, 7)), b = raw(E.greg2j(2025, 3, 1)); return a.y === 1446 && a.m === 1 && a.d === 1 && b.y === 1446 && b.m === 9 && b.d === 1; } catch { return false; } })();
/** تاريخ أم القرى ليوم، من 1300 إلى 1500هـ */
export function ummAlQura(j) { if (!sure || j < E.greg2j(1882, 11, 12) || j > E.greg2j(2077, 11, 16)) return null; const r = raw(j); return E.H[r.m - 1] && r.d ? r : null; }

/** نصوص المؤرخين على أول الشهر: [سنة، شهر، يوم الأسبوع، الفرق عن حساب الكتاب، الكتاب، جزء، صفحة] */
export const firsts = (L, y, m) => L.filter((r) => r[0] === y && (!m || r[1] === m));
export const shift = (k) => (k === 0 ? "يوافق حساب الكتاب" : `${k > 0 ? "بعد" : "قبل"} حساب الكتاب ${Math.abs(k) === 1 ? "بيوم" : "بيومين"}`);
export const cite = (k, v, p) => `${BOOKS[k].c ?? BOOKS[k].n} ${v}/${p}`;

/* ---------- في العالم ---------- */
const FM = E.F;
/** يجهّز سجل العالم: j يوم الحادثة، أو منتصف شهرها أو سنتها إن لم يُعرف اليوم */
export const world = (L) => (L.w ??= L.map(([y, m, d, jul, t, k, wiki]) => { const j = (jul ? E.jul2j : E.greg2j)(y, m || 7, d || (m ? 15 : 1)); return { y, m, d, t, k, wiki, j, h: E.j2h(j), when: `${d ? d + " " : ""}${m ? FM[m - 1] + " " : ""}${y}م` }; }).sort((a, b) => a.j - b.j));
export const inYear = (W, y) => W.filter((e) => e.h.y === y);
/** ما وقع في اليوم نفسه من السنة الميلادية */
export const sameDay = (W, g) => W.filter((e) => e.d === g.d && e.m === g.m);
/** أقرب حادثة عالمية إلى يوم، في حدود عدد من السنين */
export const near = (W, j, max = 5) => { let b = null; for (const e of W) if (!b || Math.abs(e.j - j) < Math.abs(b.j - j)) b = e; return b && Math.abs(b.j - j) <= max * 354.4 ? b : null; };
export const link = (e) => `https://en.wikipedia.org/wiki/${encodeURIComponent(e.wiki)}`;

/* ---------- كتاب معاصر محفوظ الحقوق: دليل أجزاء بلا نص ----------
   عناوين الأجزاء وسنوات الحديث منها من فهرس الكتاب. وسنوات الأجزاء 2–8 من قيام الدول، لأن عناوينها بالعهود لا بالسنين */
export const SHAKIR = [[1, 11, "2", "السيرة"], [11, 40, "3", "الخلفاء الراشدون"], [41, 132, "4", "العهد الأموي"], [132, 656, "5 و6", "الدولة العباسية"], [656, 923, "7", "العهد المملوكي"], [923, 1342, "8", "العهد العثماني"],
  [1342, 1409, "13", "وادي النيل: مصر والسودان"], [1342, 1411, "11", "بلاد العراق"], [1342, 1409, "17", "تركيا"], [1342, 1412, "15", "غربي إفريقيا"], [1342, 1411, "19", "القارة الهندية"]];
export const shakir = (y) => SHAKIR.filter(([a, b]) => y >= a && y <= b);
