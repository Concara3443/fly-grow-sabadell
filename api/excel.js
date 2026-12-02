// Hojas de calculo .xlsx sin dependencias: cabecera fija, filtros, anchos, texto ajustado y enlaces.
// Todo va como texto (inlineStr) o numero: nada de lo que escriba una persona puede ejecutarse como formula.
const zlib = require('zlib');

const x = (s) => String(s ?? '').replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f￾￿]/g, '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const col = (n) => { let s = ''; for (n += 1; n; n = Math.floor((n - 1) / 26)) s = String.fromCharCode(65 + ((n - 1) % 26)) + s; return s; };

function zip(ficheros) {
  const partes = [];
  const dir = [];
  let pos = 0;
  for (const [nombre, texto] of ficheros) {
    const d = Buffer.from(texto);
    const c = zlib.deflateRawSync(d);
    const n = Buffer.from(nombre);
    const h = Buffer.alloc(26);
    h.writeUInt16LE(20, 0); h.writeUInt16LE(0x0800, 2); h.writeUInt16LE(8, 4); h.writeUInt32LE(0x58210000, 6);
    h.writeUInt32LE(zlib.crc32(d), 10); h.writeUInt32LE(c.length, 14); h.writeUInt32LE(d.length, 18); h.writeUInt16LE(n.length, 22);
    const local = Buffer.concat([Buffer.from('PK\x03\x04', 'latin1'), h, n, c]);
    const cab = Buffer.alloc(14);
    cab.writeUInt32LE(pos, 10);
    dir.push(Buffer.concat([Buffer.from('PK\x01\x02\x14\x00', 'latin1'), h, cab, n]));
    partes.push(local);
    pos += local.length;
  }
  const d = Buffer.concat(dir);
  const fin = Buffer.alloc(18);
  fin.writeUInt16LE(dir.length, 4); fin.writeUInt16LE(dir.length, 6); fin.writeUInt32LE(d.length, 8); fin.writeUInt32LE(pos, 12);
  return Buffer.concat([...partes, d, Buffer.from('PK\x05\x06', 'latin1'), fin]);
}

// estilos: 0 normal, 1 cabecera, 2 texto ajustado arriba, 3 enlace, 4 titulo, 5 gris, 6 numero
const ESTILOS = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><fonts count="5"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><name val="Calibri"/></font><font><u/><sz val="11"/><color rgb="FF0563C1"/><name val="Calibri"/></font><font><b/><sz val="15"/><name val="Calibri"/></font><font><sz val="11"/><color rgb="FF666666"/><name val="Calibri"/></font></fonts><fills count="3"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FFE4ECF4"/></patternFill></fill></fills><borders count="2"><border><left/><right/><top/><bottom/><diagonal/></border><border><left/><right/><top/><bottom style="thin"><color rgb="FFBBC6D0"/></bottom><diagonal/></border></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="7"><xf numFmtId="0" xfId="0"/><xf numFmtId="0" xfId="0" fontId="1" fillId="2" borderId="1" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment vertical="center" wrapText="1"/></xf><xf numFmtId="0" xfId="0" borderId="1" applyBorder="1" applyAlignment="1"><alignment vertical="top" wrapText="1"/></xf><xf numFmtId="0" xfId="0" fontId="2" borderId="1" applyFont="1" applyBorder="1" applyAlignment="1"><alignment vertical="top" wrapText="1"/></xf><xf numFmtId="0" xfId="0" fontId="3" applyFont="1"/><xf numFmtId="0" xfId="0" fontId="4" applyFont="1"/><xf numFmtId="0" xfId="0" borderId="1" applyBorder="1" applyAlignment="1"><alignment horizontal="left" vertical="top"/></xf></cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>`;

