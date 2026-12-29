import * as E from "./engine.js";
import * as X from "./export.js";
import * as B from "./book.js";
import * as T from "./today.js";
import * as O from "./others.js";
import * as Rd from "./reader.js";
import { VOL, place } from "./shakir-index.js";

const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
const nf = (n) => Number(n).toLocaleString("en-US");
const mem = { get(k, d) { try { return JSON.parse(localStorage.getItem("tw-" + k)) ?? d; } catch { return d; } }, set(k, v) { try { localStorage.setItem("tw-" + k, JSON.stringify(v)); } catch {} } };
const framed = window.self !== window.top; // داخل إطار: لا طباعة ولا تنزيل ولا مشاركة
let tt; const toast = (s) => { const t = $("#toast"); t.textContent = s; t.classList.add("on"); clearTimeout(tt); tt = setTimeout(() => t.classList.remove("on"), 2600); };
const copy = async (s) => { try { await navigator.clipboard.writeText(s); toast("نُسخ"); } catch { toast("المتصفح منع النسخ. حدد النص وانسخه يدويًا."); } };
const D = {}, wait = {};
const load = (k) => (wait[k] ??= fetch(`data/${k}.json`).then((r) => { if (!r.ok) throw new Error(r.status); return r.json(); }).then((d) => (D[k] = d)).catch((e) => { delete wait[k]; throw e; }));
const need = async (box, keys, fn) => { try { await Promise.all(keys.map(load)); fn(); } catch (e) { console.error(e); box.innerHTML = `<p class="err">تعذر تحميل بيانات الكتاب. تحقق من الاتصال ثم أعد المحاولة.</p><p><button class="b" data-retry>أعد المحاولة</button></p>`; } };

/* ---------- بيانات الكتاب ---------- */
const FIELD = { w: "يوم الأسبوع", c: "التاريخ القبطي", f: "التاريخ الإفرنكي", m: "اسم الشهر" };
const revs = () => (D.revMap ??= D["extraction-review"].reduce((m, r) => (m.set(`${r.y}/${r.m}`, [...(m.get(`${r.y}/${r.m}`) || []), r]), m), new Map()));
const pageOf = (y, m = 1) => { const r = D["calendar-data"][y - 1]; let k = 0; (r.s || []).forEach((s, i) => { if (m >= s) k = i + 1; }); return r.p[k]; };
const printed = (r, k) => { const v = r[k === "e" ? "expected" : "printed"]; if (v === null || (Array.isArray(v) && v[0] === null && r.field !== "f")) return "بياض"; if (r.field === "w") return E.W[v]; if (r.field === "m") return E.H[v - 1]; const M = r.field === "c" ? E.C : E.F; return `${v[0] ?? "بلا رقم"} ${M[v[1] - 1]}`; };
const revText = (r) => r.kind === "unclear" ? `${r.note}. حُسم من بقية الصف: ${printed(r, "e")}.` : r.kind === "missing" ? `${FIELD[r.field]} ساقط من الكتاب في هذا الصف. والمحسوب من بقية الصف: ${printed(r, "e")}.` : `${FIELD[r.field]} في الكتاب «${printed(r)}»، والصواب من بقية الصف ومن الشهر التالي «${printed(r, "e")}».`;

/* ---------- الأقسام ---------- */
const TABS = [["convert", "المحوّل"], ["year", "تقويم السنة"], ["events", "الحوادث"], ["timeline", "الخط الزمني"], ["tools", "أدوات الباحث"], ["nile", "فيضان النيل"], ["sources", "الكتاب والتوثيق"]];
$("#nav").innerHTML = TABS.map(([k, n]) => `<a href="#${k}">${n}</a>`).join("");
const drawn = {};
function route() {
  const h = location.hash.slice(1), k = TABS.some((t) => t[0] === h) ? h : "convert";
  for (const [t] of TABS) $("#v-" + t).hidden = t !== k;
  $$("#nav a").forEach((a) => { const on = a.hash === "#" + k; on ? a.setAttribute("aria-current", "page") : a.removeAttribute("aria-current"); if (on) a.scrollIntoView({ inline: "center", block: "nearest" }); });
  if (!drawn[k]) { drawn[k] = true; V[k](); } else if (k === "nile") nileDraw?.();
  scrollTo(0, 0);
}
const go = (k) => { if (location.hash === "#" + k) route(); else location.hash = k; };
addEventListener("hashchange", route);

const monthSel = (id, cal, v, any) => `<select id="${id}">${any ? `<option value="">كل السنة</option>` : ""}${E.MON[cal].map((n, i) => `<option value="${i + 1}"${i + 1 === v ? " selected" : ""}>${n}</option>`).join("")}</select>`;
const int = (el) => { const s = E.digits(el.value).trim(); return s === "" ? null : /^\d+$/.test(s) ? Number(s) : NaN; };

/* ---------- المحوّل ---------- */
let S = mem.get("last", { cal: "h", y: 1, m: 1, d: 1 }), cur = null;
const V = {};
V.convert = () => {
  const el = $("#v-convert");
  el.innerHTML = `<div id="td"></div><h1>حوّل تاريخًا</h1>
  <form class="conv noprint" id="cf"><div class="big"><input id="ct" autocomplete="off" enterkeyhint="search" placeholder="12 ربيع الأول سنة 11 هجرية" aria-label="اكتب التاريخ بالعربية أو بالأرقام"><button class="b p">حوّل</button></div>
    <div class="row" role="radiogroup" aria-label="تقويم الإدخال" id="cc">${["h", "f", "c", "j", "g"].map((k) => `<button type="button" class="b" role="radio" data-cal="${k}">${E.CAL[k]}</button>`).join("")}</div>
    <div class="dmy" id="dmy"></div><p class="mute">اترك اليوم فارغًا لتحويل شهر كامل، أو اختر «كل السنة». «إفرنكي» هو تاريخ الكتاب: يولياني حتى شعبان 990هـ، ثم غريغوري.</p></form>
  <p class="err" id="ce" role="alert" hidden></p><div id="cr" style="display:grid;gap:18px"></div><div id="ch" class="noprint" style="display:grid;gap:14px"></div>`;
  $("#cf").onsubmit = (e) => { e.preventDefault(); const t = $("#ct").value.trim(); if (t) { const p = E.parse(t, S.cal); if (p.err) return fail(p.err); set(p, true); $("#ct").value = ""; } else show(true); };
  $("#cc").onclick = (e) => { const k = e.target.dataset?.cal; if (!k) return; const r = cur && !cur.err ? E.from(k, cur.a) : { y: S.y, m: 1, d: 1 }; set({ cal: k, y: r.y, m: S.m ? r.m : null, d: S.d ? r.d : null }); };
  need($("#cr"), ["calendar-data", "extraction-review"], () => set(S)); hist();
  load("world-events").then(() => today()).catch(() => {});
  load("historical-events").then(() => { today(); cur && dayEvents(); }).catch(() => $("#td").remove());
};
const fail = (m) => { const e = $("#ce"); e.textContent = m; e.hidden = false; };
function set(p, keep) {
  S = { cal: p.cal, y: p.y, m: p.m, d: p.d };
  $$("#cc .b").forEach((b) => b.setAttribute("aria-checked", b.dataset.cal === S.cal));
  $("#dmy").innerHTML = `<label>اليوم<input id="cd" inputmode="numeric" value="${esc(S.d ?? "")}"></label><label>الشهر${monthSel("cm", S.cal, S.m, true)}</label><label>السنة<input id="cy" inputmode="numeric" value="${esc(S.y)}"></label>`;
  $("#dmy").oninput = () => { S.d = int($("#cd")); S.m = Number($("#cm").value) || null; S.y = int($("#cy")); if (!S.m) S.d = null; show(); };
  show(keep);
}
function show(keep) {
  $("#ce").hidden = true; cur = null;
  if (S.y === null) { $("#cr").innerHTML = ""; return; }
  const r = E.span({ ...S }); if (r.err) { $("#cr").innerHTML = ""; return fail(r.err); }
  cur = r; mem.set("last", S);
  if (keep) { const k = label(); mem.set("hist", [{ ...S, k }, ...mem.get("hist", []).filter((h) => h.k !== k)].slice(0, 12)); hist(); }
  const one = r.unit === "day", T = (c) => { const a = E.from(c, r.a), b = E.from(c, r.b); if (one) return E.fmt(c, a); return r.unit === "year" && c === S.cal ? `سنة ${a.y} ${E.SUF[c]}` : `من ${E.fmt(c, a)}<br>إلى ${E.fmt(c, b)}`; };
  const h = E.j2h(r.a), bk = E.inBook(r.a) && E.inBook(r.b), julian = r.a < E.SWITCH, R = bk ? revs().get(`${h.y}/${h.m}`) || [] : [], fav = mem.get("fav", []).some((f) => f.k === label());
  $("#cr").innerHTML = `<div class="res"><div class="h"><span>الهجري</span><b>${T("h")}</b></div><div class="f"><span>${bk ? "الإفرنكي كما في الكتاب" : "الميلادي"} (${julian ? "يولياني" : "غريغوري"})</span><b>${T("f")}</b></div><div class="c"><span>القبطي</span><b>${T("c")}</b></div><div class="j"><span>${julian ? "الغريغوري الممتد إلى الماضي" : "اليولياني"}</span><b>${T(julian ? "g" : "j")}</b></div></div>
  <dl class="facts"><div><dt>يوم الأسبوع</dt><dd>${one ? E.W[E.wd(r.a)] : `من ${E.W[E.wd(r.a)]} إلى ${E.W[E.wd(r.b)]}`}</dd></div><div><dt>صفحة الكتاب</dt><dd>${bk ? `ص ${pageOf(h.y, h.m)}` : "خارج الكتاب"}</dd></div><div><dt>طريقة الحساب</dt><dd>${!bk ? "حساب رياضي" : h.d === 1 ? "أول الشهر من الجدول" : `أول الشهر من الجدول + ${h.d - 1} يوم`}</dd></div><div><dt>التحقق</dt><dd>${!bk ? "بلا شاهد" : R.length ? "في الصف خطأ مطبعي" : "الشواهد الثلاثة متفقة"}</dd></div></dl>
  ${bk ? "" : `<p class="note w">تاريخ محسوب رياضيًا وليس مستخرجًا من الكتاب. جداول الكتاب من 1 إلى 1500هـ.</p>`}
  ${one || r.unit === "month" ? R.map((x) => `<p class="note w">${esc(revText(x))}</p>`).join("") : ""}
  <div class="row noprint">${one ? `<button class="b" data-do="prev">اليوم السابق</button><button class="b" data-do="next">اليوم التالي</button>` : ""}<button class="b" data-do="year">تقويم سنة ${h.y}هـ</button>${bk ? `<button class="b" data-page="${pageOf(h.y, h.m)}">صفحة الكتاب</button>` : ""}<button class="b" data-do="copy">نسخ</button>${framed ? "" : `<button class="b" data-do="share">مشاركة</button><button class="b" data-do="print">طباعة</button>`}<button class="b" data-do="fav" aria-pressed="${fav}">${fav ? "في المفضلة" : "حفظ في المفضلة"}</button></div>
  <p class="mute">الكتاب تقويم حسابي ثابت. قد يختلف عن رؤية الهلال الفعلية بيوم أو يومين، فعوّل على يوم الأسبوع المذكور في المصدر.</p><div id="cot"></div><div id="cev"></div>`;
  dayEvents(); others(r, h);
}
// شواهد من خارج الكتاب على اليوم أو الشهر المحوَّل
function others(r, h) {
  if (r.unit === "year") return;
  const draw = () => {
    const el = $("#cot"); if (!el || cur !== r) return; const out = [], one = r.unit === "day", q = one && O.ummAlQura(r.a);
    if (q) out.push(`<p>تقويم أم القرى: <b>${E.fmt("h", q)}</b>${q.d === h.d && q.m === h.m ? "، ويوافق حساب الكتاب" : ""}.</p>`);
    for (const [y, m, w, k, b, v, p] of O.firsts(D["month-firsts"] ?? [], h.y, h.m)) out.push(`<p>${O.BOOKS[b].a.split(" (")[0]}: أول ${E.H[m - 1]} ${y}هـ <b>${E.W[w]}</b>، ${O.shift(k)}.${k && one ? ` فيكون ${h.d} ${E.H[m - 1]} على قوله ${E.W[E.wd(r.a + k)]} ${E.fmt("f", E.j2f(r.a + k))}.` : ""} <span class="mute">${O.cite(b, v, p)}</span></p>`);
    const wd = D["world-events"] ? O.inYear(O.world(D["world-events"]), h.y).filter((x) => !one || !x.d || x.j !== r.a) : [], hit = one && D["world-events"] ? O.world(D["world-events"]).filter((x) => x.d && x.j === r.a) : [];
    const wn = [...hit.map((x) => `<p><b>في هذا اليوم في العالم:</b> <a href="${O.link(x)}" target="_blank" rel="noopener">${esc(x.t)}</a></p>`), ...wd.slice(0, 3).map((x) => `<p><a href="${O.link(x)}" target="_blank" rel="noopener">${esc(x.t)}</a> <span class="mute">${x.when}</span></p>`)];
    el.innerHTML = (wn.length ? `<div class="note" style="margin-bottom:10px"><h3>في العالم سنة ${h.y}هـ</h3>${wn.join("")}</div>` : "") + (out.length ? `<div class="note"><h3>في مصادر أخرى</h3>${out.join("")}</div>` : "");
  };
  draw(); load("month-firsts").then(draw).catch(() => {}); load("world-events").then(draw).catch(() => {});
}
const label = () => (S.m ? `${S.d ? S.d + " " : ""}${E.MON[S.cal][S.m - 1]} ${S.y}` : `سنة ${S.y}`) + ` ${E.SUF[S.cal]}${"jg".includes(S.cal) ? ` (${E.CAL[S.cal]})` : ""}`;
const summary = () => { const p = (c) => (cur.a === cur.b ? E.fmt(c, E.from(c, cur.a)) : `${E.fmt(c, E.from(c, cur.a))} – ${E.fmt(c, E.from(c, cur.b))}`), h = E.j2h(cur.a), jl = cur.a < E.SWITCH, bk = E.inBook(cur.a) && E.inBook(cur.b); return [`${E.W[E.wd(cur.a)]}، ${p("h")}`, `الميلادي (${jl ? "يولياني" : "غريغوري"}): ${p("f")}`, `القبطي: ${p("c")}`, `${jl ? "الغريغوري الممتد" : "اليولياني"}: ${p(jl ? "g" : "j")}`, bk ? `المرجع: التوفيقات الإلهامية، ص ${pageOf(h.y, h.m)}` : "تاريخ محسوب رياضيًا وليس مستخرجًا من الكتاب"].join("\n"); };
function hist() {
  const li = (a, t) => a.length ? `<div><h3>${t}</h3><div class="row">${a.map((h, i) => `<button class="b" data-h="${t === "المفضلة" ? "fav" : "hist"}" data-i="${i}">${esc(h.k)}</button>`).join("")}<button class="lk" data-clear="${t === "المفضلة" ? "fav" : "hist"}">مسح</button></div></div>` : "";
  $("#ch").innerHTML = li(mem.get("fav", []), "المفضلة") + li(mem.get("hist", []), "آخر ما حوّلت");
}
function dayEvents() {
  const el = $("#cev"); if (!el || !cur || !D["historical-events"]) return;
  const a = E.j2h(cur.a), b = E.j2h(cur.b); if (b.y - a.y > 2) return;
  const L = D["historical-events"].filter((e) => e.y >= a.y && e.y <= b.y), same = cur.unit === "year" ? [] : L.filter((e) => e.m === a.m && e.y === a.y && (cur.unit !== "day" || !e.d || e.d === a.d));
  if (same.length) el.innerHTML = `<h2>${cur.unit === "day" ? "في هذا اليوم أو شهره" : "في هذا الشهر"}</h2>${evList(same)}`;
  else if (L.length) el.innerHTML = `<h2>من حوادث سنة ${a.y}هـ</h2>${evList(L.slice(0, 3))}${L.length > 3 ? `<p><button class="b noprint" data-do="year">كل حوادث السنة (${L.length})</button></p>` : ""}`;
}
$("#v-convert").addEventListener("click", (e) => {
  const t = e.target.closest("button"); if (!t) return; const k = t.dataset.do;
  if (t.dataset.h) return set(mem.get(t.dataset.h, [])[t.dataset.i]);
  if (t.dataset.clear) { mem.set(t.dataset.clear, []); return hist(); }
  if (!k || !cur) return;
  if (k === "prev" || k === "next") { const o = E.from(S.cal, cur.a + (k === "next" ? 1 : -1)); if (o.y > 0) set({ cal: S.cal, ...o }); }
  if (k === "year") openYear(E.j2h(cur.a).y); if (k === "copy") copy(summary()); if (k === "print") print();
  if (k === "share") navigator.share ? navigator.share({ title: "التوفيقات الإلهامية", text: summary() }).catch(() => {}) : copy(summary());
  if (k === "fav") { const l = label(), f = mem.get("fav", []); mem.set("fav", f.some((x) => x.k === l) ? f.filter((x) => x.k !== l) : [{ ...S, k: l }, ...f].slice(0, 40)); show(); hist(); }
});

