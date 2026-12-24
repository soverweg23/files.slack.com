// Perswijn meertalig concept: statische site-generator (geen dependencies).
// Gebruik: node scripts/build.mjs   ->  schrijft naar dist/
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SRC = path.join(ROOT, 'src');
const DIST = path.join(ROOT, 'dist');
const J = (p) => JSON.parse(fs.readFileSync(path.join(SRC, p), 'utf8'));

const cfg = J('config/languages.json');
const LANGS = Object.entries(cfg.languages).filter(([, v]) => v.enabled).map(([k]) => k);
const DEFAULT = cfg.default;
const locales = Object.fromEntries(LANGS.map((l) => [l, J(`locales/${l}.json`)]));
const articles = J('content/articles.json');
const wines = J('content/wines.json');
const live = J('content/live.json').items;
const events = J('content/events.json');
const subs = J('content/subscriptions.json').plans;
const glossary = J('content/glossary.json');
const logo = fs.readFileSync(path.join(SRC, 'assets/logo.svg.html'), 'utf8');

// ---------- helpers ----------
const esc = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const get = (obj, key) => key.split('.').reduce((o, k) => (o == null ? o : o[k]), obj);
const fmt = (s, vars = {}) => s.replace(/\{(\w+)\}/g, (_, k) => vars[k] ?? `{${k}}`);
function T(lang) {
  return (key, vars) => {
    const v = get(locales[lang], key);
    if (v == null) { missingKeys.push(`${lang}:${key}`); return `[[${key}]]`; }
    return vars ? fmt(v, vars) : v;
  };
}
const missingKeys = [];

// Route -> pad (zonder index.html) per taal
const routeDir = (lang, route, ...rest) => {
  const prefix = cfg.languages[lang].prefix;
  const base = cfg.routes[route]?.[lang] ?? '';
  return [prefix, base, ...rest].filter(Boolean).join('/');
};
const fileOf = (dir) => (dir ? `${dir}/index.html` : 'index.html');
function rel(fromFile, toFile) {
  const r = path.posix.relative(path.posix.dirname(fromFile), toFile);
  return r || path.posix.basename(toFile);
}

// Vertaalstatus: afgeleid, nooit handmatig "gepubliceerd" claimen
function statusOf(entity, lang) {
  if (lang === DEFAULT) return 'source';
  const tr = entity.translations?.[lang] ?? (entity[lang] && entity.nl ? entity[lang] : null);
  if (!tr) return 'missing';
  if (tr.status === 'draft') return 'draft';
  const srcRev = entity.nl.rev ?? entity.rev ?? 1;
  return (tr.sourceRev ?? 0) < srcRev ? 'outdated' : 'published';
}
const wineEntity = (w) => ({ id: w.id, rev: w.rev, nl: { rev: w.rev, ...w.nl }, translations: w.en ? { en: w.en } : {} });

// ---------- gegevensmodel ----------
const catKeys = ['background', 'columns', 'food', 'news', 'tasted', 'travel', 'knowledge'];
const articleModel = articles.map((a) => {
  const perLang = {};
  for (const l of LANGS) {
    const st = statusOf(a, l);
    const src = a.nl;
    const tr = l === DEFAULT ? src : a.translations[l];
    perLang[l] = { status: st, slug: tr?.slug ?? src.slug, data: tr ?? null };
  }
  return { ...a, perLang };
});
const wineModel = wines.map((w) => {
  const ent = wineEntity(w);
  const perLang = {};
  for (const l of LANGS) perLang[l] = { status: statusOf(ent, l), slug: w.nl.slug, data: l === DEFAULT ? w.nl : w.en ?? null };
  return { ...w, perLang };
});

