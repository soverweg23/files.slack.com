// Controles: dode links, hreflang, taalschakelaar behoudt dezelfde pagina, NL blijft intact, ontbrekende vertaling wordt gemeld.
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
const DIST = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../dist');
const walk = (d) => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => e.isDirectory() ? walk(path.join(d, e.name)) : [path.join(d, e.name)]);
const htmls = walk(DIST).filter((f) => f.endsWith('.html'));
let fail = 0; const bad = (m) => { fail++; console.log('FAIL', m); };
for (const f of htmls) {
  const h = fs.readFileSync(f, 'utf8');
  for (const m of h.matchAll(/(?:href|src)="([^"#]+)(#[^"]*)?"/g)) {
    const u = m[1]; if (/^(https?:|mailto:|data:)/.test(u)) continue;
    const t = path.resolve(path.dirname(f), u); if (!fs.existsSync(t)) bad(`${path.relative(DIST, f)} -> ${u}`);
  }
  if (/\[\[[a-z.A-Z]+\]\]/.test(h)) bad('ontbrekende vertaalsleutel in ' + f);
  const lang = h.match(/<html lang="(\w+)"/)[1]; if (!/ id="main"/.test(h)) bad('geen main in ' + f);
  if (lang === 'en' && /Alle artikelen|Inloggen/.test(h)) bad('NL UI-tekst in EN-pagina ' + f);
  if (lang === 'nl' && /All articles|Log in</.test(h)) bad('EN UI-tekst in NL-pagina ' + f);
  // elke pagina: taalschakelaar heeft precies de actieve talen
  const sw = [...h.matchAll(/<a [^>]*data-lang="(\w+)"/g)].map((m) => m[1]); if (sw.join() !== 'nl,en') bad('taalschakelaar ' + f + ' ' + sw);
}
// ontbrekende vertaling mag niet in hreflang en moet melding tonen
const miss = fs.readFileSync(path.join(DIST, 'en/articles/douro-schalie-terrassen-en-oude-wijngaarden/index.html'), 'utf8');
if (!/not yet available in English/.test(miss)) bad('missing-notice ontbreekt');
if (/hreflang="en"/.test(miss.split('</head>')[0])) bad('hreflang=en voor ontbrekende vertaling');
if (!/hreflang="x-default"/.test(miss)) bad('x-default ontbreekt');
const out = fs.readFileSync(path.join(DIST, 'en/articles/wine-with-cheese-five-rules-of-thumb/index.html'), 'utf8');
if (!/may be out of date/.test(out)) bad('outdated-notice ontbreekt');
// NL intact: NL home bevat geen Engelse inhoud
const nl = fs.readFileSync(path.join(DIST, 'index.html'), 'utf8');
for (const w of ['Tasting notes', 'Subscriptions', 'Features & Interviews']) if (nl.includes(w)) bad('NL-home bevat EN: ' + w);
console.log(fail ? `${fail} fouten` : `ALLES OK (${htmls.length} pagina's gecontroleerd)`); process.exit(fail ? 1 : 0);