/* ---------- في مثل هذا اليوم ----------
   ثلاثة أوضاع: d اليوم أو تاريخ يختاره الزائر، b يوم ميلاده، t عبر الزمن. تُرسم أجزاء المشهد منفصلة كي لا ينقطع سحب الشريط */
const now = () => { const d = new Date(); return E.greg2j(d.getFullYear(), d.getMonth() + 1, d.getDate()); };
const cnt = (n, [one, two, few, many, hun]) => { const r = n % 100; return n === 1 ? one : n === 2 ? two : `${nf(n)} ${r >= 3 && r <= 10 ? few : r > 10 ? many : hun}`; };
const YR = { h: ["سنة هجرية", "سنتين هجريتين", "سنوات هجرية", "سنة هجرية", "سنة هجرية"], g: ["سنة ميلادية", "سنتين ميلاديتين", "سنوات ميلادية", "سنة ميلادية", "سنة ميلادية"] }, DY = ["يوم", "يومين", "أيام", "يومًا", "يوم"], MO = ["شهر", "شهرين", "أشهر", "شهرًا", "شهر"];
let TD = { mode: "d", off: 0, i: 0, y: 0, adj: mem.get("adj", 0), day: now(), birth: mem.get("birth", null), pn: false, dir: "" };
const birthJ = () => { const b = TD.birth, r = b && E.toJ(b.cal, b.y, b.m, b.d); return r && !r.err ? r.j : null; };
function today() {
  const el = $("#td"), L = D["historical-events"]; if (!el || !L) return;
  const M = TD.mode, bj = birthJ(), ask = M === "b" && (bj === null || TD.pn), close = M === "d" && Math.abs(TD.off) < 45;
  // تعديل الهلال يخص الأيام القريبة وحدها. المطابقة الهجرية تتبعه، والميلادية تتبع اليوم نفسه
  let j = M === "b" ? bj ?? TD.day : TD.day + TD.off, hj = j + (close ? TD.adj : 0), R, all = 0, near = 0, A;
  if (M === "t") {
    const Z = (TD.line ??= T.line(L)); TD.i = Math.max(0, Math.min(Z.length - 1, TD.i)); const e = Z[TD.i];
    R = Z.map((e) => ({ e, by: "h" })); j = hj = E.h2j(e.y, e.m, e.d); A = T.era(e.y);
  } else {
    const h = E.j2h(hj), f = E.j2f(j);
    R = [...T.matches(L, hj).filter((x) => x.by === "h"), ...T.matches(L, j).filter((x) => x.e.g.m === f.m && x.e.g.d === f.d && !(x.e.m === h.m && x.e.d === h.d)).map((x) => ({ ...x, by: "f" }))]; TD.list = R.map((x) => x.e); all = R.length;
    if (M === "d" && !close) R.sort((x, y) => (y.e.y === h.y) - (x.e.y === h.y)); // من حوادث السنة المختارة نفسها أولًا
    R = R.filter((x) => x.e.h); if (!R.length) { const p = T.pick(L, hj); R = p.list; near = p.off; }
    if (!R.length) return el.remove();
    TD.i = ((TD.i % R.length) + R.length) % R.length;
  }
  const h = E.j2h(hj), g = E.j2f(j), { e, by } = (TD.item = R[TD.i]), who = TD.birth?.name;
  const title = M === "t" ? A.n : M === "b" ? (who ? `في مثل يوم ميلاد ${who}` : "في مثل يوم ميلادك") : ({ 0: "في مثل هذا اليوم", 1: "في مثل يوم غد", "-1": "في مثل يوم أمس" })[TD.off] ?? "في مثل يوم";
  const n = M === "t" ? E.j2h(TD.day + TD.adj).y - e.y : by === "h" ? h.y - e.y : g.y - e.g.y, span = cnt(Math.abs(n), YR[by === "h" ? "h" : "g"]), ref = M === "b" ? (who ? `ميلاد ${esc(who)}` : "ميلادك") : "هذا التاريخ";
  const ago = n === 0 ? "في السنة نفسها" : M === "t" || close ? `منذ ${span}` : n > 0 ? `قبل ${ref} بـ${/^\d/.test(span) ? " " : ""}${span}` : `بعد ${ref} بـ${/^\d/.test(span) ? " " : ""}${span}`;
  const dm = by === "h" ? `${h.d} ${E.H[h.m - 1]}` : `${g.d} ${E.F[g.m - 1]}`;
  TD.card = { d: h.d, item: TD.item, a: A, title: M === "t" ? "من حوادث التاريخ" : title, sub: M === "b" ? E.fmt("f", g) : `${h.d} ${E.H[h.m - 1]}${M === "t" ? ` ${h.y}هـ` : ""}` };
  TD.text = `${TD.card.title}، ${evDate(e)} (${E.fmt("f", e.g)}): ${e.h}.\nالمرجع: التوفيقات الإلهامية، ص ${e.p}`;
  if (!$(".tx", el)) {
    el.className = "td"; el.setAttribute("role", "region"); el.setAttribute("aria-label", "في مثل هذا اليوم");
    el.innerHTML = `<div class="sc" style="display:contents"></div><div class="tx"><div class="md" role="group" aria-label="طريقة العرض">${[["d", "اليوم"], ["b", "يوم ميلادي"], ["t", "عبر الزمن"]].map(([k, t]) => `<button data-td="m${k}">${t}</button>`).join("")}</div>${["hd", "pn", "sl", "ev", "bk", "ct"].map((k) => `<div class="part" id="td-${k}"></div>`).join("")}<div id="tda" hidden></div></div>`;
  }
  el.dataset.dir = TD.dir; $$(".md button", el).forEach((b) => b.setAttribute("aria-pressed", b.dataset.td === "m" + M));
  const put = (k, html) => { const b = k === "sc" ? $(".sc", el) : $("#td-" + k); if (b._h !== html) { b._h = html; b.innerHTML = html; } }, sm = innerWidth < 700;
  put("sc", T.scene(h.d, sm ? 620 : 1200, sm ? 900 : 640, A, !sm) + (sm ? T.moon(h.d, A) : ""));
  put("hd", ask ? `<p class="ti">يوم ميلادك في التاريخ</p>` : `<p class="ti">${esc(title)}</p><p class="dt"><b>${h.d} ${E.H[h.m - 1]} ${h.y}هـ</b><span>${E.W[E.wd(j)]} ${E.fmt("f", g)}، ${E.fmt("c", E.j2c(j))}</span></p>`);
  put("pn", ask || (M === "d" && TD.pn) ? panel(M, j) : "");
  put("sl", M === "t" ? `<div class="sl"><input type="range" id="tds" min="1" max="1310" aria-label="السنة الهجرية"><span><i>1هـ</i><i>اسحب لتنتقل بين السنين</i><i>1310هـ</i></span></div>` : "");
  const rg = $("#tds"); if (rg) { if (!TD.hold) rg.value = e.y; rg.setAttribute("aria-valuetext", `سنة ${e.y} هجرية، ${A.n}`); }
  put("ev", ask ? "" : `<div class="hl" aria-live="polite">${M === "t" ? "" : `<p class="yr2">${near ? `أقرب حادثة: ${e.d} ${E.H[e.m - 1]}، ` : ""}سنة ${e.y}هـ / ${e.g.y}م</p>`}<h2>${esc(e.h)}</h2><p class="ag">${ago}${near || M === "t" ? "" : `، يوافق ${dm}`}</p>${meanwhile(M, g, e, bj)}</div>${M === "b" ? age(bj) : ""}`);
  put("bk", ask ? "" : `<details><summary>نص الكتاب</summary><p class="bk">${esc(e.t)}</p><p class="sm">${e.v ? "روجع على الصورة." : "النص قراءة آلية قد تخطئ في كلمات، والعنوان صياغة حديثة له."} <button data-page="${e.p}">ص ${e.p}</button> <button data-oy="${e.y}">سنة ${e.y}هـ في كتب أخرى</button></p></details>`);
  const step = R.length > 1 ? `<button data-td="i-" aria-label="الحادثة السابقة">‹</button><span class="num">${TD.i + 1} من ${R.length}</span><button data-td="i+" aria-label="الحادثة التالية">›</button>` : "";
  const nav = M === "d" ? `<button data-td="d-">${TD.off ? "اليوم السابق" : "أمس"}</button>${TD.off ? `<button data-td="d0">عودة إلى اليوم</button>` : ""}<button data-td="d+">${TD.off ? "اليوم التالي" : "غدًا"}</button><button data-td="pick" aria-expanded="${TD.pn}">تاريخ آخر</button>` : M === "b" ? `<button data-td="pick">تغيير التاريخ</button>` : "";
  const alt = [-1, 1].map((k) => { const a = TD.adj + k, x = E.j2h(j + a); return Math.abs(a) > 2 ? "" : ` <button data-td="a${k < 0 ? "-" : "+"}">${x.d} ${E.H[x.m - 1]}</button>`; }).join(" أو");
  put("ct", ask ? "" : `<div class="ct">${step}${nav}<button class="g" data-td="${framed ? "copy" : "img"}">${framed ? "نسخ" : "شارك بطاقة"}</button>${all > R.length && !near ? `<button data-td="all">كل حوادث اليوم (${all})</button>` : ""}</div>${close ? `<p class="sm">إن خالف هلال بلدك، فاختر تاريخ ${TD.off ? "هذا اليوم" : "اليوم"}:${alt}${TD.adj ? ` <button data-td="a0">حساب الكتاب</button>` : ""}${(() => { const q = O.ummAlQura(j); return q ? `<br>في تقويم أم القرى: ${q.d} ${E.H[q.m - 1]}.` : ""; })()}</p>` : ""}`);
  $("#tda").hidden = true;
}
// سطر «وفي العالم»: اليوم نفسه من السنة، أو الأقرب زمنًا إلى الحادثة المعروضة
function meanwhile(M, g, e, bj) {
  if (!D["world-events"]) return ""; const W = O.world(D["world-events"]), a = (x) => `<a href="${O.link(x)}" target="_blank" rel="noopener">${esc(x.t)}</a>`, out = [];
  if (M !== "t") { const s = O.sameDay(W, g); if (s.length) out.push(`<b>وفي ${g.d} ${E.F[g.m - 1]} في العالم:</b> ${s.map((x) => `${a(x)} (${x.y}م)`).join("، ")}`); }
  if (M === "b") { const y = W.filter((x) => x.y === g.y && !(x.d === g.d && x.m === g.m)); if (y.length) out.push(`<b>وفي سنة الميلاد:</b> ${y.map((x) => `${a(x)} (${x.when})`).join("، ")}`); }
  if (M === "t" || !out.length) { const x = O.near(W, E.h2j(e.y, e.m, e.d), 60); if (x) { const n = x.h.y - e.y; out.push(`<b>${M === "t" ? "وفي العالم" : "وفي العالم زمن هذه الحادثة"}${n === 0 ? " في السنة نفسها" : ` ${n > 0 ? "بعدها" : "قبلها"} بـ${Math.abs(n) > 2 ? " " : ""}${cnt(Math.abs(n), ["سنة", "سنتين", "سنوات", "سنة", "سنة"])}`}:</b> ${a(x)} (${x.when})`); } }
  return out.map((x) => `<p class="wl">${x}</p>`).join("");
}
const panel = (M, j) => {
  const b = TD.birth, v = M === "b" ? b ?? { cal: "g", y: "", m: null, d: "" } : { cal: "g", ...E.j2greg(j) }, sel = (c) => E.MON[c].map((n, i) => `<option value="${i + 1}"${i + 1 === v.m ? " selected" : ""}>${n}</option>`).join("");
  return `<form class="pn" id="tdf" novalidate><div class="dmy"><label>اليوم<input name="d" inputmode="numeric" maxlength="2" value="${v.d}"></label><label>الشهر<select name="m">${v.m ? "" : `<option value="">اختر</option>`}${sel(v.cal)}</select></label><label>السنة<input name="y" inputmode="numeric" maxlength="4" value="${v.y}"></label></div>
  <label>التقويم<select name="cal"><option value="g">ميلادي</option><option value="h"${v.cal === "h" ? " selected" : ""}>هجري</option></select></label>${M === "b" ? `<label>الاسم على البطاقة، إن أردت<input name="name" maxlength="40" autocomplete="off" value="${esc(b?.name ?? "")}"></label>` : ""}
  <p class="err" role="alert" hidden></p><div class="ct"><button class="g">${M === "b" ? "أرني ذلك اليوم" : "اذهب إلى هذا اليوم"}</button>${M === "d" || b ? `<button type="button" data-td="shut">إلغاء</button>` : ""}${M === "b" && b ? `<button type="button" data-td="wipe">احذف بياناتي</button>` : ""}</div>${M === "b" ? `<p class="sm">يُحفظ التاريخ والاسم على جهازك وحده.</p>` : ""}</form>`;
};
function age(bj) {
  const t = TD.day, dual = (s) => s.replace("سنتين هجريتين", "سنتان هجريتان").replace("سنتين ميلاديتين", "سنتان ميلاديتان").replace("شهرين", "شهران").replace("يومين", "يومان");
  const say = (c) => { const x = E.diff(c, bj, t), p = [x.y && cnt(x.y, YR[c]), x.m && cnt(x.m, MO), !x.y && x.d && cnt(x.d, DY)].filter(Boolean); return dual(p.join(" و")); };
  const b = E.j2h(bj); let y = E.j2h(t).y, n; do n = E.h2j(y, b.m, Math.min(b.d, E.hLen(y++, b.m))); while (n < t);
  return `<p class="ag">${bj === t ? "" : `العمر اليوم: ${say("g")}. وبالهجري: ${say("h")}.<br>`}ذكرى الميلاد الهجرية القادمة: ${E.W[E.wd(n)]} ${E.fmt("g", E.j2greg(n))}${n === t ? "، وهي اليوم" : `، بعد ${cnt(n - t, DY)}`}.</p><p class="sm">الهجري وشكل القمر محسوبان، وقد يخالفان الرؤية بيوم أو يومين.</p>`;
}
const move = (n) => { TD.dir = n > 0 ? "n" : "p"; if (TD.mode === "d") { TD.off += n; TD.i = 0; } else TD.i += n; TD.pn = false; today(); };
document.addEventListener("submit", (ev) => {
  if (ev.target.id !== "tdf") return; ev.preventDefault();
  const f = ev.target.elements, cal = f.cal.value, y = int(f.y), m = Number(f.m.value), d = int(f.d), bad = (s) => { const p = $(".err", ev.target); p.textContent = s; p.hidden = false; };
  if (!y || !m || !d) return bad("أكمل اليوم والشهر والسنة بالأرقام."); if (y < 100 && cal === "g") return bad("اكتب السنة كاملة، مثل 1960.");
  const r = E.toJ(cal, y, m, d); if (r.err) return bad(r.err); if (r.j < E.h2j(1)) return bad("أول تاريخ متاح هو 1 محرم سنة 1هـ.");
  if (TD.mode === "b") { if (r.j > TD.day) return bad("هذا التاريخ لم يأت بعد."); TD.birth = { cal, y, m, d, name: f.name.value.trim() }; mem.set("birth", TD.birth); } else TD.off = r.j - TD.day;
  document.activeElement?.blur(); TD.pn = false; TD.i = 0; TD.dir = ""; today(); $("#td").scrollIntoView({ block: "start" });
});
document.addEventListener("change", (ev) => { const f = ev.target.form; if (f?.id === "tdf" && ev.target.name === "cal") { const s = f.elements.m; s.innerHTML = `<option value="">اختر</option>` + E.MON[ev.target.value].map((n, i) => `<option value="${i + 1}">${n}</option>`).join(""); } });
// أثناء السحب يبقى مقبض الشريط في يد الزائر، ثم يستقر على سنة الحادثة
let raf = 0; document.addEventListener("input", (ev) => {
  if (ev.target.id !== "tds" || raf) return;
  raf = requestAnimationFrame(() => { raf = 0; const s = $("#tds"); if (!s) return; TD.hold = true; $("#td").classList.add("fast"); TD.i = T.nearest(TD.line, Number(s.value), E.j2h(TD.day + TD.adj)); today(); TD.hold = false; });
});
document.addEventListener("change", (ev) => { if (ev.target.id === "tds") requestAnimationFrame(() => { ev.target.value = TD.item.e.y; }); });
document.addEventListener("click", async (ev) => {
  const k = ev.target.closest("[data-td]")?.dataset.td; if (!k) return;
  $("#td").classList.remove("fast");
  if (k === "i-" || k === "i+") { TD.dir = k === "i+" ? "n" : "p"; TD.i += k === "i+" ? 1 : -1; }
  if (k === "d-" || k === "d+") return move(k === "d+" ? 1 : -1);
  if (k === "d0") { TD.off = TD.i = 0; TD.dir = ""; }
  if (k[0] === "m") { TD.mode = k[1]; TD.dir = ""; TD.pn = false; TD.i = 0; if (k[1] === "t") { TD.line ??= T.line(D["historical-events"]); TD.i = T.nearest(TD.line, 661, E.j2h(TD.day + TD.adj)); } }
  if (k === "pick") { if (TD.mode === "t") { TD.mode = "d"; TD.i = 0; TD.pn = true; } else TD.pn = !TD.pn; }
  if (k === "shut") TD.pn = false;
  if (k === "wipe") { TD.birth = null; mem.set("birth", null); TD.pn = false; }
  if (k === "a-" || k === "a+" || k === "a0") { TD.adj = k === "a0" ? 0 : Math.max(-2, Math.min(2, TD.adj + (k === "a-" ? -1 : 1))); mem.set("adj", TD.adj); TD.i = 0; }
  if (k === "copy") return copy(TD.text);
  if (k === "all") { const b = $("#tda"); b.hidden = !b.hidden; b.innerHTML = b.hidden ? "" : evList([...TD.list].sort((x, y) => x.y - y.y)); return; }
  if (k === "img") { const text = TD.text; try { const f = new File([await T.card(TD.card)], "tawfiqat-today.png", { type: "image/png" }); if (navigator.canShare?.({ files: [f] })) await navigator.share({ files: [f], text }); else { X.save(f, f.name); toast("نُزّلت البطاقة"); } } catch (x) { if (x.name !== "AbortError") { console.error(x); copy(text); } } return; }
  today();
});
// السحب بالإصبع: إلى اليمين للتالي كما تُقلب صفحة الكتاب العربي. تُترك حافة الشاشة لإيماءة الرجوع في iPhone
let tp = null;
document.addEventListener("touchstart", (ev) => { const t = ev.touches[0]; tp = ev.touches.length === 1 && t.clientX > 28 && t.clientX < innerWidth - 28 && ev.target.closest(".td") && !ev.target.closest("input,select,#tda,.pn") ? [t.clientX, t.clientY, Date.now()] : null; }, { passive: true });
document.addEventListener("touchend", (ev) => { if (!tp) return; const t = ev.changedTouches[0], x = t.clientX - tp[0], y = t.clientY - tp[1], q = Date.now() - tp[2]; tp = null; if (Math.abs(x) < 50 || Math.abs(x) < 1.8 * Math.abs(y) || q > 900 || (TD.mode === "b" && !birthJ())) return; $("#td").classList.remove("fast"); move(x > 0 ? 1 : -1); }, { passive: true });
addEventListener("visibilitychange", () => { if (!document.hidden && TD.day !== now()) { TD.day = now(); if (TD.mode === "d") TD.off = TD.i = 0; today(); } });
let tw = innerWidth < 700; addEventListener("resize", () => { if (tw !== innerWidth < 700) { tw = !tw; today(); } });

