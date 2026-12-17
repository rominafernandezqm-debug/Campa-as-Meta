#!/usr/bin/env node
// Publica posts en tu perfil de LinkedIn con la API oficial (gratis).
// Necesita un token con los permisos: openid, profile, w_member_social.
// Guía completa: linkedin/README.md
//
// Uso:
//   node linkedin/publicar.js --yo                 Comprueba el token y muestra tu nombre
//   node linkedin/publicar.js --lista              Lista los posts de posts-linkedin.md
//   node linkedin/publicar.js --post 1 --prueba    Muestra el post 1 sin publicarlo
//   node linkedin/publicar.js --post 1             Publica el post 1
//   node linkedin/publicar.js --texto "Hola"       Publica un texto suelto

const fs = require('fs');
const path = require('path');

const TOKEN = process.env.LINKEDIN_TOKEN;
const API = 'https://api.linkedin.com';
const POSTS_FILE = path.join(__dirname, 'posts-linkedin.md');

// LinkedIn exige una versión de API (AAAAMM). Usamos la de hace 2 meses,
// que siempre está vigente. Se puede forzar con LINKEDIN_VERSION=202611.
function apiVersion() {
  if (process.env.LINKEDIN_VERSION) return process.env.LINKEDIN_VERSION;
  const d = new Date();
  d.setUTCDate(1);
  d.setUTCMonth(d.getUTCMonth() - 2);
  return `${d.getUTCFullYear()}${String(d.getUTCMonth() + 1).padStart(2, '0')}`;
}

function args() {
  const a = process.argv.slice(2);
  const get = (k) => {
    const i = a.indexOf(k);
    return i >= 0 ? a[i + 1] : undefined;
  };
  return {
    yo: a.includes('--yo'),
    lista: a.includes('--lista'),
    prueba: a.includes('--prueba'),
    post: get('--post'),
    texto: get('--texto'),
  };
}

// Lee los posts del archivo Markdown: cada post empieza con "## Post N".
// El texto a publicar es lo que hay dentro del bloque ```text ... ```.
function leerPosts() {
  const md = fs.readFileSync(POSTS_FILE, 'utf8');
  const posts = [];
  for (const sec of md.split(/^(?=## Post \d+)/m)) {
    const cab = sec.match(/^## (Post (\d+)[^\n]*)/);
    const bloque = sec.match(/```text\n([\s\S]*?)```/);
    if (cab && bloque) posts.push({ n: Number(cab[2]), titulo: cab[1], texto: bloque[1].trim() });
  }
  return posts;
}

// LinkedIn usa un formato propio ("little text"): hay que escapar ciertos
// caracteres. Los #hashtags se convierten para que sigan siendo enlazables.
function formatear(texto) {
  const partes = texto.split(/(#[\p{L}\p{N}_]+)/u);
  return partes
    .map((p) => {
      if (/^#[\p{L}\p{N}_]+$/u.test(p)) return `{hashtag|\\#|${p.slice(1)}}`;
      return p.replace(/[\\|{}@\[\]()<>#*_~]/g, (c) => '\\' + c);
    })
    .join('');
}

async function llamar(metodo, ruta, cuerpo) {
  const res = await fetch(API + ruta, {
    method: metodo,
    headers: {
      Authorization: `Bearer ${TOKEN}`,
      'LinkedIn-Version': apiVersion(),
      'X-Restli-Protocol-Version': '2.0.0',
      'Content-Type': 'application/json',
    },
    body: cuerpo ? JSON.stringify(cuerpo) : undefined,
  });
  const txt = await res.text();
  if (!res.ok) {
    let ayuda = '';
    if (res.status === 401) ayuda = '\n→ El token no es válido o venció (dura 60 días). Genera uno nuevo.';
    if (res.status === 403) ayuda = '\n→ Al token le falta el permiso w_member_social. Revisa que la app tenga "Share on LinkedIn".';
    if (res.status === 426) ayuda = '\n→ Versión de API no aceptada. Prueba con LINKEDIN_VERSION=AAAAMM (un mes reciente).';
    throw new Error(`LinkedIn respondió ${res.status}: ${txt}${ayuda}`);
  }
  return { res, data: txt ? JSON.parse(txt) : null };
}

async function quienSoy() {
  const { data } = await llamar('GET', '/v2/userinfo');
  return data; // { sub, name, email?, ... }
}

async function publicar(texto) {
  const yo = await quienSoy();
  const { res } = await llamar('POST', '/rest/posts', {
    author: `urn:li:person:${yo.sub}`,
    commentary: formatear(texto),
    visibility: 'PUBLIC',
    distribution: { feedDistribution: 'MAIN_FEED', targetEntities: [], thirdPartyDistributionChannels: [] },
    lifecycleState: 'PUBLISHED',
    isReshareDisabledByAuthor: false,
  });
  const id = res.headers.get('x-restli-id');
  console.log(`✅ Publicado como ${yo.name}.`);
  if (id) console.log(`   Ver: https://www.linkedin.com/feed/update/${id}/`);
}

async function main() {
  const o = args();

  if (o.lista) {
    for (const p of leerPosts()) console.log(`${p.titulo}  (${p.texto.length} caracteres)`);
    return;
  }

  let texto = o.texto;
  if (o.post) {
    const p = leerPosts().find((x) => x.n === Number(o.post));
    if (!p) throw new Error(`No encontré el post ${o.post} en posts-linkedin.md`);
    texto = p.texto;
  }

  if (texto && texto.length > 3000) throw new Error(`El post tiene ${texto.length} caracteres; el máximo de LinkedIn es 3000.`);

  if (o.prueba) {
    console.log('--- Vista previa (no se publica) ---\n' + (texto || '(sin texto)'));
    return;
  }

  if (!TOKEN) throw new Error('Falta el token. Ejecuta: export LINKEDIN_TOKEN="tu_token"  (ver linkedin/README.md)');

  if (o.yo) {
    const yo = await quienSoy();
    console.log(`✅ Conectada a LinkedIn como: ${yo.name}`);
    return;
  }

  if (!texto) {
    console.log('Indica qué publicar: --post N o --texto "..."  (usa --lista para ver los posts)');
    return;
  }
  await publicar(texto);
}

main().catch((e) => {
  console.error('❌ ' + e.message);
  process.exit(1);
});
