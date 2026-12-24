/* Perswijn meertalig concept: kleine, dependency-vrije interactie. */
(function () {
  'use strict';
  var body = document.body, lang = body.dataset.lang, def = body.dataset.defaultLang;
  var i18n = {}; try { i18n = JSON.parse(document.getElementById('i18n').textContent); } catch (e) {}
  var KEY = 'perswijn_lang';

  // 1. Taalvoorkeur bewaren: klik op taalschakelaar legt keuze vast.
  document.querySelectorAll('.langsw a[data-lang]').forEach(function (a) {
    a.addEventListener('click', function () { try { localStorage.setItem(KEY, a.dataset.lang); } catch (e) {} });
  });
  // Eerste bezoek op de NL-startpagina na eerder gekozen Engels (alleen van buiten de site): voorstel via redirect.
  try {
    var pref = localStorage.getItem(KEY);
    var isHome = body.dataset.homeNl && location.pathname.replace(/index\.html$/, '').match(/\/$/) && lang === def && document.querySelector('.hero');
    var external = !document.referrer || new URL(document.referrer).origin !== location.origin;
    if (pref && pref !== lang && isHome && external && !sessionStorage.getItem('pw_redirected') && body.dataset['home' + pref.charAt(0).toUpperCase() + pref.slice(1)]) {
      sessionStorage.setItem('pw_redirected', '1');
      location.replace(body.dataset['home' + pref.charAt(0).toUpperCase() + pref.slice(1)]);
    }
  } catch (e) {}
  // Navigatie binnen de site: niets nodig, alle interne links zijn taalspecifiek.

  // 2. Mobiel menu
  var burger = document.querySelector('.burger'), nav = document.getElementById('mainnav');
  if (burger && nav) {
    burger.addEventListener('click', function () {
      var open = nav.classList.toggle('is-open'); burger.setAttribute('aria-expanded', open);
    });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && nav.classList.contains('is-open')) { nav.classList.remove('is-open'); burger.setAttribute('aria-expanded', 'false'); burger.focus(); } });
  }

  // 3. Filters (artikelen / wijnen)
  var filters = document.querySelector('.filters');
  if (filters) {
    var items = document.querySelectorAll('.filterable > *');
    var empty = document.querySelector('.empty');
    filters.addEventListener('click', function (e) {
      var b = e.target.closest('.pill'); if (!b) return;
      filters.querySelectorAll('.pill').forEach(function (p) { p.classList.toggle('is-on', p === b); p.setAttribute('aria-pressed', p === b); });
      var f = b.dataset.filter, shown = 0;
      items.forEach(function (it) { var k = it.dataset.cat || it.dataset.colour; var show = f === 'all' || k === f; it.hidden = !show; if (show) shown++; });
      if (empty) empty.hidden = shown > 0;
    });
  }

  // 4. Demofuncties: expliciet gemarkeerd, niets wordt verstuurd
  var dlg = document.getElementById('demo-dialog');
  document.addEventListener('click', function (e) {
    var b = e.target.closest('[data-demo]'); if (!b || !dlg) return;
    document.getElementById('demo-title').textContent = i18n.demoTitle;
    document.getElementById('demo-body').textContent = (i18n.demoBody || '').replace('{feature}', b.dataset.demo);
    dlg.querySelector('button').textContent = i18n.close;
    if (dlg.showModal) dlg.showModal(); else dlg.setAttribute('open', '');
  });

  // 5. Nieuwsbriefformulier: gelokaliseerde validatie, geen verzending
  var form = document.querySelector('[data-demo-form]');
  if (form) {
    var biz = form.querySelector('[data-business]');
    form.addEventListener('change', function (e) { if (e.target.name === 'kind') biz.hidden = e.target.value !== 'business'; });
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var email = form.elements.email, company = form.elements.company, ok = form.querySelector('.ok'), valid = true;
      function setErr(input, msg) { var p = document.getElementById(input.getAttribute('aria-describedby')); p.hidden = !msg; p.textContent = msg || ''; input.setAttribute('aria-invalid', msg ? 'true' : 'false'); if (msg) valid = false; }
      setErr(email, !email.value.trim() ? i18n.errEmailRequired : (/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email.value) ? '' : i18n.errEmailInvalid));
      var isBiz = form.elements.kind.value === 'business';
      setErr(company, isBiz && !company.value.trim() ? i18n.errCompany : '');
      ok.hidden = true;
      if (!valid) { (form.querySelector('[aria-invalid=true]') || email).focus(); return; }
      ok.textContent = i18n.ok; ok.hidden = false;
    });
  }
})();