/* ---------- قائمة الحوادث ---------- */
const TYPES = { death: "وفيات", birth: "مواليد", war: "معارك وفتوح", rule: "حكم وولاية", build: "عمارة ومدن", sci: "علوم واختراع", dis: "كوارث وأوبئة", treaty: "معاهدات", eco: "مال وأسعار", egypt: "تاريخ مصر", euro: "أوروبا والعالم" };
const evDate = (e) => (e.d ? `${e.d} ${E.H[e.m - 1]} ${e.y}هـ` : e.m ? `${E.H[e.m - 1]} ${e.y}هـ` : `سنة ${e.y}هـ`);
const evG = (e) => { if (e.d) { const j = E.h2j(e.y, e.m, e.d); return `${E.W[E.wd(j)]} ${E.fmt("f", E.j2f(j))}، ${E.fmt("c", E.j2c(j))}`; } const a = E.h2j(e.y, e.m || 1), b = e.m ? a + E.hLen(e.y, e.m) - 1 : E.h2j(e.y + 1) - 1, f = E.j2f(a), g = E.j2f(b); return e.m ? `${E.F[f.m - 1]}${f.m === g.m ? "" : ` – ${E.F[g.m - 1]}`} ${g.y}م` : f.y === g.y ? `${f.y}م` : `${f.y}–${g.y}م`; };
const hi = (t, q) => { if (!q) return esc(t); const map = []; let n = ""; for (let i = 0; i < t.length; i++) { const c = E.norm(t[i]) || (t[i] === " " ? " " : ""); n += c; for (let k = 0; k < c.length; k++) map.push(i); } const at = n.indexOf(q); return at < 0 ? esc(t) : esc(t.slice(0, map[at])) + "<mark>" + esc(t.slice(map[at], map[at + q.length - 1] + 1)) + "</mark>" + esc(t.slice(map[at + q.length - 1] + 1)); };
const evList = (L, q) => `<ul class="ev">${L.map((e) => `<li><div class="m"><b>${evDate(e)}</b><span>${evG(e)}</span></div><p>${hi(e.t, q)}</p><div class="m"><span class="tag ${e.v ? "ok" : "no"}">${e.v ? "روجع على الصورة" : "قراءة آلية لم تُراجع"}</span>${e.d ? "" : `<span>${e.m ? "اليوم غير مذكور" : "السنة فقط"}</span>`}<button data-page="${e.p}" class="noprint">ص ${e.p}</button></div></li>`).join("")}</ul>`;