// ---------- weergave-onderdelen ----------
const dateFmt = (iso, lang) => new Date(iso + 'T12:00:00Z').toLocaleDateString(lang === 'nl' ? 'nl-NL' : 'en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
const money = (s, lang) => (lang === 'nl' ? `€ ${s}` : `€${s.replace(',', '.')}`);

function art(hue, cls = '') {
  const h2 = (hue + 28) % 360;
  return `<div class="art ${cls}" aria-hidden="true" style="--h1:${hue};--h2:${h2}"><svg viewBox="0 0 120 80" preserveAspectRatio="xMidYMid slice"><circle cx="86" cy="26" r="30"/><circle cx="30" cy="66" r="22"/><path d="M0 62 C30 42 60 78 120 50 V80 H0Z"/></svg></div>`;
}

function renderBlocks(blocks) {
  let out = '';
  for (let i = 0; i < blocks.length; i++) {
    const b = blocks[i];
    if (b.t === 'p') out += `<p>${esc(b.x)}</p>`;
    else if (b.t === 'h2') out += `<h2>${esc(b.x)}</h2>`;
    else if (b.t === 'quote') out += `<blockquote><p>${esc(b.x)}</p></blockquote>`;
    else if (b.t === 'list') out += `<ul>${b.items.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>`;
  }
  return out;
}

// ---------- pagina-contexten en layout ----------
const pages = []; // { lang, file, route, entityKey, ... } voor hreflang en vertaalbeheer

function layout(ctx, { title, description, body, route, alt, noindex, jsonld, bodyClass = '' }) {
  const { lang, file } = ctx;
  const t = T(lang);
  const L = cfg.languages[lang];
  const href = (to) => rel(file, to);
  const home = (l) => fileOf(routeDir(l, 'home'));
  const navItems = [
    ['articles', t('nav.articles'), fileOf(routeDir(lang, 'articles'))],
    ['tasting', t('nav.tasting'), fileOf(routeDir(lang, 'tasting'))],
    ['subscriptions', t('nav.subscriptions'), fileOf(routeDir(lang, 'subscriptions'))],
    ['agenda', t('nav.agenda'), fileOf(routeDir(lang, 'home')) + '#agenda'],
  ];
  const navHtml = navItems.map(([k, label, to]) => {
    const cur = route === k ? ' aria-current="page"' : '';
    const [p, h] = to.split('#');
    return `<li><a href="${href(p)}${h ? '#' + h : ''}"${cur}>${esc(label)}</a></li>`;
  }).join('');

  // taalschakelaar: alleen actieve talen; elke link wijst naar dezelfde pagina/hetzelfde artikel
  const switcher = LANGS.map((l) => {
    const target = alt?.[l]?.file ?? home(l);
    const name = cfg.languages[l].name;
    const cur = l === lang;
    return `<li><a href="${href(target)}" lang="${l}" hreflang="${l}" data-lang="${l}" ${cur ? 'aria-current="true"' : ''} title="${esc(cur ? t('lang.currentPage', { language: name }) : t('lang.switchTo', { language: name }))}">${esc(name)}</a></li>`;
  }).join('');

  // hreflang: alleen talen met een goedgekeurde (of verouderde) vertaling
  const base = cfg.productionBaseUrl;
  const abs = (f) => `${base}/${f.replace(/index\.html$/, '')}`;
  const hrefl = alt ? LANGS.filter((l) => ['source', 'published', 'outdated'].includes(alt[l]?.status ?? 'published')).map((l) => `<link rel="alternate" hreflang="${l}" href="${abs(alt[l].file)}">`).join('\n') : '';
  const xdef = alt ? `<link rel="alternate" hreflang="x-default" href="${abs(alt[DEFAULT].file)}">` : '';

  const jsI18n = { demoTitle: t('demo.dialogTitle'), demoBody: t('demo.dialogBody'), close: t('demo.close'), ok: t('form.okDemo'), errEmailRequired: t('form.errEmailRequired'), errEmailInvalid: t('form.errEmailInvalid'), errCompany: t('form.errCompany'), noResults: t('tasting.noResults') };

  return `<!doctype html>
<html lang="${lang}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(description)}">
<meta name="robots" content="noindex, nofollow">
<!-- Concept: noindex. Bij livegang vervangen door "index, follow" (docs/IMPLEMENTATIE.md). -->
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(description)}">
<meta property="og:locale" content="${L.locale}">
<meta property="og:type" content="website">
<meta property="og:site_name" content="Perswijn">
${hrefl}
${xdef}
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Geist:wght@400;500;600;700&family=STIX+Two+Text:ital,wght@0,400;0,600;0,700;1,400&display=swap" rel="stylesheet">
<link rel="stylesheet" href="${href('assets/style.css')}">
${jsonld ? `<script type="application/ld+json">${JSON.stringify(jsonld)}</script>` : ''}
</head>
<body class="${bodyClass}" data-lang="${lang}" data-default-lang="${DEFAULT}" data-home-nl="${href(home('nl'))}" data-home-en="${href(home('en'))}">
<a class="skip" href="#main">${esc(t('a11y.skip'))}</a>
<div class="demo-banner" role="note"><span class="chip chip-demo">${esc(t('demo.badge'))}</span> ${esc(t('demo.banner'))}</div>
<div class="topbar"><div class="wrap topbar-in">
  <nav aria-label="${esc(t('a11y.langNav'))}" class="langsw"><span class="langsw-label" id="langlabel">${esc(t('lang.label'))}:</span><ul aria-labelledby="langlabel">${switcher}</ul></nav>
</div></div>
<header class="site-header" id="top"><div class="wrap header-in">
  <a class="logo" href="${href(home(lang))}" aria-label="Perswijn - ${esc(t('nav.articles'))}">${logo}</a>
  <button class="burger" aria-expanded="false" aria-controls="mainnav" type="button"><span class="burger-bars" aria-hidden="true"></span><span class="sr">${esc(t('a11y.menu'))}</span></button>
  <nav id="mainnav" class="mainnav" aria-label="${esc(t('a11y.mainNav'))}"><ul>${navHtml}</ul>
    <div class="nav-actions">
      <button type="button" class="btn btn-ghost" data-demo="${esc(t('btn.login'))}">${esc(t('btn.login'))} <span class="chip chip-demo">${esc(t('demo.badge'))}</span></button>
      <button type="button" class="btn btn-primary" data-demo="${esc(t('btn.sendWine'))}">${esc(t('btn.sendWine'))} <span class="chip chip-demo chip-onbrand">${esc(t('demo.badge'))}</span></button>
    </div>
  </nav>
</div></header>
<main id="main" tabindex="-1">
${body}
</main>
${footer(ctx, t, href)}
<dialog id="demo-dialog" aria-labelledby="demo-title"><form method="dialog"><h2 id="demo-title"></h2><p id="demo-body"></p><button class="btn btn-primary" value="close"></button></form></dialog>
<script type="application/json" id="i18n">${JSON.stringify(jsI18n)}</script>
<script src="${href('assets/app.js')}" defer></script>
</body>
</html>`;
}

function footer(ctx, t, href) {
  const { lang } = ctx;
  const live = cfg.productionBaseUrl;
  return `<footer class="site-footer"><div class="wrap">
  <section class="newsletter" aria-labelledby="nl-title">
    <div><h2 id="nl-title">${esc(t('form.newsletterTitle'))}</h2><p>${esc(t('form.newsletterLead'))}</p></div>
    <form class="nl-form" novalidate data-demo-form>
      <div class="field"><label for="nl-email">${esc(t('form.email'))}</label><input id="nl-email" name="email" type="email" autocomplete="email" required aria-describedby="nl-email-err"><p class="err" id="nl-email-err" role="alert" hidden></p></div>
      <fieldset><legend>${esc(t('form.type'))}</legend>
        <label class="radio"><input type="radio" name="kind" value="consumer" checked> ${esc(t('form.consumer'))}</label>
        <label class="radio"><input type="radio" name="kind" value="business"> ${esc(t('form.business'))}</label>
      </fieldset>
      <div class="field" data-business hidden><label for="nl-company">${esc(t('form.company'))}</label><input id="nl-company" name="company" type="text" autocomplete="organization" aria-describedby="nl-company-err"><p class="err" id="nl-company-err" role="alert" hidden></p></div>
      <button class="btn btn-primary" type="submit">${esc(t('btn.newsletter'))} <span class="chip chip-demo chip-onbrand">${esc(t('demo.badge'))}</span></button>
      <p class="fine">${esc(t('form.privacy'))}</p>
      <p class="ok" role="status" hidden></p>
    </form>
  </section>
  <div class="footer-grid">
    <div class="footer-logo">${logo}<p>${esc(t('footer.about'))}</p></div>
    <nav aria-label="${esc(t('a11y.footerNav'))}"><h2 class="h-small">${esc(t('footer.info'))}</h2><ul>
      <li><a href="${href(fileOf(routeDir(lang, 'articles')))}">${esc(t('nav.articles'))}</a></li>
      <li><a href="${href(fileOf(routeDir(lang, 'tasting')))}">${esc(t('nav.tasting'))}</a></li>
      <li><a href="${href(fileOf(routeDir(lang, 'subscriptions')))}">${esc(t('nav.subscriptions'))}</a></li>
      <li><a href="${href(fileOf(routeDir(lang, 'translations')))}">${esc(t('nav.translations'))} <span class="chip chip-demo">${esc(t('demo.badge'))}</span></a></li>
    </ul></nav>
    <nav aria-label="Legal"><h2 class="h-small">Perswijn</h2><ul>
      <li><a href="${live}/algemene-voorwaarden/" rel="noopener">${esc(t('footer.terms'))}</a></li>
      <li><a href="${live}/privacy-policy/" rel="noopener">${esc(t('footer.privacyPolicy'))}</a></li>
      <li><a href="${live}/disclaimer/" rel="noopener">${esc(t('footer.disclaimer'))}</a></li>
      <li><a href="${live}/contact/" rel="noopener">${esc(t('footer.contact'))}</a></li>
    </ul><p class="fine">${esc(t('footer.liveNote'))}</p></nav>
  </div>
  <p class="copy">© 2026 ${esc(t('footer.copyright'))}</p>
</div></footer>`;
}

// kaarten
function badge(t, status) {
  if (status === 'missing') return `<span class="chip chip-missing">${esc(t('status.missing'))}</span>`;
  if (status === 'outdated') return `<span class="chip chip-outdated">${esc(t('status.outdated'))}</span>`;
  return '';
}
function articleCard(ctx, a, { big = false } = {}) {
  const { lang, file } = ctx; const t = T(lang);
  const pl = a.perLang[lang];
  const showLang = pl.status === 'missing' ? DEFAULT : lang;
  const data = a.perLang[showLang].data;
  const to = rel(file, fileOf(routeDir(lang, 'articles', pl.slug)));
  return `<article class="card ${big ? 'card-big' : ''}" data-cat="${a.category}">
  <a class="card-media" href="${to}" tabindex="-1" aria-hidden="true">${art(a.hue)}</a>
  <div class="card-body">
    <p class="meta"><span class="cat">${esc(t('cat.' + a.category))}</span> <span class="chip chip-demo">${esc(t('status.chipDemo'))}</span> ${badge(t, pl.status)}</p>
    <h3><a href="${to}"${showLang !== lang ? ` lang="${showLang}"` : ''}>${esc(data.title)}</a></h3>
    <p class="dek"${showLang !== lang ? ` lang="${showLang}"` : ''}>${esc(data.dek)}</p>
    <p class="byline">${esc(a.author)} · <time datetime="${a.date}">${dateFmt(a.date, lang)}</time></p>
  </div></article>`;
}
function liveCard(ctx, it) {
  const { lang } = ctx; const t = T(lang);
  return `<article class="card card-live" data-cat="${it.category}">
  <div class="card-body">
    <p class="meta"><span class="cat">${esc(t('cat.' + it.category))}</span> <span class="chip chip-live">${esc(t('status.chipLive'))}</span>${lang !== 'nl' ? ` <span class="chip chip-missing">${esc(t('status.chipNlOnly'))}</span>` : ''}</p>
    <h3><a href="${it.url}" lang="nl" rel="noopener">${esc(it.title)}</a></h3>
    ${it.teaser ? `<p class="dek" lang="nl">${esc(it.teaser)}</p>` : ''}
    <p class="byline">${esc(it.author)} · <time datetime="${it.date}">${dateFmt(it.date, lang)}</time></p>
    <p class="live-link"><a href="${it.url}" rel="noopener">${esc(t('btn.readOnLive'))} <span aria-hidden="true">↗</span></a></p>
  </div></article>`;
}
function wineCard(ctx, w) {
  const { lang, file } = ctx; const t = T(lang);
  const pl = w.perLang[lang];
  const to = rel(file, fileOf(routeDir(lang, 'tasting', pl.slug)));
  const showLang = pl.status === 'missing' ? DEFAULT : lang;
  const note = w.perLang[showLang].data.note;
  return `<article class="wine-card" data-colour="${w.colour}">
  <div class="score" aria-label="${esc(t('tasting.score'))}: ${w.score} ${esc(t('tasting.scoreOf'))}"><strong>${w.score}</strong><span>/100</span></div>
  <div>
    <p class="meta"><span class="cat">${esc(t('tasting.' + w.colour))}</span> <span class="chip chip-demo">${esc(t('status.chipDemo'))}</span> ${badge(t, pl.status)}</p>
    <h3><a href="${to}">${esc(w.name)}${w.vintage ? ' ' + w.vintage : ''}</a></h3>
    <p class="prod">${esc(w.producer)} · ${esc(w.appellation)}</p>
    <p class="dek"${showLang !== lang ? ` lang="${showLang}"` : ''}>${esc(note.length > 150 ? note.slice(0, 147).replace(/\s+\S*$/, '') + '…' : note)}</p>
  </div></article>`;
}

function crumbs(ctx, items) {
  const { lang, file } = ctx; const t = T(lang);
  return `<nav class="crumbs" aria-label="${esc(t('a11y.breadcrumb'))}"><ol>${items.map((it, i) => i === items.length - 1 ? `<li aria-current="page">${esc(it[0])}</li>` : `<li><a href="${rel(file, it[1])}">${esc(it[0])}</a></li>`).join('')}</ol></nav>`;
}

// ---------- pagina's ----------
function buildHome(lang) {
  const file = fileOf(routeDir(lang, 'home')); const ctx = { lang, file }; const t = T(lang);
  const featured = articleModel[0];
  const showLangF = featured.perLang[lang].status === 'missing' ? DEFAULT : lang;
  const fd = featured.perLang[showLangF].data;
  const fTo = rel(file, fileOf(routeDir(lang, 'articles', featured.perLang[lang].slug)));
  const wineTeasers = wineModel.slice(0, 3).map((w) => wineCard(ctx, w)).join('');
  const latest = articleModel.slice(1).map((a) => articleCard(ctx, a)).join('');
  const liveList = live.slice(0, 6).map((it) => liveCard(ctx, it)).join('');
  const ev = events.map((e) => `<li class="event"><time datetime="${e.date}" class="event-date"><span>${dateFmt(e.date, lang).split(' ')[0]}</span><span>${new Date(e.date + 'T12:00:00Z').toLocaleDateString(lang === 'nl' ? 'nl-NL' : 'en-GB', { month: 'short', timeZone: 'UTC' })}</span></time><div><h3>${esc(e[lang].title)}</h3><p>${esc(e[lang].text)}</p><p class="byline">${esc(e.city)} · ${dateFmt(e.date, lang)}</p></div></li>`).join('');
  const body = `
<section class="hero"><div class="wrap hero-in">
  <div class="hero-copy">
    <p class="kicker">${esc(t('home.kicker'))}</p>
    <h1>${esc(t('home.title'))}</h1>
    <p class="lead">${esc(t('home.lead'))}</p>
    <div class="hero-cta"><a class="btn btn-primary" href="${rel(file, fileOf(routeDir(lang, 'subscriptions')))}">${esc(t('btn.viewSubs'))}</a><a class="btn btn-ghost" href="${rel(file, fileOf(routeDir(lang, 'articles')))}">${esc(t('btn.allArticles'))}</a></div>
  </div>
  <article class="hero-card"><a href="${fTo}" class="hero-media" tabindex="-1" aria-hidden="true">${art(featured.hue, 'art-hero')}</a>
    <p class="meta"><span class="cat">${esc(t('cat.' + featured.category))}</span> <span class="chip chip-demo">${esc(t('status.chipDemo'))}</span></p>
    <h2><a href="${fTo}">${esc(fd.title)}</a></h2><p class="dek">${esc(fd.dek)}</p></article>
</div></section>
<section class="stats" aria-label="Perswijn"><div class="wrap stats-in">
  <div><strong>${esc(t('home.stat1n'))}</strong><span>${esc(t('home.stat1'))}</span></div>
  <div><strong>${esc(t('home.stat2n'))}</strong><span>${esc(t('home.stat2'))}</span></div>
  <div><strong>${esc(t('home.stat3n'))}</strong><span>${esc(t('home.stat3'))}</span></div>
</div></section>
<section class="section"><div class="wrap">
  <div class="section-head"><h2>${esc(t('home.latest'))}</h2><a class="more" href="${rel(file, fileOf(routeDir(lang, 'articles')))}">${esc(t('btn.allArticles'))} <span aria-hidden="true">→</span></a></div>
  <div class="grid grid-3">${latest}</div>
</div></section>
<section class="section section-tint"><div class="wrap">
  <div class="section-head"><div><h2>${esc(t('home.tastedTitle'))}</h2><p class="sub">${esc(t('home.tastedLead'))}</p></div><a class="more" href="${rel(file, fileOf(routeDir(lang, 'tasting')))}">${esc(t('btn.allNotes'))} <span aria-hidden="true">→</span></a></div>
  <div class="grid grid-3">${wineTeasers}</div>
</div></section>
<section class="section"><div class="wrap">
  <div class="section-head"><div><h2>${esc(t('home.fromLive'))}</h2><p class="sub">${esc(t('home.fromLiveNote'))}</p></div></div>
  <div class="grid grid-3">${liveList}</div>
</div></section>
<section class="section section-tint" id="agenda"><div class="wrap">
  <div class="section-head"><div><h2>${esc(t('home.agendaTitle'))}</h2><p class="sub">${esc(t('home.agendaNote'))}</p></div></div>
  <ul class="events">${ev}</ul>
</div></section>
<section class="cta-band"><div class="wrap cta-in"><div><h2>${esc(t('home.ctaTitle'))}</h2><p>${esc(t('home.ctaBody'))}</p></div><a class="btn btn-light" href="${rel(file, fileOf(routeDir(lang, 'subscriptions')))}">${esc(t('btn.viewSubs'))}</a></div></section>`;
  return { file, route: 'home', html: (alt) => layout(ctx, { title: t('meta.title'), description: t('meta.description'), body, route: 'home', alt, jsonld: { '@context': 'https://schema.org', '@type': 'WebSite', name: 'Perswijn', inLanguage: lang } }) };
}

function buildArticles(lang) {
  const file = fileOf(routeDir(lang, 'articles')); const ctx = { lang, file }; const t = T(lang);
  const cats = catKeys.filter((c) => articleModel.some((a) => a.category === c) || live.some((i) => i.category === c));
  const filter = `<div class="filters" role="group" aria-label="${esc(t('articles.filter'))}"><button type="button" class="pill is-on" data-filter="all" aria-pressed="true">${esc(t('btn.all'))}</button>${cats.map((c) => `<button type="button" class="pill" data-filter="${c}" aria-pressed="false">${esc(t('cat.' + c))}</button>`).join('')}</div>`;
  const body = `<div class="wrap page">
  ${crumbs(ctx, [[t('nav.articles'), file]].length ? [[lang === 'nl' ? 'Home' : 'Home', fileOf(routeDir(lang, 'home'))], [t('articles.title'), file]] : [])}
  <header class="page-head"><h1>${esc(t('articles.title'))}</h1><p class="lead">${esc(t('articles.lead'))}</p></header>
  ${filter}
  <p class="empty" role="status" hidden>${esc(t('articles.readingNoResults'))}</p>
  <h2 class="h-sec">${esc(t('articles.demoHeading'))}</h2>
  <div class="grid grid-2 filterable">${articleModel.map((a) => articleCard(ctx, a, { big: true })).join('')}</div>
  <h2 class="h-sec">${esc(t('articles.liveHeading'))}</h2>
  <div class="grid grid-3 filterable">${live.map((i) => liveCard(ctx, i)).join('')}</div>
</div>`;
  return { file, route: 'articles', html: (alt) => layout(ctx, { title: t('seo.articlesTitle'), description: t('seo.articlesDesc'), body, route: 'articles', alt }) };
}

function buildArticle(lang, a) {
  const pl = a.perLang[lang];
  const file = fileOf(routeDir(lang, 'articles', pl.slug)); const ctx = { lang, file }; const t = T(lang);
  const status = pl.status;
  const showLang = status === 'missing' ? DEFAULT : lang;
  const data = a.perLang[showLang].data;
  const nlSlug = a.perLang[DEFAULT].slug;
  const nlFile = fileOf(routeDir(DEFAULT, 'articles', nlSlug));
  let notice = '';
  if (status === 'missing') notice = `<aside class="notice notice-missing" role="note"><h2>${esc(t('notice.missingTitle'))}</h2><p>${esc(t('notice.missingBody'))}</p><p><a class="btn btn-primary" href="${rel(file, nlFile)}" hreflang="nl" lang="nl">${esc(t('notice.missingLink'))}</a></p></aside>`;
  if (status === 'outdated') notice = `<aside class="notice notice-outdated" role="note"><h2>${esc(t('notice.outdatedTitle'))}</h2><p>${esc(t('notice.outdatedBody', { source: a.nl.rev, translated: data.sourceRev }))}</p><p><a href="${rel(file, nlFile)}" hreflang="nl" lang="nl">${esc(t('notice.outdatedLink'))}</a></p></aside>`;
  const bodyHtml = status === 'missing'
    ? `<div class="prose original" lang="nl"><p class="orig-label">${esc(t('notice.originalLang'))}</p><p>${esc(data.dek)}</p></div>`
    : `<div class="prose">${renderBlocks(data.body)}</div>`;
  const others = articleModel.filter((x) => x.id !== a.id).slice(0, 3);
  const langLinks = LANGS.map((l) => {
    const p = a.perLang[l];
    const f = fileOf(routeDir(l, 'articles', p.slug));
    const st = p.status === 'source' ? t('status.source') : t('status.' + p.status);
    return `<li><a href="${rel(file, f)}" hreflang="${l}" lang="${l}"${l === lang ? ' aria-current="true"' : ''}>${esc(cfg.languages[l].name)}</a> <span class="chip chip-${p.status}">${esc(st)}</span></li>`;
  }).join('');
  const body = `<div class="wrap page article">
  ${crumbs(ctx, [[lang === 'nl' ? 'Home' : 'Home', fileOf(routeDir(lang, 'home'))], [t('articles.title'), fileOf(routeDir(lang, 'articles'))], [data.title, file]])}
  <article class="article-main">
    <p class="meta"><span class="cat">${esc(t('cat.' + a.category))}</span> <span class="chip chip-demo">${esc(t('status.chipDemo'))}</span></p>
    <h1${showLang !== lang ? ` lang="${showLang}"` : ''}>${esc(data.title)}</h1>
    <p class="lead"${showLang !== lang ? ` lang="${showLang}"` : ''}>${esc(data.dek)}</p>
    <p class="byline">${esc(t('articles.byline'))} ${esc(a.author)} · ${esc(t('articles.published'))} <time datetime="${a.date}">${dateFmt(a.date, lang)}</time>${a.updated ? ` · ${esc(t('articles.updated'))} <time datetime="${a.updated}">${dateFmt(a.updated, lang)}</time>` : ''} · ${a.minutes} ${esc(t('articles.minutes'))}</p>
    ${notice}
    <figure class="figure">${art(a.hue, 'art-wide')}<figcaption>${esc(t('demo.imageNote'))}</figcaption></figure>
    ${bodyHtml}
    <p class="demo-note" role="note">${esc(t('demo.contentNote'))}</p>
    <p><a class="btn btn-ghost" href="${rel(file, fileOf(routeDir(lang, 'articles')))}">← ${esc(t('btn.back'))}</a></p>
  </article>
  <aside class="article-side" aria-label="${esc(t('articles.share'))}">
    <h2 class="h-small">${esc(t('articles.share'))}</h2><ul class="langlist">${langLinks}</ul>
    <h2 class="h-small mt">${esc(t('articles.related'))}</h2><ul class="relist">${others.map((o) => { const sl = o.perLang[lang].status === 'missing' ? DEFAULT : lang; return `<li><a href="${rel(file, fileOf(routeDir(lang, 'articles', o.perLang[lang].slug)))}"${sl !== lang ? ` lang="${sl}"` : ''}>${esc(o.perLang[sl].data.title)}</a></li>`; }).join('')}</ul>
  </aside>
</div>`;
  const noindex = status === 'missing';
  return {
    file, route: 'articles', entity: a, html: (alt) => layout(ctx, {
      title: `${data.title} - Perswijn`, description: data.meta ?? data.dek, body, route: 'articles', alt, noindex,
      jsonld: { '@context': 'https://schema.org', '@type': 'Article', headline: data.title, inLanguage: showLang, datePublished: a.date, author: { '@type': 'Person', name: a.author }, publisher: { '@type': 'Organization', name: 'Perswijn' } },
    }),
  };
}

function buildTasting(lang) {
  const file = fileOf(routeDir(lang, 'tasting')); const ctx = { lang, file }; const t = T(lang);
  const colours = [...new Set(wineModel.map((w) => w.colour))];
  const filter = `<div class="filters" role="group" aria-label="${esc(t('tasting.filter'))}"><button type="button" class="pill is-on" data-filter="all" aria-pressed="true">${esc(t('btn.all'))}</button>${colours.map((c) => `<button type="button" class="pill" data-filter="${c}" aria-pressed="false">${esc(t('tasting.' + c))}</button>`).join('')}</div>`;
  const body = `<div class="wrap page">
  ${crumbs(ctx, [['Home', fileOf(routeDir(lang, 'home'))], [t('tasting.title'), file]])}
  <header class="page-head"><h1>${esc(t('tasting.title'))}</h1><p class="lead">${esc(t('tasting.lead'))}</p></header>
  <p class="demo-note" role="note">${esc(t('tasting.scoreHint'))}</p>
  ${filter}
  <p class="empty" role="status" hidden>${esc(t('tasting.noResults'))}</p>
  <div class="grid grid-2 filterable wines">${wineModel.map((w) => wineCard(ctx, w)).join('')}</div>
</div>`;
  return { file, route: 'tasting', html: (alt) => layout(ctx, { title: t('seo.tastingTitle'), description: t('seo.tastingDesc'), body, route: 'tasting', alt }) };
}

function buildWine(lang, w) {
  const pl = w.perLang[lang];
  const file = fileOf(routeDir(lang, 'tasting', pl.slug)); const ctx = { lang, file }; const t = T(lang);
  const status = pl.status;
  const showLang = status === 'missing' ? DEFAULT : lang;
  const data = w.perLang[showLang].data;
  const nlFile = fileOf(routeDir(DEFAULT, 'tasting', w.perLang[DEFAULT].slug));
  let notice = '';
  if (status === 'missing') notice = `<aside class="notice notice-missing" role="note"><h2>${esc(t('notice.missingTitle'))}</h2><p>${esc(t('notice.missingBody'))}</p><p><a class="btn btn-primary" href="${rel(file, nlFile)}" lang="nl">${esc(t('notice.missingLink'))}</a></p></aside>`;
  if (status === 'outdated') notice = `<aside class="notice notice-outdated" role="note"><h2>${esc(t('notice.outdatedTitle'))}</h2><p>${esc(t('notice.outdatedBody', { source: w.rev, translated: data.sourceRev }))}</p><p><a href="${rel(file, nlFile)}" lang="nl">${esc(t('notice.outdatedLink'))}</a></p></aside>`;
  const price = w.priceBand ? `${money(w.price, lang)} <span class="muted">(${esc(t('tasting.priceBand'))} ${w.priceBand})</span>` : money(w.price, lang);
  const row = (k, v) => `<div><dt>${esc(t('tasting.' + k))}</dt><dd>${v}</dd></div>`;
  const facts = [
    row('producer', esc(w.producer)), row('appellation', `${esc(w.appellation)}, ${esc(lang === 'nl' ? w.country : w.countryEn)}`), row('grape', esc(w.grape)),
    row('vintage', w.vintage ?? 'NV'), row('colour', esc(t('tasting.' + w.colour))), row('price', price), row('drinkWindow', esc(w.drink)),
  ].join('');
  const body = `<div class="wrap page article">
  ${crumbs(ctx, [['Home', fileOf(routeDir(lang, 'home'))], [t('tasting.title'), fileOf(routeDir(lang, 'tasting'))], [`${w.name}${w.vintage ? ' ' + w.vintage : ''}`, file]])}
  <article class="article-main">
    <p class="meta"><span class="cat">${esc(t('tasting.' + w.colour))}</span> <span class="chip chip-demo">${esc(t('tasting.demoWine'))}</span></p>
    <h1>${esc(w.name)}${w.vintage ? ' ' + w.vintage : ''}</h1>
    <p class="lead">${esc(w.producer)} · ${esc(w.appellation)}</p>
    ${notice}
    <div class="wine-hero">${art(w.hue, 'art-wine')}<div class="score score-big" aria-label="${esc(t('tasting.score'))}: ${w.score} ${esc(t('tasting.scoreOf'))}"><strong>${w.score}</strong><span>/100</span><em>${esc(t('tasting.score'))}</em></div></div>
    <h2>${esc(t('tasting.tastingNote'))}</h2>
    <div class="prose"${showLang !== lang ? ` lang="${showLang}"` : ''}><p>${esc(data.note)}</p></div>
    <h2>${esc(t('tasting.pairing'))}</h2>
    <div class="prose"${showLang !== lang ? ` lang="${showLang}"` : ''}><p>${esc(data.pairing)}</p></div>
    <p class="demo-note" role="note">${esc(t('demo.contentNote'))} ${esc(t('tasting.scoreHint'))}</p>
    <p><a class="btn btn-ghost" href="${rel(file, fileOf(routeDir(lang, 'tasting')))}">← ${esc(t('btn.back'))}</a></p>
  </article>
  <aside class="article-side"><h2 class="h-small">${esc(t('tasting.facts'))}</h2><dl class="facts">${facts}</dl>
    <h2 class="h-small mt">${esc(t('articles.share'))}</h2><ul class="langlist">${LANGS.map((l) => { const p = w.perLang[l]; return `<li><a href="${rel(file, fileOf(routeDir(l, 'tasting', p.slug)))}" hreflang="${l}" lang="${l}"${l === lang ? ' aria-current="true"' : ''}>${esc(cfg.languages[l].name)}</a> <span class="chip chip-${p.status}">${esc(p.status === 'source' ? t('status.source') : t('status.' + p.status))}</span></li>`; }).join('')}</ul>
  </aside>
</div>`;
  return { file, route: 'tasting', entity: wineEntity(w), html: (alt) => layout(ctx, { title: `${w.name}${w.vintage ? ' ' + w.vintage : ''} - ${w.producer} - Perswijn`, description: data.note.slice(0, 155), body, route: 'tasting', alt, noindex: status === 'missing',
    jsonld: { '@context': 'https://schema.org', '@type': 'Review', name: `${w.name} ${w.vintage ?? ''}`.trim(), inLanguage: showLang, reviewRating: { '@type': 'Rating', ratingValue: w.score, bestRating: 100 }, itemReviewed: { '@type': 'Product', name: w.name, category: 'Wine' } } }) };
}

function buildSubs(lang) {
  const file = fileOf(routeDir(lang, 'subscriptions')); const ctx = { lang, file }; const t = T(lang);
  const cards = subs.map((p) => {
    const d = p[lang];
    const price = p.price ? `<p class="price"><strong>${money(p.price, lang)}</strong> <span>${esc(p.cycle[lang])}</span></p>` : '';
    return `<article class="plan ${p.badge === 'mostChosen' ? 'plan-hi' : ''}">
      ${p.badge ? `<p class="plan-badge">${esc(t('subs.' + p.badge))}</p>` : ''}
      <h2>${esc(d.name)}</h2>${d.sub ? `<p class="sub">${esc(d.sub)}</p>` : ''}${price}
      ${p.extra ? `<p class="fine">${esc(p.extra[lang])}</p>` : ''}
      <ul class="ticks">${d.features.map((f) => `<li>${esc(f)}</li>`).join('')}</ul>
      <button type="button" class="btn ${p.badge === 'mostChosen' ? 'btn-primary' : 'btn-ghost'}" data-demo="${esc(d.cta)}">${esc(d.cta)} <span class="chip chip-demo ${p.badge === 'mostChosen' ? 'chip-onbrand' : ''}">${esc(t('demo.badge'))}</span></button>
    </article>`;
  }).join('');
  const body = `<div class="wrap page">
  ${crumbs(ctx, [['Home', fileOf(routeDir(lang, 'home'))], [t('subs.title'), file]])}
  <header class="page-head"><h1>${esc(t('subs.title'))}</h1><p class="lead">${esc(t('subs.lead'))}</p></header>
  <p class="demo-note" role="note">${esc(t('subs.demoNote'))}</p>
  <div class="plans">${cards}</div>
  <p class="fine price-note">${esc(t('subs.priceNote'))}</p>
</div>`;
  return { file, route: 'subscriptions', html: (alt) => layout(ctx, { title: t('seo.subsTitle'), description: t('seo.subsDesc'), body, route: 'subscriptions', alt }) };
}

function buildTranslations(lang, allPages) {
  const file = fileOf(routeDir(lang, 'translations')); const ctx = { lang, file }; const t = T(lang);
  const rows = [
    ...articleModel.map((a) => ({ name: a.perLang[DEFAULT].data.title, type: t('translations.typeArticle'), rev: a.nl.rev, per: a.perLang, ent: a })),
    ...wineModel.map((w) => ({ name: `${w.name}${w.vintage ? ' ' + w.vintage : ''}`, type: t('translations.typeWine'), rev: w.rev, per: w.perLang, ent: w })),
  ];
  const allLangs = Object.keys(cfg.languages);
  const head = allLangs.map((l) => `<th scope="col">${esc(cfg.languages[l].short)}</th>`).join('');
  const cell = (r, l) => {
    if (!cfg.languages[l].enabled) return `<td><span class="chip chip-planned">${esc(t('status.notActive'))}</span></td>`;
    const s = r.per[l].status; const lab = s === 'source' ? t('status.source') : t('status.' + s);
    return `<td><span class="chip chip-${s}">${esc(lab)}</span></td>`;
  };
  const table = `<div class="table-wrap"><table><caption class="sr">${esc(t('translations.table'))}</caption><thead><tr><th scope="col">${esc(t('translations.item'))}</th><th scope="col">${esc(t('translations.type'))}</th><th scope="col">${esc(t('translations.sourceRev'))}</th>${head}</tr></thead><tbody>${rows.map((r) => `<tr><th scope="row">${esc(r.name)}</th><td>${esc(r.type)}</td><td>${r.rev}</td>${allLangs.map((l) => cell(r, l)).join('')}</tr>`).join('')}</tbody></table></div>`;
  const legend = ['published', 'outdated', 'missing', 'planned'].map((k) => `<li><span class="chip chip-${k}">${esc(t('status.' + (k === 'planned' ? 'planned' : k)))}</span> ${esc(t('translations.legend.' + k))}</li>`).join('');
  const gl = `<div class="table-wrap"><table><thead><tr><th scope="col">${esc(t('translations.dutch'))}</th><th scope="col">${esc(t('translations.english'))}</th><th scope="col">${esc(t('translations.note'))}</th></tr></thead><tbody>${glossary.map((g) => `<tr><td lang="nl">${esc(g.nl)}</td><td lang="en">${esc(g.en)}</td><td>${esc(g.note)}</td></tr>`).join('')}</tbody></table></div>`;
  const example = articleModel[0];
  const hl = LANGS.map((l) => `<link rel="alternate" hreflang="${l}" href="${cfg.productionBaseUrl}/${fileOf(routeDir(l, 'articles', example.perLang[l].slug)).replace(/index\.html$/, '')}">`).join('\n') + `\n<link rel="alternate" hreflang="x-default" href="${cfg.productionBaseUrl}/${fileOf(routeDir(DEFAULT, 'articles', example.perLang[DEFAULT].slug)).replace(/index\.html$/, '')}">`;
  const body = `<div class="wrap page">
  ${crumbs(ctx, [['Home', fileOf(routeDir(lang, 'home'))], [t('translations.title'), file]])}
  <header class="page-head"><h1>${esc(t('translations.title'))} <span class="chip chip-demo">${esc(t('demo.badge'))}</span></h1><p class="lead">${esc(t('translations.lead'))}</p></header>
  <h2 class="h-sec">${esc(t('translations.table'))}</h2>${table}
  <h3 class="h-small mt">${esc(t('translations.legendTitle'))}</h3><ul class="legend">${legend}</ul>
  <h2 class="h-sec">${esc(t('translations.langConfigTitle'))}</h2><p>${esc(t('translations.langConfigBody'))}</p>
  <h2 class="h-sec">${esc(t('translations.hreflangTitle'))}</h2><pre class="code" tabindex="0"><code>${esc(hl)}</code></pre>
  <h2 class="h-sec">${esc(t('translations.glossaryTitle'))}</h2><p>${esc(t('translations.glossaryLead'))}</p>${gl}
</div>`;
  return { file, route: 'translations', html: (alt) => layout(ctx, { title: t('seo.translationsTitle'), description: t('seo.translationsDesc'), body, route: 'translations', alt }) };
}

// ---------- samenstellen ----------
fs.rmSync(DIST, { recursive: true, force: true });
fs.mkdirSync(DIST, { recursive: true });

const built = [];
for (const lang of LANGS) {
  built.push({ lang, key: 'home', ...buildHome(lang) });
  built.push({ lang, key: 'articles', ...buildArticles(lang) });
  built.push({ lang, key: 'tasting', ...buildTasting(lang) });
  built.push({ lang, key: 'subscriptions', ...buildSubs(lang) });
  built.push({ lang, key: 'translations', ...buildTranslations(lang) });
  for (const a of articleModel) built.push({ lang, key: 'article:' + a.id, ...buildArticle(lang, a) });
  for (const w of wineModel) built.push({ lang, key: 'wine:' + w.id, ...buildWine(lang, w) });
}
// alternates per sleutel (zelfde pagina in andere talen)
const byKey = {};
for (const p of built) (byKey[p.key] ??= {})[p.lang] = p;
const stat = (key, l) => {
  if (key.startsWith('article:')) return articleModel.find((a) => a.id === key.slice(8)).perLang[l].status;
  if (key.startsWith('wine:')) return wineModel.find((w) => w.id === key.slice(5)).perLang[l].status;
  return l === DEFAULT ? 'source' : 'published';
};
for (const p of built) {
  const alt = {};
  for (const l of LANGS) alt[l] = { file: byKey[p.key][l].file, status: stat(p.key, l) };
  const out = path.join(DIST, p.file);
  fs.mkdirSync(path.dirname(out), { recursive: true });
  fs.writeFileSync(out, p.html(alt));
}
fs.mkdirSync(path.join(DIST, 'assets'), { recursive: true });
for (const f of ['style.css', 'app.js']) fs.copyFileSync(path.join(SRC, 'assets', f), path.join(DIST, 'assets', f));

if (missingKeys.length) { console.error('ONTBREKENDE VERTAALSLEUTELS:', [...new Set(missingKeys)]); process.exit(1); }
console.log(`OK: ${built.length} pagina's, talen: ${LANGS.join(', ')}`);
