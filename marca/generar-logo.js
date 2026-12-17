// Genera el logo de Ideanza en SVG (texto convertido a trazos) y PNG.
const fs = require('fs');
const path = require('path');
const opentype = require('opentype.js');

const OUT = process.argv[2];
fs.mkdirSync(OUT, { recursive: true });
const bold = opentype.parse(fs.readFileSync(path.join(__dirname, 'fonts/sora600.ttf')).buffer);
const reg = opentype.parse(fs.readFileSync(path.join(__dirname, 'fonts/sora400.ttf')).buffer);

const C = { tinta: '#1B1E3D', coral: '#FF5A3C', crema: '#F7F2EB', blanco: '#FFFFFF', gris: '#6B6F8A' };

// Wordmark "ideanza": la i sin punto + punto coral adelantado (la idea que avanza).
function wordmark(x, y, size, color, dotColor) {
  const p = bold.getPath('ıdeanza', x, y, size, { kerning: true });
  const bb = p.getBoundingBox();
  // posición del palo de la ı
  const ig = bold.charToGlyph('ı');
  const ip = ig.getPath(x, y, size).getBoundingBox();
  const stemW = ip.x2 - ip.x1;
  const r = stemW * 0.74;
  const cx = ip.x1 + stemW / 2 + r * 0.55;
  const cy = ip.y1 - r * 1.45;
  return {
    svg: `<path d="${p.toPathData(2)}" fill="${color}"/><circle cx="${cx.toFixed(2)}" cy="${cy.toFixed(2)}" r="${r.toFixed(2)}" fill="${dotColor}"/>`,
    x1: bb.x1, x2: Math.max(bb.x2, cx + r), y1: cy - r, y2: bb.y2,
  };
}

// Símbolo: la "i" con su punto saliendo hacia adelante y arriba, con estela.
function simbolo(x, y, s, bg, stem, dot, radius = 0.24) {
  const u = s / 100;
  const parts = [];
  if (bg) parts.push(`<rect x="${x}" y="${y}" width="${s}" height="${s}" rx="${s * radius}" fill="${bg}"/>`);
  // composición centrada en el cuadrado (bbox x 30–78, y 12–80 → centro 54,46)
  const X = (v) => x + (v - 4) * u, Y = (v) => y + (v + 4) * u;
  const sw = 14 * u;
  parts.push(`<rect x="${X(30)}" y="${Y(46)}" width="${sw}" height="${34 * u}" rx="${sw / 2}" fill="${stem}"/>`);
  parts.push(`<circle cx="${X(46)}" cy="${Y(36)}" r="${3.4 * u}" fill="${dot}" opacity="0.35"/>`);
  parts.push(`<circle cx="${X(55.5)}" cy="${Y(29.5)}" r="${5.4 * u}" fill="${dot}" opacity="0.6"/>`);
  parts.push(`<circle cx="${X(68)}" cy="${Y(22)}" r="${10 * u}" fill="${dot}"/>`);
  return parts.join('');
}

function texto(font, t, x, y, size, color, anchor = 'start', spacing = 0) {
  let p;
  if (spacing) {
    // letter-spacing manual
    const paths = [];
    let cx = x;
    for (const ch of t) {
      const g = font.charToGlyph(ch);
      paths.push(g.getPath(cx, y, size).toPathData(2));
      cx += (g.advanceWidth / font.unitsPerEm) * size + spacing;
    }
    const w = cx - spacing - x;
    if (anchor === 'middle') return texto(font, t, x - w / 2, y, size, color, 'start', spacing);
    return `<path d="${paths.join(' ')}" fill="${color}"/>`;
  }
  p = font.getPath(t, x, y, size);
  if (anchor === 'middle') {
    const w = font.getAdvanceWidth(t, size);
    p = font.getPath(t, x - w / 2, y, size);
  }
  return `<path d="${p.toPathData(2)}" fill="${color}"/>`;
}

const svg = (w, h, body, bg) =>
  `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">${bg ? `<rect width="100%" height="100%" fill="${bg}"/>` : ''}${body}</svg>`;

const files = {};

// 1. Logo horizontal (fondo transparente) y versión clara/oscura
function horizontal(textColor, dot, symBg, symStem, bg) {
  const wm = wordmark(0, 0, 120, textColor, dot);
  const h = 200, symS = 128, pad = 36;
  const wmW = wm.x2 - wm.x1, wmH = wm.y2 - wm.y1;
  const gap = 34;
  const W = pad * 2 + symS + gap + wmW;
  const tx = pad + symS + gap - wm.x1;
  const ty = (h - wmH) / 2 - wm.y1;
  const wm2 = wordmark(tx, ty, 120, textColor, dot);
  return svg(Math.ceil(W), h, simbolo(pad, (h - symS) / 2, symS, symBg, symStem, dot) + wm2.svg, bg);
}
files['ideanza-logo-horizontal.svg'] = horizontal(C.tinta, C.coral, C.tinta, C.blanco, null);
files['ideanza-logo-horizontal-claro.svg'] = horizontal(C.tinta, C.coral, C.tinta, C.blanco, C.crema);
files['ideanza-logo-horizontal-oscuro.svg'] = horizontal(C.blanco, C.coral, C.blanco, C.tinta, C.tinta);

// 2. Símbolo solo
files['ideanza-simbolo.svg'] = svg(512, 512, simbolo(0, 0, 512, C.tinta, C.blanco, C.coral));

// 3. Foto de perfil de la página de LinkedIn (400x400)
files['linkedin-logo-pagina.svg'] = svg(400, 400, simbolo(0, 0, 400, C.tinta, C.blanco, C.coral, 0));

// 4. Portada de LinkedIn de la página (1128x191) y del perfil personal (1584x396)
function portada(W, H, scale) {
  // El texto va a la derecha: LinkedIn tapa la esquina inferior izquierda con la foto.
  const size = 64 * scale, tagSize = 22 * scale;
  const tagTxt = 'Consultoría estratégica para emprendedores y pymes';
  const probe = wordmark(0, 0, size, C.blanco, C.coral);
  const wmW = probe.x2 - probe.x1, wmH = probe.y2 - probe.y1;
  const tagW = reg.getAdvanceWidth(tagTxt, tagSize);
  const right = W * 0.95;
  const blockH = wmH + 22 * scale + tagSize;
  const top = (H - blockH) / 2;
  const wm = wordmark(right - wmW - probe.x1, top - probe.y1, size, C.blanco, C.coral);
  const tag = texto(reg, tagTxt, right - tagW, top + wmH + 22 * scale + tagSize * 0.8, tagSize, '#C9CBE0');
  // estela que sube hacia el logotipo
  const x0 = right - Math.max(wmW, tagW) - 60 * scale;
  const deco = [[-0.30, 0.80, 4, 0.18], [-0.20, 0.64, 7, 0.3], [-0.10, 0.46, 11, 0.55], [0, 0.26, 17, 1]]
    .map(([fx, fy, r, o]) => `<circle cx="${x0 + fx * W * 0.5}" cy="${H * fy}" r="${r * scale}" fill="${C.coral}" opacity="${o}"/>`).join('');
  return svg(W, H, wm.svg + tag + deco, C.tinta);
}
files['linkedin-portada-pagina.svg'] = portada(1128, 191, 1);
files['linkedin-portada-perfil.svg'] = portada(1584, 396, 1.75);

for (const [n, s] of Object.entries(files)) fs.writeFileSync(path.join(OUT, n), s);
console.log(Object.keys(files).join('\n'));