/* ---------- تقويم السنة ---------- */
let Y = mem.get("year", 1);
const openYear = (y) => { Y = y; mem.set("year", y); drawn.year = true; go("year"); V.year(); };
V.year = () => {
  const el = $("#v-year"); el.innerHTML = `<h1>تقويم السنة</h1><p class="mute">يُحمَّل الجدول…</p>`;
  need(el, ["calendar-data", "extraction-review", "historical-events", "nile-flood-data"], () => {
    const bk = Y >= 1 && Y <= 1500, a = E.h2j(Y), b = E.h2j(Y + 1) - 1, N = D["nile-flood-data"][Y - 1], ev = D["historical-events"].filter((e) => e.y === Y), R = bk ? D["extraction-review"].filter((r) => r.y === Y) : [];
    el.innerHTML = `<div><h1>سنة ${Y} هجرية</h1><p class="mute">${E.fmt("f", E.j2f(a))} – ${E.fmt("f", E.j2f(b))}، ${E.hLeap(Y) ? "كبيسة (355 يومًا)" : "بسيطة (354 يومًا)"}${bk ? `، ص ${D["calendar-data"][Y - 1].p.join(" و")}` : ""}</p></div>
    <form class="row noprint" id="yf"><button type="button" class="b" data-y="-1">السنة السابقة</button><label style="flex:0 1 110px"><input id="yy" inputmode="numeric" value="${Y}" aria-label="السنة الهجرية"></label><button class="b p">اذهب</button><button type="button" class="b" data-y="1">السنة التالية</button>${O.shakir(Y).length ? `<button type="button" class="b" data-sh="${shVols(Y).at(Y <= 1341 ? -1 : 0)}">اقرأ في محمود شاكر</button>` : ""}${bk ? `<button type="button" class="b" data-page="${pageOf(Y)}">صفحة الكتاب</button>` : ""}${framed ? "" : `<button type="button" class="b" data-print>طباعة</button>`}</form><p class="err" id="ye" hidden></p>
    ${bk ? "" : `<p class="note w">تاريخ محسوب رياضيًا وليس مستخرجًا من الكتاب.</p>`}
    <table class="yr"><thead><tr><th>الشهر</th><th>أوله</th><th>الإفرنكي</th><th>القبطي</th><th>أيامه</th><th class="pg">الصفحة</th></tr></thead><tbody>${E.H.map((n, i) => { const j = E.h2j(Y, i + 1), bad = R.some((r) => r.m === i + 1); return `<tr class="mon" data-m="${i + 1}"><td><button class="lk" aria-expanded="false">${n}</button>${bad ? ` <span class="tag no">تصويب</span>` : ""}</td><td>${E.W[E.wd(j)]}</td><td class="num">${E.fmt("f", E.j2f(j)).slice(0, -2)}</td><td class="num">${E.fmt("c", E.j2c(j)).slice(0, -2)}</td><td class="num">${E.hLen(Y, i + 1)}</td><td class="pg num">${bk ? pageOf(Y, i + 1) : "–"}</td></tr>`; }).join("")}</tbody></table>
    ${R.length ? `<div class="note w"><h3>خانات خالفت بقية صفها في الكتاب</h3><ul>${R.map((r) => `<li>${E.H[r.m - 1]}: ${esc(revText(r))}</li>`).join("")}</ul></div>` : ""}
    ${N ? `<p class="note">غاية فيضان النيل بمقياس الروضة: <b>${nileText(N)}</b></p>` : ""}
    <div><h2>حوادث السنة</h2>${ev.length ? evList(ev) : `<p class="mute">${Y > 1310 && bk ? "وقف المؤلف بتوقيعاته عند سنة 1310هـ. وما بعدها في المطبوع من تأليف د. محمد عمارة، ولم يُنقل هنا لأن حقوقه محفوظة." : "لم يذكر الكتاب حادثة لهذه السنة، أو لم تُقرأ آليًا. راجع الصفحة."}</p>`}</div><div id="yw"></div><div id="yo"></div>${O.shakir(Y).length ? `<div class="note" id="ysh"><h3>اقرأ عن سنة ${Y}هـ في «التاريخ الإسلامي» لمحمود شاكر</h3><div class="row">${shBtns(Y)}</div></div>` : ""}`;
    yearOthers(); yearWorld();
    $("#yf").onsubmit = (e) => { e.preventDefault(); const y = int($("#yy")); if (!(y >= 1 && y <= 9000)) { $("#ye").textContent = "اكتب سنة هجرية بين 1 و9000."; $("#ye").hidden = false; return; } openYear(y); };
  });
};
const worldLi = (x, n = 0) => `<li><span class="m"><b>${x.when}</b>${["أعصاب", "طب"].includes(x.k) ? `<span class="tag ok">${x.k === "طب" ? "طب" : "أعصاب"}</span>` : ""}<span>${x.d ? E.fmt("h", x.h).replace(" هـ", "هـ") : `نحو ${x.h.y}هـ`}</span>${n ? `<span class="tag">${n > 0 ? "بعدها" : "قبلها"} بـ${Math.abs(n) > 2 ? " " : ""}${cnt(Math.abs(n), ["سنة", "سنتين", "سنوات", "سنة", "سنة"])}</span>` : ""}<a href="${O.link(x)}" target="_blank" rel="noopener">ويكيبيديا</a></span><p>${esc(x.t)}</p></li>`;
async function yearWorld() {
  const y = Y; try { await load("world-events"); } catch { return; } const el = $("#yw"); if (!el || y !== Y) return;
  const W = O.world(D["world-events"]), L = O.inYear(W, y), N = L.length ? [] : [W.findLast((x) => x.h.y < y), W.find((x) => x.h.y > y)].filter((x) => x && Math.abs(x.h.y - y) <= 100);
  if (L.length || N.length) el.innerHTML = `<h2>${L.length ? "في العالم في السنة نفسها" : "أقرب الحوادث في العالم"}</h2><ul class="ev">${[...L.map((x) => worldLi(x)), ...N.map((x) => worldLi(x, x.h.y - y))].join("")}</ul>`;
}
/* ---------- قراءة محمود شاكر من نسخة الزائر ---------- */
const shVols = (y) => O.shakir(y).map(([, , v]) => v);
const shBtn = (v, y, i) => { const q = place(v, y); return `<button type="button" class="b${i ? "" : " p"}" data-sh="${v}">ج ${v}: ${VOL[v].t}${q?.t && q.t !== VOL[v].t ? `، ${q.t}` : ""}</button>`; };
const shBtns = (y) => { const L = shVols(y), k = y > 1342 ? 4 : L.length; return L.slice(0, k).map((v, i) => shBtn(v, y, i)).join("") + (y >= 923 && y <= 1342 ? `<button type="button" class="b" data-sh="8" data-sp="464">مصر في العهد العثماني</button>` : "") + (L.length > k ? `<details><summary>بقية البلدان</summary><div class="row">${L.slice(k).map((v) => shBtn(v, y, 1)).join("")}</div></details>` : ""); };
const shName = (v) => `ج ${v}: ${VOL[v]?.t ?? ""}`;
const RS = { v: 0, y: 0, p: 1, n: 0 };
async function shOpen(v, y = Y, pick = false, at = 0) {
  const d = $("#rd"); Object.assign(RS, { v, y }); d.innerHTML = ""; if (!d.open) d.showModal();
  const head = `<div class="rh"><b>${shName(v)}<small>سنة <input id="ry" inputmode="numeric" enterkeyhint="go" value="${y}" aria-label="اكتب سنة هجرية لتفتح صفحتها"> هـ<span id="rw"></span></small></b><button class="b" data-rd="close">إغلاق</button></div>`;
  const have = await Rd.get(v); if (RS.v !== v) return;
  if (!have || pick) { d.innerHTML = `${head}<div class="re"><p><b>اختر ملف PDF للجزء ${v} مرة واحدة.</b> بعدها يُفتح بضغطة.</p><label class="b p">اختر الملف<input type="file" accept="application/pdf,.pdf" multiple data-shf hidden></label><p class="mute">يمكنك اختيار كل الأجزاء معًا، وسيتعرف الموقع على كل جزء بنفسه. تبقى الملفات على جهازك ولا تُرفع.</p>${have ? `<button class="lk" data-rd="back">أبقِ الملف الحالي</button>` : ""}</div>`; return; }
  d.innerHTML = `${head}<div class="rc"><canvas></canvas><p class="mute">تُفتح الصفحة…</p></div><div class="rf"><button class="b" data-rd="-1" aria-label="الصفحة السابقة">السابقة</button><label><input id="rp" inputmode="numeric" aria-label="رقم الصفحة"><span id="rn"></span></label><button class="b p" data-rd="1" aria-label="الصفحة التالية">التالية</button><input type="range" id="rs" min="1" aria-label="تنقل سريع بين الصفحات"><div class="rl"><button class="lk" id="rc" data-rd="go" hidden></button><select id="rt" aria-label="الانتقال إلى فصل"><option value="">الفصول</option>${(VOL[v]?.c ?? []).map(([p, t]) => `<option value="${p}">${t}، ص ${p}</option>`).join("")}</select><button class="lk" data-rd="last">الفهرس</button><button class="lk" data-rd="swap">تغيير الملف</button></div></div>`;
  try { RS.n = await Rd.open(v); } catch (e) { console.error(e); if (RS.v === v) d.innerHTML = `${head}<div class="re"><p class="err">تعذر فتح هذا الملف. تأكد أنه PDF سليم وغير محمي بكلمة مرور.</p><button class="b p" data-rd="swap">اختر ملفًا آخر</button></div>`; return; }
  if (RS.v !== v || !$("#rs")) return; if (VOL[v]?.n !== RS.n && (await Rd.refile(v, RS.n))) return shOpen(v, y, false, at); $("#rs").max = RS.n; $("#rn").textContent = `من ${RS.n}`; const ok = VOL[v]?.n === RS.n, q = ok && !at ? place(v, y) : null; if (!ok) $("#rt").hidden = true; $("#rw").textContent = q?.t ? `، ${q.t}` : ""; const m = Rd.marks(v)[y]; if (q && m && m !== q.p) { $("#rc").hidden = false; $("#rc").dataset.p = m; $("#rc").textContent = `تابع من ص ${m}`; }
  shPage(at && ok ? at : Rd.startPage(Rd.marks(v), y, v, RS.n), false);
}
async function shPage(p, save = true) {
  p = RS.p = Math.max(1, Math.min(RS.n, p || 1)); $("#rp").value = p; $("#rs").value = p; if (save) Rd.mark(RS.v, RS.y, p);
  try { if (await Rd.draw($("#rd canvas"), p)) { $(".rc p")?.remove(); $(".rc").scrollTop = 0; } } catch (e) { console.error(e); toast("تعذر عرض هذه الصفحة"); }
}
document.addEventListener("click", async (e) => {
  const b = e.target.closest("[data-sh]"); if (b) return shOpen(Number(b.dataset.sh), Y, false, Number(b.dataset.sp ?? 0));
  const k = e.target.closest("[data-rd]")?.dataset.rd; if (!k) return;
  if (k === "close") $("#rd").close(); else if (k === "first") shPage(1); else if (k === "last") shPage(RS.n); else if (k === "go") shPage(Number($("#rc").dataset.p)); else if (k === "swap") shOpen(RS.v, RS.y, true); else if (k === "back") shOpen(RS.v, RS.y); else shPage(RS.p + Number(k));
});
document.addEventListener("change", async (e) => {
  if (e.target.id === "ry") { const y = int(e.target); if (!(y >= 1 && y <= 1414)) return toast("اكتب سنة من 1 إلى 1414هـ"); const L = shVols(y); return shOpen(L.includes(RS.v) && VOL[RS.v].y ? RS.v : L.at(y <= 1341 ? -1 : 0), y); }
  if (e.target.id === "rp") return shPage(int(e.target)); if (e.target.id === "rs") return shPage(Number(e.target.value)); if (e.target.id === "rt") { if (e.target.value) shPage(Number(e.target.value)); e.target.value = ""; return; }
  if (!("shf" in (e.target.dataset ?? {}))) return; const F = [...e.target.files]; if (!F.length) return; navigator.storage?.persist?.().catch(() => {}); let ok = true, n = 0;
  const box = $(".re"), one = F.length === 1; let went = 0;
  for (const [i, f] of F.entries()) { if (box && !one) box.innerHTML = `<p>يُحفظ الملف ${i + 1} من ${F.length}…</p>`; const v = (await Rd.detect(f)) || (one ? RS.v : 0); if (v && VOL[v]) { ok = (await Rd.put(v, f)) && ok; n++; went = v; } }
  if (one && went && went !== RS.v) { toast(`هذا الملف هو الجزء ${went}، وحُفظ في موضعه. اختر ملف الجزء ${RS.v}.`); return shOpen(RS.v, RS.y); }
  if (!(await Rd.get(RS.v))) toast(`لم أجد الجزء ${RS.v} بين الملفات. اختره وحده.`); else if (!ok) toast("يعمل الآن، لكن المساحة لا تسمح بحفظ الملف"); else if (n > 1) toast(`حُفظت الأجزاء: ${n}`);
  shOpen(RS.v, RS.y);
});
document.addEventListener("input", (e) => { if (e.target.id === "rs") $("#rp").value = e.target.value; });
document.addEventListener("keydown", (e) => { if (!$("#rd").open || !$("#rs") || e.target.matches("input")) return; if (e.key === "ArrowLeft") shPage(RS.p + 1); if (e.key === "ArrowRight") shPage(RS.p - 1); });
{ let t0 = null; const d = $("#rd"); d.addEventListener("touchstart", (e) => { t0 = e.touches.length === 1 && e.target.closest(".rc") ? [e.touches[0].clientX, e.touches[0].clientY] : null; }, { passive: true });
  d.addEventListener("touchend", (e) => { if (!t0 || (window.visualViewport?.scale ?? 1) > 1.05) return; const x = e.changedTouches[0].clientX - t0[0], y = e.changedTouches[0].clientY - t0[1]; t0 = null; if (Math.abs(x) > 60 && Math.abs(x) > 2 * Math.abs(y)) shPage(RS.p + (x > 0 ? 1 : -1)); }, { passive: true }); }
