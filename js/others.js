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
