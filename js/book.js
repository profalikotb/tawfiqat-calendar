// يعرض صفحة من نسخة الكتاب التي يملكها المستخدم. الملف يبقى على جهازه ولا يُرفع.
const db = () => new Promise((ok, no) => { const r = indexedDB.open("tawfiqat", 1); r.onupgradeneeded = () => r.result.createObjectStore("f"); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
export const run = async (mode, fn) => { const d = await db(); return new Promise((ok, no) => { const t = d.transaction("f", mode), q = fn(t.objectStore("f")); t.oncomplete = () => ok(q.result); t.onerror = () => no(t.error); }); };
let doc = null, file = null;
export const lib = () => (window.pdfjsLib ? Promise.resolve() : new Promise((ok, no) => { const s = document.createElement("script"); s.src = "vendor/pdf.min.js"; s.onload = ok; s.onerror = () => no(new Error("تعذر تحميل قارئ PDF.")); document.head.append(s); }));
export const has = async () => { if (file) return true; try { file = await run("readonly", (s) => s.get("book")); } catch {} return !!file; };
export async function use(f) { file = f; doc = null; try { await run("readwrite", (s) => s.put(f, "book")); } catch {} }
export async function forget() { file = doc = null; try { await run("readwrite", (s) => s.delete("book")); } catch {} }
// ورقتا 1508 و1509 متبادلتان في النسخة المصورة
export const pdfPage = (p) => ({ 1508: 1509, 1509: 1508 })[p] ?? p;
export async function draw(canvas, page) {
  await lib(); window.pdfjsLib.GlobalWorkerOptions.workerSrc = "vendor/pdf.worker.min.js";
  doc ??= await window.pdfjsLib.getDocument({ data: await file.arrayBuffer() }).promise;
  if (page > doc.numPages) throw new Error(`الملف فيه ${doc.numPages} صفحة فقط. اختر نسخة الكتاب الكاملة.`);
  const p = await doc.getPage(pdfPage(page)), v = p.getViewport({ scale: 2.4 }); canvas.width = v.width; canvas.height = v.height;
  await p.render({ canvasContext: canvas.getContext("2d"), viewport: v }).promise;
}