async function yearOthers() {
  const y = Y; try { await Promise.all(["annals", "month-firsts"].map(load)); } catch { return; }
  const el = $("#yo"), A = D.annals[y]; if (!el || y !== Y) return; const F = O.firsts(D["month-firsts"], y);
  if (!A && !F.length) return;
  el.innerHTML = `<h2>السنة في كتب أخرى</h2>${A ? `<p class="mute">مقتطف من أول كلام كل مؤرخ عن السنة وعناوين فصوله، استُخرج آليًا ولم يُراجع. الجزء والصفحة للطبعة المرقمنة.</p><ul class="ev">${Object.keys(O.BOOKS).filter((k) => A[k]).map((k) => { const [v, p, t, H] = A[k], b = O.BOOKS[k]; return `<li><span class="m"><b>${b.n}</b><span>${b.a}</span>${p ? `<span>ج ${v}، ص ${p}</span>` : ""}<a href="https://shamela.ws/book/${b.id}" target="_blank" rel="noopener">الكتاب في الشاملة</a></span>${t ? `<p>${esc(t)}</p>` : ""}${H.length ? `<details${H.length < 6 ? " open" : ""}><summary>فصول السنة (${H.length})</summary><ul>${H.map((x) => `<li>${esc(x)}</li>`).join("")}</ul></details>` : ""}</li>`; }).join("")}</ul>` : ""}
  ${F.length ? `<h3>أوائل الشهور كما نص عليها المؤرخون</h3><table><thead><tr><th>الشهر</th><th>أوله عندهم</th><th>في الكتاب</th><th>المرجع</th></tr></thead><tbody>${F.map(([, m, w, k, b, v, p]) => `<tr><td>${E.H[m - 1]}</td><td>${E.W[w]}${k ? ` <span class="tag">${k > 0 ? "بعده" : "قبله"} ${Math.abs(k) === 1 ? "بيوم" : "بيومين"}</span>` : ""}</td><td>${E.W[E.wd(E.h2j(y, m))]}</td><td>${O.cite(b, v, p)}</td></tr>`).join("")}</tbody></table>` : ""}`;
  if (yearOthers.go) { yearOthers.go = false; el.scrollIntoView({ block: "start" }); }
}
document.addEventListener("click", (e) => { const t = e.target.closest("[data-oy]"); if (t) { yearOthers.go = true; openYear(Number(t.dataset.oy)); } });
$("#v-year").addEventListener("click", (e) => {
  const t = e.target.closest("[data-y]"); if (t) { const y = Y + Number(t.dataset.y); if (y > 0) openYear(y); return; }
  if (e.target.closest("[data-print]")) return print();
  const day = e.target.closest("[data-day]"); if (day) { const o = E.j2h(Number(day.dataset.day)); S = { cal: "h", ...o }; mem.set("last", S); go("convert"); if ($("#dmy")) set(S); return; }
  const tr = e.target.closest("tr.mon"); if (!tr) return; const b = $("button", tr), open = b.getAttribute("aria-expanded") === "true"; b.setAttribute("aria-expanded", !open);
  if (open) return tr.nextElementSibling.remove();
  const m = Number(tr.dataset.m), j = E.h2j(Y, m), off = (E.wd(j) + 1) % 7;
  tr.insertAdjacentHTML("afterend", `<tr><td colspan="6"><div class="days">${["س", "ح", "ن", "ث", "ر", "خ", "ج"].map((d) => `<span class="hd">${d}</span>`).join("")}${"<span class='x'></span>".repeat(off)}${Array.from({ length: E.hLen(Y, m) }, (_, i) => { const f = E.j2f(j + i), c = E.j2c(j + i); return `<button data-day="${j + i}" aria-label="${E.W[E.wd(j + i)]} ${i + 1} ${E.H[m - 1]}، ${E.fmt("f", f)}"><b>${i + 1}</b><i>${f.d} ${E.F[f.m - 1]}</i><i>${c.d} ${E.C[c.m - 1]}</i></button>`; }).join("")}</div></td></tr>`);
});

