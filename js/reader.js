// قارئ أجزاء «التاريخ الإسلامي» من نسخة الزائر. الملفات تبقى على جهازه، ويُتذكر لكل سنة آخر صفحة وصل إليها
import { run, lib } from "./book.js";
import { VOL, SIZE, byPages, place } from "./shakir-index.js";

const ORD = ["", "الاول", "الثاني", "الثالث", "الرابع", "الخامس", "السادس", "السابع", "الثامن", "التاسع", "العاشر", "الحادي عشر", "الثاني عشر", "الثالث عشر", "الرابع عشر", "الخامس عشر", "السادس عشر", "السابع عشر", "الثامن عشر", "التاسع عشر"];
/** رقم الجزء من اسم الملف، أو صفر إن لم يظهر فيه */
export function volOf(name) {
  if (/noor-?book/i.test(name.replace(/_/g, "-"))) return [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 11, 13, 14, 15, 16, 17, 18, 19, 21, 22][Number(name.match(/[_-](\d{1,2})\.pdf$/i)?.[1] ?? 1)] ?? 0; // ترقيم «مكتبة نور» يخالف ترقيم الأجزاء بعد التاسع
  const s = name.replace(/[أإآ]/g, "ا").replace(/[٠-٩]/g, (d) => "٠١٢٣٤٥٦٧٨٩".indexOf(d)).replace(/\.pdf$/i, "").replace(/[_\-–:،.]+/g, " ").replace(/\s+/g, " ");
  for (let i = ORD.length - 1; i > 0; i--) if (new RegExp(`(^| )${ORD[i]}( |$)`).test(s) && !(i < 10 && new RegExp(`${ORD[i]} (عشر|و)`).test(s))) return i;
  const m = s.match(/(?:^|\s)(?:ج|جزء|الجزء|vol|part)\s*(\d{1,2})(?!\d)/i) ?? s.match(/^0?(\d{1,2})(?!\d)/) ?? s.match(/ 0?(\d{1,2})$/);
  return m && m[1] >= 1 && m[1] <= 22 ? Number(m[1]) : 0;
}
const pdf = async (f) => { await lib(); window.pdfjsLib.GlobalWorkerOptions.workerSrc = "vendor/pdf.worker.min.js"; return window.pdfjsLib.getDocument({ data: await f.arrayBuffer() }).promise; };
/** يعرف الجزء من حجم الملف، ثم من عدد صفحاته، ثم من اسمه */
export async function detect(f) { if (SIZE[f.size]) return SIZE[f.size]; try { const d = await pdf(f), n = d.numPages; d.destroy(); if (n < 5) return 0; return byPages(n) || volOf(f.name); } catch { return 0; } }
const mem = {}, key = (v) => "sh" + v;
export async function get(v) { if (mem[v]) return mem[v]; try { return (mem[v] = await run("readonly", (s) => s.get(key(v)))); } catch { return null; } }
export async function put(v, f) { mem[v] = f; if (cur.v === v) cur = {}; try { await run("readwrite", (s) => s.put(f, key(v))); return true; } catch { return false; } }
export async function drop(v) { delete mem[v]; if (cur.v === v) cur = {}; try { await run("readwrite", (s) => s.delete(key(v))); } catch {} }

const LS = "tw-sh", all = () => { try { return JSON.parse(localStorage.getItem(LS)) ?? {}; } catch { return {}; } };
/** صفحة البدء: موضع السنة في الفهرس أولًا، فإن لم يوجد فما وصل إليه الزائر في هذه السنة، ثم أقرب سنة قرأها. n عدد صفحات ملفه */
export function startPage(marks, y, v, n) {
  const q = VOL[v]?.n === n ? place(v, y) : null; if (q) return q.p; if (marks?.[y]) return marks[y];
  const k = Object.keys(marks ?? {}).map(Number); return k.length ? marks[k.reduce((a, b) => (Math.abs(b - y) < Math.abs(a - y) ? b : a))] : 1;
}
/** ملف حُفظ في غير جزئه: يُنقل إلى جزئه الصحيح، ويعيد رقمه */
export async function refile(v, n) { const w = byPages(n); if (!w || w === v) return 0; const f = await get(v); if (!(await get(w))) await put(w, f); await drop(v); return w; }
export const marks = (v) => all()[v] ?? {};
export function mark(v, y, p) { try { const a = all(); (a[v] ??= {})[y] = p; localStorage.setItem(LS, JSON.stringify(a)); } catch {} }

let cur = {}, task = null;
export async function open(v) {
  if (cur.v === v) return cur.doc.numPages;
  const doc = await pdf(await get(v)); cur = { v, doc }; return cur.doc.numPages;
}
export async function draw(canvas, p) {
  task?.cancel(); const g = await cur.doc.getPage(p), b = g.getViewport({ scale: 1 }), v = g.getViewport({ scale: Math.min(3, 1500 / b.width) });
  const c = document.createElement("canvas"); c.width = v.width; c.height = v.height; task = g.render({ canvasContext: c.getContext("2d"), viewport: v });
  try { await task.promise; } catch (e) { if (e?.name === "RenderingCancelledException") return false; throw e; }
  canvas.width = c.width; canvas.height = c.height; canvas.getContext("2d").drawImage(c, 0, 0); return true;
}
