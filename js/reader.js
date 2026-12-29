// قارئ أجزاء «التاريخ الإسلامي» من نسخة الزائر. الملفات تبقى على جهازه، ويُتذكر لكل سنة آخر صفحة وصل إليها
import { run, lib } from "./book.js";

const ORD = ["", "الاول", "الثاني", "الثالث", "الرابع", "الخامس", "السادس", "السابع", "الثامن", "التاسع", "العاشر", "الحادي عشر", "الثاني عشر", "الثالث عشر", "الرابع عشر", "الخامس عشر", "السادس عشر", "السابع عشر", "الثامن عشر", "التاسع عشر"];
/** رقم الجزء من اسم الملف، أو صفر إن لم يظهر فيه */
export function volOf(name) {
  const s = name.replace(/[أإآ]/g, "ا").replace(/[٠-٩]/g, (d) => "٠١٢٣٤٥٦٧٨٩".indexOf(d)).replace(/\.pdf$/i, "").replace(/[_\-–:،.]+/g, " ").replace(/\s+/g, " ");
  for (let i = ORD.length - 1; i > 0; i--) if (new RegExp(`(^| )${ORD[i]}( |$)`).test(s) && !(i < 10 && new RegExp(`${ORD[i]} (عشر|و)`).test(s))) return i;
  const m = s.match(/(?:^|\s)(?:ج|جزء|الجزء|vol|part)\s*(\d{1,2})(?!\d)/i) ?? s.match(/^0?(\d{1,2})(?!\d)/) ?? s.match(/ 0?(\d{1,2})$/);
  return m && m[1] >= 1 && m[1] <= 22 ? Number(m[1]) : 0;
}
const mem = {}, key = (v) => "sh" + v;
export async function get(v) { if (mem[v]) return mem[v]; try { return (mem[v] = await run("readonly", (s) => s.get(key(v)))); } catch { return null; } }
export async function put(v, f) { mem[v] = f; if (cur.v === v) cur = {}; try { await run("readwrite", (s) => s.put(f, key(v))); return true; } catch { return false; } }
export async function drop(v) { delete mem[v]; if (cur.v === v) cur = {}; try { await run("readwrite", (s) => s.delete(key(v))); } catch {} }

const LS = "tw-sh", all = () => { try { return JSON.parse(localStorage.getItem(LS)) ?? {}; } catch { return {}; } };
/** الصفحة التي يُفتح عليها الجزء: صفحة السنة نفسها، وإلا أقرب سنة قُرئت قبلها أو بعدها، وإلا الأولى */
export function startPage(marks, y) { const k = Object.keys(marks ?? {}).map(Number); if (!k.length) return 1; return marks[k.reduce((a, b) => (Math.abs(b - y) < Math.abs(a - y) ? b : a))]; }
export const marks = (v) => all()[v] ?? {};
export function mark(v, y, p) { try { const a = all(); (a[v] ??= {})[y] = p; localStorage.setItem(LS, JSON.stringify(a)); } catch {} }

let cur = {}, task = null;
export async function open(v) {
  if (cur.v === v) return cur.doc.numPages;
  await lib(); window.pdfjsLib.GlobalWorkerOptions.workerSrc = "vendor/pdf.worker.min.js";
  const f = await get(v); cur = { v, doc: await window.pdfjsLib.getDocument({ data: await f.arrayBuffer() }).promise }; return cur.doc.numPages;
}
export async function draw(canvas, p) {
  task?.cancel(); const g = await cur.doc.getPage(p), b = g.getViewport({ scale: 1 }), v = g.getViewport({ scale: Math.min(3, 1500 / b.width) });
  const c = document.createElement("canvas"); c.width = v.width; c.height = v.height; task = g.render({ canvasContext: c.getContext("2d"), viewport: v });
  try { await task.promise; } catch (e) { if (e?.name === "RenderingCancelledException") return false; throw e; }
  canvas.width = c.width; canvas.height = c.height; canvas.getContext("2d").drawImage(c, 0, 0); return true;
}