/* ---------- الحوادث ---------- */
let Q = { q: "", t: "", a: "", b: "", p: "" }, shown = 40;
const evFilter = () => { const q = E.norm(Q.q), ws = q.split(" ").filter(Boolean); return D["historical-events"].filter((e) => (!Q.t || e.k.includes(Q.t)) && (!Q.a || e.y >= Q.a) && (!Q.b || e.y <= Q.b) && (!Q.p || (Q.p === "d" ? e.d : Q.p === "m" ? e.m : e.v)) && (!ws.length || (e.n ??= E.norm(e.t + " " + e.y), ws.every((w) => e.n.includes(w))))); };
V.events = () => {
  const el = $("#v-events"); el.innerHTML = `<h1>حوادث الكتاب</h1><p class="mute">تُحمَّل الحوادث…</p>`;
  need(el, ["historical-events"], () => {
    el.innerHTML = `<div><h1>حوادث الكتاب</h1><p class="mute">${nf(D["historical-events"].length)} توقيعًا للمؤلف من سنة 1 إلى 1310هـ. النص بلفظ الكتاب، وأغلبه قراءة آلية: ارجع إلى الصفحة قبل الاقتباس.</p></div>
    <form id="ef" class="noprint" style="display:grid;gap:10px" role="search"><input id="eq" type="search" placeholder="ابحث باسم أو مدينة أو حادثة" aria-label="بحث في الحوادث" value="${esc(Q.q)}"><div class="row end"><label>النوع<select id="et"><option value="">الكل</option>${Object.entries(TYPES).map(([k, n]) => `<option value="${k}">${n}</option>`).join("")}</select></label><label>من سنة<input id="ea" inputmode="numeric" placeholder="1"></label><label>إلى سنة<input id="eb" inputmode="numeric" placeholder="1310"></label><label>التاريخ<select id="ep"><option value="">الكل</option><option value="d">بيوم محدد</option><option value="m">بشهر أو يوم</option><option value="v">روجع على الصورة</option></select></label></div></form><p id="en" role="status"></p><div id="el"></div>`;
    let t; $("#ef").oninput = () => { clearTimeout(t); t = setTimeout(() => { Q = { q: $("#eq").value, t: $("#et").value, a: int($("#ea")) || "", b: int($("#eb")) || "", p: $("#ep").value }; shown = 40; evDraw(); }, 140); }; $("#ef").onsubmit = (e) => { e.preventDefault(); $("#eq").blur(); };
    evDraw();
  });
};
function evDraw() { const L = evFilter(), w = E.norm(Q.q).split(" ")[0]; $("#en").innerHTML = L.length ? `<b>${nf(L.length)}</b> نتيجة <button class="lk" data-copyev>نسخ النتائج</button>` : "لا نتيجة. جرّب كلمة أقصر أو احذف أحد الشروط."; $("#el").innerHTML = evList(L.slice(0, shown), w) + (L.length > shown ? `<p style="padding-top:14px"><button class="b" data-more>اعرض المزيد</button></p>` : ""); }
$("#v-events").addEventListener("click", (e) => { if (e.target.closest("[data-more]")) { shown += 40; evDraw(); } if (e.target.closest("[data-copyev]")) copy(evFilter().slice(0, 300).map((x) => `${evDate(x)} (${evG(x)}): ${x.t} [التوفيقات الإلهامية، ص ${x.p}]`).join("\n")); });

/* ---------- الخط الزمني ---------- */
let Z = { lvl: 100, at: 1, t: "", ord: "h" };
const isW = (e) => e.k.includes("euro");
V.timeline = () => { const el = $("#v-timeline"); el.innerHTML = `<h1>الخط الزمني</h1><p class="mute">يُحمَّل…</p>`; need(el, ["historical-events", "world-events"], tlDraw); };
function tlDraw() {
  const el = $("#v-timeline"), A = D["historical-events"].filter((e) => !Z.t || e.k.includes(Z.t));
  const rng = (a, b) => (Z.ord === "h" ? `${a}–${b}هـ` : `${E.j2f(E.h2j(a)).y}–${E.j2f(E.h2j(b + 1) - 1).y}م`), step = Z.lvl;
  let body; const W = O.world(D["world-events"]);
  if (step < 0) { // سجل واحد للطب والعلوم عبر القرون
    const K = [["أعصاب", "الأعصاب وجراحتها"], ["طب", "الطب"], ["علم", "العلوم"], ["كشف", "الكشوف"]], L = W.filter((x) => (Z.k ? x.k === Z.k : K.some((k) => k[0] === x.k))); let c = 0;
    body = `<div class="row noprint" role="radiogroup" aria-label="المجال">${[["", "الكل"], ...K].map(([k, n]) => `<button class="b" role="radio" aria-checked="${(Z.k ?? "") === k}" data-kd="${k}">${n}</button>`).join("")}</div><ul class="ev">${L.map((x) => { const q = Math.floor((x.y - 1) / 100) + 1, hd = q !== c ? `<li class="cn"><h2>القرن ${q}م</h2></li>` : ""; c = q; return hd + worldLi(x); }).join("")}</ul><p class="mute">${L.length} محطة منتقاة من خارج الكتاب، ولا تدعي الشمول.</p>`;
  } else if (step === 0) { // عمودان متوازيان في قرن واحد: عناوين الكتاب والعالم على خط زمني واحد
    const to = Math.min(1310, Z.at + 99), a = T.line(D["historical-events"]).filter((e) => e.y >= Z.at && e.y <= to).map((e) => ({ j: E.h2j(e.y, e.m, e.d), y: e.y, html: `<button class="lk" data-oy="${e.y}">${e.y}هـ / ${e.g.y}م</button><p>${esc(e.h)}</p>` })), b = W.filter((x) => x.h.y >= Z.at && x.h.y <= to).map((x) => ({ j: x.j, w: 1, y: x.h.y, html: `<a href="${O.link(x)}" target="_blank" rel="noopener">${x.h.y}هـ / ${x.y}م</a><p>${esc(x.t)}</p>` }));
    body = `<h2>${rng(Z.at, to)}</h2><div class="px"><h3>في الكتاب</h3><h3>في العالم</h3>${[...a, ...b].sort((x, y) => x.j - y.j).map((x) => `<div class="${x.w ? "w" : "k"}">${x.html}</div>`).join("")}</div><p class="mute">العمود الأول: حوادث الكتاب ذات العناوين واليوم المعروف. الثاني: أبرز حوادث العالم من خارج الكتاب.</p>`;
  } else if (step > 1) {
    const from = step === 100 ? 1 : Z.at, to = step === 100 ? 1310 : Math.min(1310, Z.at + 99), R = []; for (let y = from; y <= to; y += step) { const b = Math.min(1310, y + step - 1); R.push([y, b, A.filter((e) => e.y >= y && e.y <= b).length]); }
    const mx = Math.max(1, ...R.map((r) => r[2])); body = `<p class="mute">عدد الحوادث في كل ${step === 100 ? "قرن" : step + " سنة"}. اختر فترة لتقترب منها.</p><div class="bars">${R.map(([a, b, n]) => `<button data-zoom="${a}"><span class="num">${rng(a, b)}</span><i style="width:${(n / mx) * 100}%"></i><b class="num">${n}</b></button>`).join("")}</div>`;
  } else {
    const to = Math.min(1310, Z.at + 9), L = A.filter((e) => e.y >= Z.at && e.y <= to);
    body = `<h2>${rng(Z.at, to)}</h2><div class="two"><div><h3>مصر والعالم الإسلامي</h3>${evList(L.filter((e) => !isW(e)))}</div><div><h3>أوروبا وبقية العالم في الوقت نفسه</h3>${((x) => (x.length ? `<p class="mute">من خارج الكتاب:</p><ul class="ev">${x.map((q) => worldLi(q)).join("")}</ul><p class="mute">من الكتاب:</p>` : ""))(W.filter((x) => x.h.y >= Z.at && x.h.y <= to))}${evList(L.filter(isW)) || ""}</div></div><p class="mute">التوزيع بين العمودين آلي بحسب الأسماء الواردة في النص.</p>`;
  }
  el.innerHTML = `<h1>الخط الزمني</h1><div class="row end noprint"><div class="row" role="radiogroup" aria-label="مستوى التكبير">${[[0, "الكتاب والعالم"], [-1, "الطب والعلوم"], [100, "قرون"], [10, "عقود"], [1, "سنوات"]].map(([k, n]) => `<button class="b" role="radio" aria-checked="${Z.lvl === k}" data-lvl="${k}">${n}</button>`).join("")}</div>${step < 0 ? "" : `<label style="flex:0 1 180px">النوع<select id="zt"><option value="">الكل</option>${Object.entries(TYPES).map(([k, n]) => `<option value="${k}"${Z.t === k ? " selected" : ""}>${n}</option>`).join("")}</select></label><label style="flex:0 1 150px">التأريخ<select id="zo"><option value="h">هجري</option><option value="g"${Z.ord === "g" ? " selected" : ""}>ميلادي</option></select></label>
  <form class="row" id="zf"><label style="flex:0 1 140px">اذهب إلى سنة<input id="zy" inputmode="numeric" placeholder="${Z.ord === "h" ? "656" : "1258"}"></label><button class="b p" style="align-self:end">اذهب</button></form>`}</div>
  ${step < 100 && step >= 0 ? `<div class="row noprint"><button class="b" data-mv="-1">الأقدم</button><button class="b" data-mv="1">الأحدث</button></div>` : ""}${body}`;
  if (step < 0) return;
  $("#zt").onchange = (e) => { Z.t = e.target.value; tlDraw(); }; $("#zo").onchange = (e) => { Z.ord = e.target.value; tlDraw(); };
  $("#zf").onsubmit = (e) => { e.preventDefault(); let y = int($("#zy")); if (!y) return; if (Z.ord === "g") y = E.j2h(E.f2j(y, 7, 1)).y; if (y < 1 || y > 1310) return toast("حوادث المؤلف من 1 إلى 1310هـ (622–1893م)"); if (Z.lvl === -1) Z.lvl = 0; if (Z.lvl === 0) Z.at = Math.floor((y - 1) / 100) * 100 + 1; else { Z.lvl = 1; Z.at = Math.min(1301, y); } tlDraw(); };
}
$("#v-timeline").addEventListener("click", (e) => { const t = e.target.closest("button"); if (!t) return; if (t.dataset.kd !== undefined) { Z.k = t.dataset.kd; return tlDraw(); } if (t.dataset.lvl) { Z.lvl = Number(t.dataset.lvl); if (Z.lvl !== 1) Z.at = Math.floor((Z.at - 1) / 100) * 100 + 1; } else if (t.dataset.zoom) { Z.at = Number(t.dataset.zoom); Z.lvl = Z.lvl === 100 ? 10 : 1; } else if (t.dataset.mv) { const s = Z.lvl === 1 ? 10 : 100; Z.at = Math.max(1, Math.min(1301, Z.at + s * t.dataset.mv)); } else return; tlDraw(); scrollTo(0, 0); });

