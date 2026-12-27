// CSV وملف Excel حقيقي بلا مكتبات
export const csv = (rows) => "\ufeff" + rows.map((r) => r.map((c) => { let s = String(c ?? ""); if (/^[=+\-@]/.test(s) && isNaN(s)) s = "'" + s; return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; }).join(",")).join("\r\n");
const T = new Uint32Array(256).map((_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c >>> 0; });
const crc = (b) => { let c = ~0; for (const x of b) c = T[(c ^ x) & 255] ^ (c >>> 8); return ~c >>> 0; };
const x = (s) => String(s ?? "").replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const col = (n) => (n > 25 ? col(Math.floor(n / 26) - 1) : "") + String.fromCharCode(65 + (n % 26));
function zip(files) {
  const e = new TextEncoder(), out = [], dir = []; let at = 0;
  for (const [name, text] of files) {
    const n = e.encode(name), b = e.encode(text), h = new DataView(new ArrayBuffer(30)), c = crc(b);
    h.setUint32(0, 0x04034b50, true); h.setUint16(4, 20, true); h.setUint16(6, 0x800, true); h.setUint16(12, 33, true); h.setUint32(14, c, true); h.setUint32(18, b.length, true); h.setUint32(22, b.length, true); h.setUint16(26, n.length, true);
    const d = new DataView(new ArrayBuffer(46)); d.setUint32(0, 0x02014b50, true); d.setUint16(4, 20, true); d.setUint16(6, 20, true); d.setUint16(8, 0x800, true); d.setUint16(14, 33, true); d.setUint32(16, c, true); d.setUint32(20, b.length, true); d.setUint32(24, b.length, true); d.setUint16(28, n.length, true); d.setUint32(42, at, true);
    out.push(new Uint8Array(h.buffer), n, b); dir.push(new Uint8Array(d.buffer), n); at += 30 + n.length + b.length;
  }
  const size = dir.reduce((s, b) => s + b.length, 0), z = new DataView(new ArrayBuffer(22)); z.setUint32(0, 0x06054b50, true); z.setUint16(8, files.length, true); z.setUint16(10, files.length, true); z.setUint32(12, size, true); z.setUint32(16, at, true);
  return new Blob([...out, ...dir, new Uint8Array(z.buffer)], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" });
}
export function xlsx(rows, name = "التواريخ") {
  const H = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n', M = "http://schemas.openxmlformats.org/spreadsheetml/2006/main", R = "http://schemas.openxmlformats.org/officeDocument/2006/relationships", P = "http://schemas.openxmlformats.org/package/2006/relationships";
  const body = rows.map((r, i) => `<row r="${i + 1}">${r.map((c, k) => typeof c === "number" ? `<c r="${col(k)}${i + 1}"><v>${c}</v></c>` : `<c r="${col(k)}${i + 1}" t="inlineStr"${i ? "" : ' s="1"'}><is><t xml:space="preserve">${x(c)}</t></is></c>`).join("")}</row>`).join("");
  return zip([
    ["[Content_Types].xml", `${H}<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/></Types>`],
    ["_rels/.rels", `${H}<Relationships xmlns="${P}"><Relationship Id="r1" Type="${R}/officeDocument" Target="xl/workbook.xml"/></Relationships>`],
    ["xl/workbook.xml", `${H}<workbook xmlns="${M}" xmlns:r="${R}"><sheets><sheet name="${x(name)}" sheetId="1" r:id="r1"/></sheets></workbook>`],
    ["xl/_rels/workbook.xml.rels", `${H}<Relationships xmlns="${P}"><Relationship Id="r1" Type="${R}/worksheet" Target="worksheets/sheet1.xml"/><Relationship Id="r2" Type="${R}/styles" Target="styles.xml"/></Relationships>`],
    ["xl/styles.xml", `${H}<styleSheet xmlns="${M}"><fonts count="2"><font><sz val="11"/><name val="Arial"/></font><font><b/><sz val="11"/><name val="Arial"/></font></fonts><fills count="2"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill></fills><borders count="1"><border/></borders><cellStyleXfs count="1"><xf/></cellStyleXfs><cellXfs count="2"><xf fontId="0" xfId="0"/><xf fontId="1" xfId="0" applyFont="1"/></cellXfs></styleSheet>`],
    ["xl/worksheets/sheet1.xml", `${H}<worksheet xmlns="${M}"><sheetViews><sheetView rightToLeft="1" workbookViewId="0"/></sheetViews><cols>${rows[0].map((_, k) => `<col min="${k + 1}" max="${k + 1}" width="24" customWidth="1"/>`).join("")}</cols><sheetData>${body}</sheetData></worksheet>`],
  ]);
}
export function save(blob, name) { const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = name; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); }
