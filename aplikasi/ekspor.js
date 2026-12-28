'use strict';
// Membuat berkas Excel (.xlsx) dan PDF langsung di HP.
const TABEL_CRC = Uint32Array.from({ length: 256 }, (_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; return c >>> 0; });
const crc = (b) => { let c = 0xFFFFFFFF; for (const x of b) c = TABEL_CRC[(c ^ x) & 255] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; };
function zip(berkas) {
  const e = new TextEncoder(), bagian = [], pusat = []; let pos = 0;
  for (const [nama, teks] of Object.entries(berkas)) {
    const n = e.encode(nama), d = e.encode(teks), k = crc(d);
    const kepala = (tanda, ekstra) => { const v = new DataView(new ArrayBuffer(ekstra ? 46 : 30)); let o = 0; const u2 = (x) => { v.setUint16(o, x, true); o += 2; }, u4 = (x) => { v.setUint32(o, x, true); o += 4; };
      u4(tanda); if (ekstra) u2(20); u2(20); u2(0x800); u2(0); u2(0); u2(0x21); u4(k); u4(d.length); u4(d.length); u2(n.length); u2(0);
      if (ekstra) { u2(0); u2(0); u2(0); u4(0); u4(pos); } return new Uint8Array(v.buffer); };
    pusat.push(kepala(0x02014b50, true), n); bagian.push(kepala(0x04034b50, false), n, d); pos += 30 + n.length + d.length;
  }
  const besar = pusat.reduce((a, b) => a + b.length, 0), v = new DataView(new ArrayBuffer(22)), j = Object.keys(berkas).length;
  v.setUint32(0, 0x06054b50, true); v.setUint16(8, j, true); v.setUint16(10, j, true); v.setUint32(12, besar, true); v.setUint32(16, pos, true);
  return new Blob([...bagian, ...pusat, v.buffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
}
// baris: larik nilai; teks, angka, atau { persen: 0.94 }. Baris ke-(kepala) dicetak tebal.
function buatExcel(baris, kepala, lebar) {
  const x = (s) => String(s).replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const sel = (v, r, c) => { const a = String.fromCharCode(65 + c) + (r + 1), g = r === kepala ? 2 : r === 0 ? 1 : 0;
    if (v === '' || v == null) return '';
    if (typeof v === 'object') return `<c r="${a}" s="3"><v>${v.persen}</v></c>`;
    return typeof v === 'number' ? `<c r="${a}" s="${g}"><v>${v}</v></c>` : `<c r="${a}" s="${g}" t="inlineStr"><is><t xml:space="preserve">${x(v)}</t></is></c>`; };
  const X = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>', S = 'http://schemas.openxmlformats.org/spreadsheetml/2006/main', R = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships', P = 'http://schemas.openxmlformats.org/package/2006/', V = 'application/vnd.openxmlformats-officedocument.spreadsheetml.';
  return zip({
    '[Content_Types].xml': `${X}<Types xmlns="${P}content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="${V}sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="${V}worksheet+xml"/><Override PartName="/xl/styles.xml" ContentType="${V}styles+xml"/></Types>`,
    '_rels/.rels': `${X}<Relationships xmlns="${P}relationships"><Relationship Id="r1" Type="${R}/officeDocument" Target="xl/workbook.xml"/></Relationships>`,
    'xl/workbook.xml': `${X}<workbook xmlns="${S}" xmlns:r="${R}"><sheets><sheet name="Rekap" sheetId="1" r:id="r1"/></sheets></workbook>`,
    'xl/_rels/workbook.xml.rels': `${X}<Relationships xmlns="${P}relationships"><Relationship Id="r1" Type="${R}/worksheet" Target="worksheets/sheet1.xml"/><Relationship Id="r2" Type="${R}/styles" Target="styles.xml"/></Relationships>`,
    'xl/styles.xml': `${X}<styleSheet xmlns="${S}"><fonts count="3"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="14"/><name val="Calibri"/></font><font><b/><sz val="11"/><name val="Calibri"/></font></fonts><fills count="3"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FFF1E6CF"/></patternFill></fill></fills><borders count="1"><border/></borders><cellStyleXfs count="1"><xf/></cellStyleXfs><cellXfs count="4"><xf/><xf fontId="1" applyFont="1"/><xf fontId="2" fillId="2" applyFont="1" applyFill="1"/><xf numFmtId="9" applyNumberFormat="1"/></cellXfs></styleSheet>`,
    'xl/worksheets/sheet1.xml': `${X}<worksheet xmlns="${S}"><cols>${lebar.map((w, i) => `<col min="${i + 1}" max="${i + 1}" width="${w}" customWidth="1"/>`).join('')}</cols><sheetData>${baris.map((b, r) => `<row r="${r + 1}">${b.map((v, c) => sel(v, r, c)).join('')}</row>`).join('')}</sheetData></worksheet>`,
  });
}
let pustakaJanji;
const muatSkrip = (src) => new Promise((ok, gagal) => { const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = () => { s.remove(); gagal(new Error('Gagal memuat ' + src)); }; document.head.append(s); });
const muatPdf = () => pustakaJanji ||= muatSkrip('pustaka/jspdf.js').then(() => muatSkrip('pustaka/autotable.js')).catch((e) => { pustakaJanji = null; throw e; });
async function buatPdf({ judul, info, kepala, baris, kolom, foto }) {
  await muatPdf();
  const d = new jspdf.jsPDF({ format: 'a4' });
  d.setTextColor(46, 27, 14); d.setFont('helvetica', 'bold'); d.setFontSize(17); d.text(judul, 14, 19);
  d.setFont('helvetica', 'normal'); d.setFontSize(10.5);
  const teks = d.splitTextToSize(info.join('\n'), 180); d.text(teks, 14, 27);
  d.autoTable({
    head: [kepala], body: baris, startY: 29 + teks.length * 5, theme: 'plain', columnStyles: kolom, margin: { bottom: 18 }, rowPageBreak: 'avoid',
    styles: { fontSize: 10, textColor: [46, 27, 14], cellPadding: 2.6, valign: 'middle', lineColor: [230, 217, 191], lineWidth: { bottom: 0.2 }, minCellHeight: foto ? 30 : 0 },
    headStyles: { fillColor: [241, 230, 207], fontStyle: 'bold', minCellHeight: 0 },
    didDrawCell: (s) => {
      if (!foto || s.section !== 'body' || s.column.index !== 0 || !foto[s.row.index]) return;
      const g = d.getImageProperties(foto[s.row.index]), k = Math.min(26 / g.width, 26 / g.height), w = g.width * k, h = g.height * k;
      d.addImage(foto[s.row.index], 'JPEG', s.cell.x + 1 + (26 - w) / 2, s.cell.y + 2 + (26 - h) / 2, w, h);
    },
  });
  const n = d.getNumberOfPages();
  for (let i = 1; i <= n; i++) { d.setPage(i); d.setFontSize(9); d.setTextColor(107, 85, 64); d.text(`SIAP, halaman ${i} dari ${n}`, 14, 288); }
  return d.output('blob');
}