/* ---------- أدوات الباحث ---------- */
const KIND = { gap: ["المدة بين تاريخين", "من", "إلى", "المدة"], age: ["العمر عند الوفاة", "تاريخ الميلاد", "تاريخ الوفاة", "العمر"], reign: ["مدة الحكم", "تولى في", "انتهى حكمه في", "مدة الحكم"] };
let G = mem.get("gap", { k: "gap", a: "1 محرم 1 هـ", b: "12 ربيع الأول 11 هـ" }), LS = mem.get("list", "وفاة الرسول صلى الله عليه وسلم | 12 ربيع الأول 11 هـ\nعين جالوت | 25 رمضان 658 هـ\nسقوط غرناطة | 2 يناير 1492 م"), sorted = false;
V.tools = () => {
  const el = $("#v-tools");
  el.innerHTML = `<h1>أدوات الباحث</h1><div class="conv"><div class="row" role="radiogroup" aria-label="نوع الحساب" id="gk">${Object.entries(KIND).map(([k, v]) => `<button class="b" role="radio" data-k="${k}">${v[0]}</button>`).join("")}</div><div class="row end"><label id="gla"></label><label id="glb"></label></div></div><div id="gr"></div>
  <h2>تحويل قائمة وترتيبها</h2><label>تاريخ في كل سطر، ويمكن أن تسبقه تسمية ثم علامة |<textarea id="lt">${esc(LS)}</textarea></label><div class="row noprint"><button class="b" id="ls" aria-pressed="false">رتّب من الأقدم</button><button class="b" id="lc">نسخ الجدول</button>${framed ? "" : `<button class="b" id="lx">Excel</button><button class="b" id="lv">CSV</button><button class="b" id="lp">تقرير PDF</button>`}</div><div id="lr"></div>`;
  const lab = () => { const v = KIND[G.k]; $$("#gk .b").forEach((b) => b.setAttribute("aria-checked", b.dataset.k === G.k)); $("#gla").innerHTML = `${v[1]}<input id="ga" value="${esc(G.a)}">`; $("#glb").innerHTML = `${v[2]}<input id="gb" value="${esc(G.b)}">`; };
  lab(); gap(); need($("#lr"), ["calendar-data"], list);
  $("#gk").onclick = (e) => { const k = e.target.dataset?.k; if (k) { G.k = k; lab(); gap(); } };
  $(".conv", el).oninput = () => { G.a = $("#ga").value; G.b = $("#gb").value; gap(); };
  $("#lt").oninput = () => { LS = $("#lt").value; mem.set("list", LS); list(); };
  $("#ls").onclick = (e) => { sorted = !sorted; e.target.setAttribute("aria-pressed", sorted); list(); };
  $("#lc").onclick = () => copy(rows().map((r) => r.join("\t")).join("\n"));
  if (!framed) { $("#lx").onclick = () => X.save(X.xlsx(rows()), "tawfiqat.xlsx"); $("#lv").onclick = () => X.save(new Blob([X.csv(rows())], { type: "text/csv;charset=utf-8" }), "tawfiqat.csv"); $("#lp").onclick = () => print(); }
};
function gap() {
  mem.set("gap", G); const a = E.span(E.parse(G.a)), b = E.span(E.parse(G.b)), el = $("#gr"); if (a.err || b.err) { el.innerHTML = `<p class="err">${esc(a.err || b.err)}</p>`; return; }
  const ex = a.unit === "day" && b.unit === "day", W = (d) => [d.y && `${d.y} سنة`, d.m && `${d.m} شهر`, d.d && `${d.d} يوم`].filter(Boolean).join(" و") || "اليوم نفسه";
  if (ex) { const h = E.diff("h", a.a, b.a), f = E.diff(a.a < E.SWITCH && b.a >= E.SWITCH ? "g" : "f", a.a, b.a); el.innerHTML = `<div class="res"><div class="h"><span>${KIND[G.k][3]} بالسنين الهجرية</span><b>${W(h)}</b></div><div class="f"><span>بالسنين الميلادية</span><b>${W(f)}</b></div></div><p class="note"><b>${nf(h.days)}</b> يومًا، من ${E.W[E.wd(Math.min(a.a, b.a))]} إلى ${E.W[E.wd(Math.max(a.a, b.a))]}${a.a > b.a ? ". التاريخ الأول أحدث من الثاني، فحُسبت المدة بينهما." : "."}</p>`; }
  else { const lo = Math.max(0, b.a - a.b), hi = b.b - a.a; el.innerHTML = hi < 0 ? `<p class="err">التاريخ الثاني أقدم من الأول.</p>` : `<p class="note">أحد التاريخين بلا يوم محدد، فالمدة بين <b>${nf(lo)}</b> و<b>${nf(hi)}</b> يومًا، أي بين ${(lo / 354.367).toFixed(1)} و${(hi / 354.367).toFixed(1)} سنة هجرية.</p>`; }
}
function parsed() { const L = LS.split("\n").map((s) => s.trim()).filter(Boolean).slice(0, 2000).map((s) => { const i = s.lastIndexOf("|"), n = i < 0 ? "" : s.slice(0, i).trim(), t = i < 0 ? s : s.slice(i + 1).trim(); return { n, t, r: E.span(E.parse(t)) }; }); return sorted ? L.sort((x, y) => (x.r.err ? 1e12 : x.r.a) - (y.r.err ? 1e12 : y.r.a)) : L; }
const rows = () => [["التسمية", "المدخل", "اليوم", "الهجري", "الإفرنكي", "القبطي", "الغريغوري", "المرجع"], ...parsed().map(({ n, t, r }) => { if (r.err) return [n, t, "", r.err, "", "", "", ""]; const f = (c) => (r.a === r.b ? E.fmt(c, E.from(c, r.a)) : `${E.fmt(c, E.from(c, r.a))} – ${E.fmt(c, E.from(c, r.b))}`), h = E.j2h(r.a); return [n, t, r.a === r.b ? E.W[E.wd(r.a)] : "", f("h"), f("f"), f("c"), f("g"), E.inBook(r.a) ? `ص ${pageOf(h.y, h.m)}` : "محسوب رياضيًا"]; })];
function list() { const [h, ...R] = rows(); $("#lr").innerHTML = R.length ? `<div class="scroll"><table><thead><tr>${h.map((c) => `<th>${c}</th>`).join("")}</tr></thead><tbody>${R.map((r) => `<tr>${r.map((c) => `<td>${esc(c)}</td>`).join("")}</tr>`).join("")}</tbody></table></div>` : `<p class="mute">اكتب تاريخًا في كل سطر.</p>`; }

/* ---------- النيل ---------- */
const NS = { zeros: "أصفار في الكتاب بلا قراءة", unknown: "«غير معلوم» في الكتاب", blank: "بياض في الكتاب", note: "القراءة في حاشية، لا في الخانة", unclear: "الخانة غير واضحة", odd: "قراءة مطبوعة خارج حد القيراط (24)", partial: "الذراع ساقط" };
const qt = (q) => (q === null ? "" : Number.isInteger(q) ? `${q} قيراط` : q < 1 ? "نصف قيراط" : `${Math.floor(q)} قيراط ونصف`);
const nileText = (N) => (N.d === null ? NS[N.s] || "بلا قراءة" : `${N.d} ذراعًا${N.q ? ` و${qt(N.q)}` : ""}${N.s === "odd" ? ` (${NS.odd})` : ""}${N.n ? " (عليها حاشية)" : ""}`);
let NR = [1, 1309], nileDraw;
V.nile = () => {
  const el = $("#v-nile"); el.innerHTML = `<h1>فيضان النيل</h1><p class="mute">يُحمَّل السجل…</p>`;
  need(el, ["nile-flood-data"], () => {
    const A = D["nile-flood-data"], ok = A.filter((r) => r.d !== null);
    el.innerHTML = `<div><h1>غاية فيضان النيل بمقياس الروضة</h1><p class="mute">${nf(ok.length)} قراءة بين ${ok[0].y} و${ok.at(-1).y}هـ. الذراع 24 قيراطًا. الفراغ في الرسم سنة بلا قراءة، ولا قيمة مقدرة مكانها.</p></div><form class="row end noprint" id="nf"><label style="flex:0 1 120px">من سنة<input id="na" inputmode="numeric" value="${NR[0]}"></label><label style="flex:0 1 120px">إلى سنة<input id="nb" inputmode="numeric" value="${NR[1]}"></label><button class="b p">اعرض</button><button type="button" class="b" data-all>الكل</button></form><div class="chart"><p class="read" id="nr">مرّر على الرسم أو المسه لقراءة سنة.</p><svg id="ns" role="img" aria-label="ارتفاع غاية الفيضان بالذراع عبر السنوات الهجرية"></svg></div><p class="mute">ارتفاع الأرقام في القرون المتأخرة لا يعني وحده زيادة الماء: تغيّر قاع النهر وطريقة القياس عبر القرون. وقراءة سنة 381هـ (26 ذراعًا و23 قيراطًا) مطبوعة هكذا، وهي شاذة عما حولها.</p><div id="nt"></div>`;
    nileDraw = () => {
      const svg = $("#ns"), w = svg.clientWidth, h = 320; if (!w) return; const [a, b] = NR, L = 34, P = 10, T = 12, Bt = 28, x = (y) => w - L - ((y - a) / Math.max(1, b - a)) * (w - L - P), y = (v) => T + ((28 - v) / 18) * (h - T - Bt), val = (r) => r.d + (r.s === "odd" ? 0 : (r.q || 0) / 24), S2 = A.slice(a - 1, b), few = S2.length <= 160;
      let d = "", pen = false; for (const r of S2) { if (r.d === null) { pen = false; continue; } d += `${pen ? "L" : "M"}${x(r.y).toFixed(1)} ${y(val(r)).toFixed(1)}`; pen = true; }
      const st = [1, 2, 5, 10, 20, 50, 100, 200, 500].find((s) => (b - a) / s <= Math.max(3, w / 90)), tk = []; for (let t = Math.ceil(a / st) * st; t <= b; t += st) tk.push(t);
      svg.setAttribute("viewBox", `0 0 ${w} ${h}`);
      svg.innerHTML = [10, 13, 16, 19, 22, 25, 28].map((v) => `<line x1="${P}" x2="${w - L}" y1="${y(v)}" y2="${y(v)}" stroke="var(--line)"/><text x="${w - 6}" y="${y(v) + 4}" text-anchor="start" direction="rtl">${v}</text>`).join("") + tk.map((t) => `<text x="${x(t)}" y="${h - 8}" text-anchor="middle">${t}</text>`).join("") + `<path d="${d}" fill="none" stroke="var(--nile)" stroke-width="${few ? 2 : 1.2}" stroke-linejoin="round"/>` + S2.filter((r, i) => r.d !== null && (few || ((S2[i - 1]?.d ?? null) === null && (S2[i + 1]?.d ?? null) === null))).map((r) => `<circle cx="${x(r.y)}" cy="${y(val(r))}" r="${few ? 4 : 2}" fill="var(--nile)"/>`).join("") + `<g id="nh"></g>`;
      svg.onpointermove = svg.onpointerdown = (e) => { const bx = svg.getBoundingClientRect(), k = Math.round(a + ((w - L - (e.clientX - bx.left)) / (w - L - P)) * (b - a)), r = A[Math.max(a, Math.min(b, k)) - 1]; if (!r) return; $("#nr").textContent = `سنة ${r.y}هـ (${evG({ y: r.y })}): ${nileText(r)}، ص ${r.p}`; $("#nh").innerHTML = `<line x1="${x(r.y)}" x2="${x(r.y)}" y1="${T}" y2="${h - Bt}" stroke="var(--gold)"/>${r.d !== null ? `<circle cx="${x(r.y)}" cy="${y(val(r))}" r="5" fill="var(--gold)"/>` : ""}`; };
      const tb = S2.slice(0, 100); $("#nt").innerHTML = `<h2>الجدول</h2><table><thead><tr><th>هجري</th><th>ميلادي</th><th>الارتفاع</th><th>الصفحة</th></tr></thead><tbody>${tb.map((r) => `<tr><td class="num">${r.y}</td><td class="num">${evG({ y: r.y })}</td><td>${nileText(r)}</td><td><button class="lk" data-page="${r.p}">${r.p}</button></td></tr>`).join("")}</tbody></table>${S2.length > 100 ? `<p class="mute">أول 100 سنة من المدى المختار. ضيّق المدى لترى غيرها.</p>` : ""}`;
    };
    $("#nf").onsubmit = (e) => { e.preventDefault(); const a = int($("#na")), b = int($("#nb")); if (!(a >= 1 && b <= 1309 && a < b)) return toast("اختر مدى بين 1 و1309"); NR = [a, b]; nileDraw(); };
    $("[data-all]", el).onclick = () => { NR = [1, 1309]; $("#na").value = 1; $("#nb").value = 1309; nileDraw(); };
    nileDraw(); const ro = new ResizeObserver(() => { const w = $("#ns").clientWidth; if (w && w !== ro.w) { ro.w = w; nileDraw(); } }); ro.observe($("#ns"));
  });
};

