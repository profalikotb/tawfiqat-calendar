// «في مثل هذا اليوم»: مشهد ليلي بهلال يوافق يوم الشهر، وحوادث الكتاب في اليوم نفسه
import * as E from "./engine.js";

export function matches(L, j) {
  const h = E.j2h(j), f = E.j2f(j), out = [];
  for (const e of L) {
    if (!e.d) continue;
    const g = (e.g ??= E.j2f(E.h2j(e.y, e.m, e.d))), a = e.m === h.m && e.d === h.d, b = g.m === f.m && g.d === f.d;
    if (a || b) out.push({ e, by: a ? "h" : "f" });
  }
  return out.sort((x, y) => (x.by === "h" ? 0 : 1) - (y.by === "h" ? 0 : 1) || x.e.y - y.e.y);
}
// أقرب يوم له عنوان إن خلا اليوم
export function pick(L, j) {
  for (let k = 0; k < 12; k++) for (const s of k ? [k, -k] : [0]) { const m = matches(L, j + s).filter((x) => x.e.h); if (m.length) return { list: m, off: s }; }
  return { list: [], off: 0 };
}

const lune = (d, r) => {
  const p = (d - 0.5) / 29.53, k = Math.cos(2 * Math.PI * p), wax = p < 0.5, rx = Math.max(0.5, Math.abs(k) * r).toFixed(1);
  return `<path transform="scale(${wax ? 1 : -1},1)" d="M0 ${-r}A${r} ${r} 0 0 1 0 ${r}A${rx} ${r} 0 0 ${k > 0 ? 0 : 1} 0 ${-r}Z" fill="#fdf3cf"/>`;
};
const rnd = (s) => () => ((s = (s * 16807) % 2147483647) / 2147483647);
const minaret = (x, h, s = 1) => `<g transform="translate(${x},${460 - h}) scale(${s})"><path d="M-9 ${h / s}V60h-5v-8h5V22h-4v-6h26v6h-4v30h5v8h-5V${h / s}z"/><path d="M-6 16C-6 4 0 0 4 -8c4 8 10 12 10 24z"/><path d="M4 -8v-16" stroke="#e0b84a" stroke-width="2.5" fill="none"/><path d="M8.500 -33a7 7 0 1 1-7.500-6 5.500 5.500 0 1 0 7.500 6z" fill="#e0b84a"/></g>`;
const dome = (x, w, h) => `<path d="M${x - w} 462v-34h8C${x - w + 4} ${428 - h * 0.75} ${x - 8} ${428 - h * 0.85} ${x} ${428 - h}C${x + 8} ${428 - h * 0.85} ${x + w - 4} ${428 - h * 0.75} ${x + w - 8} 428h8v34z"/><path d="M${x} ${428 - h}v-16" stroke="#e0b84a" stroke-width="2.500"/>`;

/** مشهد متجه: يستعمل نفسه في الصفحة وفي بطاقة المشاركة */
export function scene(d, W = 1200, H = 520) {
  const r = rnd(d * 97 + 13), g = H - 520, stars = Array.from({ length: Math.round((W * H) / 9000) }, (_, i) => `<circle class="st${i % 3}" cx="${(r() * W).toFixed(0)}" cy="${(r() * (H - 190)).toFixed(0)}" r="${(0.7 + r() * 1.7).toFixed(1)}"/>`).join(""), mx = W < 800 ? 128 : 190, my = W < 800 ? 92 : 150, R = W < 800 ? 56 : 78;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" preserveAspectRatio="xMidYMax slice" aria-hidden="true"><defs><linearGradient id="sk" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#061a1c"/><stop offset=".55" stop-color="#0d3f38"/><stop offset=".86" stop-color="#2f6b4f"/><stop offset="1" stop-color="#b98a35"/></linearGradient><radialGradient id="gl"><stop offset="0" stop-color="#fdf3cf" stop-opacity=".5"/><stop offset="1" stop-color="#fdf3cf" stop-opacity="0"/></radialGradient><linearGradient id="nl" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#c79a3f"/><stop offset="1" stop-color="#1b4b41"/></linearGradient></defs>
<rect width="${W}" height="${H}" fill="url(#sk)"/><g fill="#fff8e0">${stars}</g>
<g class="moon" transform="translate(${mx},${my})"><circle r="${R * 2.4}" fill="url(#gl)"/><circle r="${R}" fill="#0b2f2c"/>${lune(d, R)}</g>
<g transform="translate(${W / 2 - 600},${g})"><g fill="#1f5140"><path d="M-700 470H1900V424L1130 424 1010 318 905 424 860 424 792 356 726 424H-700z"/></g>
<g fill="#0a2b25">${dome(330, 92, 92)}${dome(190, 46, 46)}${dome(478, 46, 46)}${minaret(236, 250)}${minaret(420, 285, 1.1)}${minaret(92, 170, 0.8)}${minaret(610, 200, 0.85)}<path d="M-700 520V446H150v-18h30v18h70v-22h170v22h110v-26h26v26h60v-14h40v14h1200v74z"/></g>
<rect x="-700" y="462" width="2600" height="58" fill="url(#nl)"/><path class="wv" d="M120 482h180M380 496h230M700 480h150M930 498h210M-300 492h260M1250 484h240" stroke="#f1cf7a" stroke-width="3" stroke-linecap="round" opacity=".55"/></g></svg>`;
}

const wrap = (x, t, w) => { const out = []; let l = ""; for (const s of t.split(" ")) { const n = l ? l + " " + s : s; if (x.measureText(n).width > w && l) { out.push(l); l = s; } else l = n; } return [...out, l]; };
/** بطاقة PNG بمقاس 1080×1350 للمشاركة */
export async function card({ j, item }) {
  const e = item.e, h = E.j2h(E.h2j(e.y, e.m, e.d)), W = 1080, H = 1350, c = document.createElement("canvas"); c.width = W; c.height = H;
  await Promise.all([document.fonts.load("700 80px Amiri", "محرم 1"), document.fonts.load("400 34px Plex", "محرم 1"), document.fonts.load("600 34px Plex", "محرم 1")]);
  const im = new Image(), x = c.getContext("2d"); im.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(scene(E.j2h(j).d, W, H)); await im.decode(); x.drawImage(im, 0, 0, W, H);
  x.direction = "rtl"; x.textAlign = "right"; x.fillStyle = "#f1cf7a"; x.font = "600 38px Plex, sans-serif"; x.fillText("في مثل هذا اليوم", W - 80, 120);
  x.fillStyle = "#fff"; x.font = "700 64px Amiri, serif"; x.fillText(`${h.d} ${E.H[h.m - 1]}`, W - 80, 215);
  let s = 104, L; do { x.font = `700 ${s}px Amiri, serif`; L = wrap(x, e.h, W - 160); s -= 6; } while (L.length > 3 && s > 60); s += 6;
  let y = 480; for (const l of L) { x.fillText(l, W - 80, y); y += s * 1.32; }
  x.fillStyle = "#f1cf7a"; x.font = "600 42px Plex, sans-serif"; x.fillText(`سنة ${e.y}هـ، ${E.fmt("f", e.g)}`, W - 80, y + 10);
  x.fillStyle = "#fff"; x.font = "400 30px Plex, sans-serif"; x.textAlign = "center"; x.fillText(`المرجع: التوفيقات الإلهامية، ص ${e.p}`, W / 2, H - 14);
  return new Promise((ok) => c.toBlob(ok, "image/png"));
}