// hojas: [{ nombre, titulo?, sub?, cols: [[titulo, ancho]], filas: [[valor | { t, url }]] }]
function libro(hojas) {
  const f = [];
  const rels = [];
  hojas.forEach((h, i) => {
    const enl = [];
    const celda = (v, r, c, est) => {
      const ref = `${col(c)}${r}`;
      if (v && typeof v === 'object') { if (/^(https?:\/\/|mailto:)/i.test(v.url || '')) { enl.push([ref, v.url]); return celda(v.t, r, c, 3); } return celda(v.t, r, c, est); }
      if (typeof v === 'number' && Number.isFinite(v)) return `<c r="${ref}" s="6"><v>${v}</v></c>`;
      return `<c r="${ref}" s="${est}" t="inlineStr"><is><t xml:space="preserve">${x(String(v ?? '').slice(0, 32000))}</t></is></c>`;
    };
    let r = 0;
    const filas = [];
    const pon = (celdas, alto) => filas.push(`<row r="${r}"${alto ? ` ht="${alto}" customHeight="1"` : ''}>${celdas.join('')}</row>`);
    if (h.titulo) { r++; pon([celda(h.titulo, r, 0, 4)], 24); r++; pon([celda(h.sub || '', r, 0, 5)]); r++; pon([]); }
    r++;
    const cab = r;
    pon(h.cols.map((c, k) => celda(c[0], r, k, 1)), 22);
    for (const fila of h.filas) { r++; const fr = fila.map((v, k) => celda(v, r, k, 2)); pon(fr); }
    const ult = col(h.cols.length - 1);
    f.push([`xl/worksheets/sheet${i + 1}.xml`, `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheetPr><pageSetUpPr fitToPage="1"/></sheetPr><sheetViews><sheetView workbookViewId="0"><pane ySplit="${cab}" topLeftCell="A${cab + 1}" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews><cols>${h.cols.map((c, k) => `<col min="${k + 1}" max="${k + 1}" width="${c[1]}" customWidth="1"/>`).join('')}</cols><sheetData>${filas.join('')}</sheetData>${h.filas.length ? `<autoFilter ref="A${cab}:${ult}${r}"/>` : ''}${enl.length ? `<hyperlinks>${enl.map((e, k) => `<hyperlink ref="${e[0]}" r:id="rId${k + 1}"/>`).join('')}</hyperlinks>` : ''}<pageMargins left="0.4" right="0.4" top="0.5" bottom="0.5" header="0.2" footer="0.2"/><pageSetup paperSize="9" orientation="landscape" fitToHeight="0"/></worksheet>`]);
    if (enl.length) f.push([`xl/worksheets/_rels/sheet${i + 1}.xml.rels`, `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${enl.map((e, k) => `<Relationship Id="rId${k + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/hyperlink" Target="${x(e[1])}" TargetMode="External"/>`).join('')}</Relationships>`]);
    rels.push(x(h.nombre.replace(/[\\/?*[\]:]/g, ' ').slice(0, 31)));
  });
  return zip([
    ['[Content_Types].xml', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>${hojas.map((h, i) => `<Override PartName="/xl/worksheets/sheet${i + 1}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`).join('')}</Types>`],
    ['_rels/.rels', '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>'],
    ['xl/workbook.xml', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets>${rels.map((n, i) => `<sheet name="${n}" sheetId="${i + 1}" r:id="rId${i + 1}"/>`).join('')}</sheets></workbook>`],
    ['xl/_rels/workbook.xml.rels', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${hojas.map((h, i) => `<Relationship Id="rId${i + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet${i + 1}.xml"/>`).join('')}<Relationship Id="rId${hojas.length + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>`],
    ['xl/styles.xml', ESTILOS],
    ...f,
  ]);
}
const mandar = (res, nombre, hojas) => {
  const b = libro(hojas);
  res.writeHead(200, { 'Content-Type': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', 'Content-Length': b.length, 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff', 'Content-Disposition': `attachment; filename="${nombre.replace(/[^\w.-]/g, '_')}"` });
  res.end(b);
};
module.exports = { libro, mandar };