/* ---------- الكتاب والتوثيق ---------- */
V.sources = () => {
  const el = $("#v-sources"); el.innerHTML = `<h1>الكتاب والتوثيق</h1><p class="mute">يُحمَّل…</p>`;
  need(el, ["sources", "extraction-review", "historical-events"], () => {
    const s = D.sources, R = D["extraction-review"], ev = D["historical-events"], n = (k) => R.filter((r) => r.kind === k).length;
    el.innerHTML = `<div><h1>الكتاب والتوثيق</h1><p>${esc(s.book.title)}، ${esc(s.book.author)}. ${esc(s.book.edition)}</p></div>
    <div class="two"><div><h2>كيف قُرئت الجداول</h2><p>${esc(s.method.tables)}</p></div><div><h2>ما نوع تقويم الكتاب</h2><p>${esc(s.method.calendar)}</p></div><div><h2>التوقيعات</h2><p>${esc(s.method.events)}</p></div><div><h2>مشهد «في مثل هذا اليوم»</h2><p>الحوادث وتواريخها من الكتاب، وعناوينها القصيرة صياغة حديثة. أسماء العصور وألوان السماء والمباني من إعداد الموقع، وشكل القمر محسوب من يوم الشهر.</p></div><div><h2>الحقوق</h2><p>${esc(s.rights)}</p></div></div>
    <div><h2>مصادر أخرى بجانب الكتاب</h2><p>تُعرض منفصلة ولا تغيّر جداول الكتاب ولا نصوصه.</p><div class="scroll"><table><thead><tr><th>المصدر</th><th>يغطي</th><th>فائدته</th></tr></thead><tbody>${Object.values(O.BOOKS).map((b) => `<tr><td><a href="https://shamela.ws/book/${b.id}" target="_blank" rel="noopener">${b.n}</a><br>${b.a}</td><td>${b.r}</td><td>${b.s}</td></tr>`).join("")}<tr><td>تقويم أم القرى</td><td>1300–1500هـ</td><td>التقويم الرسمي في السعودية، من مكتبة التواريخ في المتصفح</td></tr><tr><td>التاريخ الإسلامي<br>محمود شاكر السوري (ت 1436هـ)</td><td>إلى 1412هـ</td><td>يفتح الجزء المناسب لكل سنة من نسختك أنت، ولا يُنشر نصه لأن حقوقه محفوظة. مواضع السنين قُرئت من فهارس الأجزاء ورؤوس فصولها. وهو غير الأديب المصري محمود محمد شاكر</td></tr></tbody></table></div>
    <p id="ofs"></p><p><b>حوادث العالم:</b> ${D["world-events"]?.length ?? 278} حادثة اختارها الموقع من خارج الكتاب وصاغ عناوينها. قوبل كل تاريخ على حدة بصفحات الأيام في ويكيبيديا اليابانية (<a href="https://github.com/geocol/data-days" target="_blank" rel="noopener">data-days</a>) أو بصفحة الحادثة أو جدول تاريخ الطب في ويكيبيديا الإنجليزية. وما اختلف المصدران في يومه أُثبت بشهره أو سنته فقط. والاختيار لا يدعي الشمول.</p><p class="mute">نصوص الحوليات الرقمية من <a href="https://github.com/OpenITI" target="_blank" rel="noopener">مدونة OpenITI</a> برخصة <a href="https://creativecommons.org/licenses/by-nc-sa/4.0/deed.ar" target="_blank" rel="noopener">CC BY-NC-SA 4.0</a>: النسبة إلى المصدر، ولا استعمال تجاري، والترخيص بالمثل. وتخضع ملفات <span dir="ltr">annals.json</span> و<span dir="ltr">month-firsts.json</span> المستخرجة منها للرخصة نفسها.</p></div>
    <div class="note"><h2>نسختك من الكتاب</h2><p>اختر ملف PDF مرة واحدة ليفتح زر «صفحة الكتاب» الصفحة المقصودة. يبقى الملف على جهازك ولا يُرفع إلى أي مكان.</p><div class="row" id="bk"></div></div>
    <div><h2>قائمة المراجعة</h2><p class="mute">${n("misprint")} خانة خالفت بقية صفها، و${n("missing")} خانة ساقطة، و${n("unclear")} خانات غير واضحة في المسح، من 72,000 خانة. وفي التوقيعات ${nf(ev.filter((e) => !e.v).length)} نصًا ينتظر المراجعة بالعين.</p><div class="scroll"><table><thead><tr><th>السنة والشهر</th><th>الملاحظة</th><th>الصفحة</th></tr></thead><tbody>${R.map((r) => `<tr><td>${E.H[r.m - 1]} ${r.y}</td><td>${esc(revText(r))}</td><td><button class="lk" data-page="${r.p}">${r.p}</button></td></tr>`).join("")}</tbody></table></div></div>
    <div><h2>للمقارنة</h2><ul>${s.links.map((l) => `<li><a href="${esc(l.url)}" target="_blank" rel="noopener">${esc(l.name)}</a>: ${esc(l.use)}</li>`).join("")}</ul></div>`;
    bookBtns();
    load("month-firsts").then((F) => { const n = F.length, c = (k) => Math.round((F.filter((r) => Math.abs(r[3]) <= k).length / n) * 100); $("#ofs").textContent = `نص المؤرخون على يوم أول الشهر في ${n} موضعًا، أغلبها عند المقريزي بين 800 و844هـ. وافق حساب الكتاب ${c(0)}% منها تمامًا، و${c(1)}% في حدود يوم واحد. وهذا مقياس عملي لدقة التحويل عند مقابلة تاريخ مؤرَّخ بالرؤية.`; }).catch(() => {});
  });
};
async function bookBtns() { const h = await B.has(), el = $("#bk"); if (el) el.innerHTML = `<label class="b">${h ? "استبدل الملف" : "اختر ملف الكتاب"}<input type="file" accept="application/pdf" data-book hidden></label>${h ? `<button class="b" data-page="33">افتح الكتاب</button><button class="b" data-forget>احذفه من هذا الجهاز</button>` : ""}`; }
let pg = 33;
async function openPage(p) {
  pg = p; const d = $("#dlg"); if (!d.open) d.showModal();
  if (!(await B.has())) { d.innerHTML = `<h2>ص ${p}</h2><p>لا توزّع النسخة المصورة مع البرنامج لأن حقوق الطبعة محفوظة. اختر ملفك من الكتاب مرة واحدة، ويبقى على هذا الجهاز وحده.</p><div class="row" style="padding-top:12px"><label class="b p">اختر ملف الكتاب<input type="file" accept="application/pdf" data-book hidden></label><button class="b" data-x>إغلاق</button></div>`; return; }
  d.innerHTML = `<div class="row" style="justify-content:space-between;padding-bottom:10px"><b>ص ${p}</b><span class="row"><button class="b" data-pg="-1">السابقة</button><button class="b" data-pg="1">التالية</button><button class="b" data-x>إغلاق</button></span></div><p class="mute">تُفتح الصفحة…</p><canvas></canvas>`;
  try { await B.draw($("canvas", d), p); if (pg === p) $("p", d)?.remove(); } catch (e) { const m = $("p", d); if (m) { m.className = "err"; m.textContent = e.message || "تعذر فتح الصفحة."; } }
}
document.addEventListener("click", async (e) => {
  const t = e.target.closest("button"); if (!t) return;
  if (t.dataset.page) openPage(Number(t.dataset.page)); if (t.dataset.pg) openPage(Math.max(1, Math.min(1594, pg + Number(t.dataset.pg)))); if ("x" in t.dataset) $("#dlg").close();
  if ("forget" in t.dataset) { await B.forget(); bookBtns(); toast("حُذف الملف من هذا الجهاز"); } if ("retry" in t.dataset) { const k = t.closest("main>section").id.slice(2); V[k](); }
});
document.addEventListener("change", async (e) => { if (!("book" in (e.target.dataset || {}))) return; const f = e.target.files[0]; if (!f) return; await B.use(f); bookBtns(); if ($("#dlg").open) openPage(pg); else toast("حُفظ الكتاب على هذا الجهاز"); });

/* ---------- المظهر والتشغيل ---------- */
const dark = () => { const t = document.documentElement.dataset.theme; return t ? t === "dark" : matchMedia("(prefers-color-scheme:dark)").matches; };
const icon = () => ($("#theme").innerHTML = dark() ? `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="4.5"/><path d="M12 1v3M12 20v3M1 12h3M20 12h3M4.2 4.2l2 2M17.8 17.8l2 2M4.2 19.8l2-2M17.8 6.2l2-2"/></svg>` : `<svg viewBox="0 0 24 24" fill="currentColor"><path d="M20 14.5A8.5 8.5 0 0 1 9.5 4 8.5 8.5 0 1 0 20 14.5z"/></svg>`);
if (framed) $("#theme").hidden = true; else { const t = mem.get("theme"); if (t) document.documentElement.dataset.theme = t; }
$("#theme").onclick = () => { const t = dark() ? "light" : "dark"; document.documentElement.dataset.theme = t; mem.set("theme", t); icon(); }; icon();
route();
if ("serviceWorker" in navigator && !framed && (location.protocol === "https:" || location.hostname === "localhost")) navigator.serviceWorker.register("sw.js").catch(() => {});
