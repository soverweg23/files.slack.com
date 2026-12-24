#!/usr/bin/env python3
"""Bouwt de 'replica': echte Perswijn-pagina's (momentopname) met alleen een taalschakelaar + Engelse tekst.
Gebruik: python3 -I scripts/replica.py <snapshotdir met home.html abo.html art.html>
Assets (CSS/JS/afbeeldingen) blijven op perswijn.nl staan (absolute URL's); de browser van de bezoeker laadt ze daar. Niets wordt op de live site gewijzigd."""
import re, sys, html, json, os
snap = sys.argv[1]; root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
out = os.path.join(root, 'replica'); tr = json.load(open(os.path.join(out, 'translations.json'), encoding='utf8'))
LIVE = 'https://perswijn.nl/'
# pagina: (snapshot, nl-pad, en-pad, vertaalsets)
PAGES = {
 'home': ('home.html', 'index.html', 'en/index.html', ['common']),
 'abo':  ('abo.html', 'abonnement/index.html', 'en/subscriptions/index.html', ['common', 'abo']),
 'art':  ('art.html', 'aanbevolen-wijnen-belgische-chardonnay/index.html', 'en/recommended-wines-belgian-chardonnay/index.html', ['common', 'art', 'art_paragraphs']),
}
MONTHS = {'januari':'January','februari':'February','maart':'March','april':'April','mei':'May','juni':'June','juli':'July','augustus':'August','september':'September','oktober':'October','november':'November','december':'December'}
LIVEPATH = {'home': '', 'abo': 'abonnement/', 'art': '2026/11/19/aanbevolen-wijnen-belgische-chardonnay/'}
def rel(frm, to): return os.path.relpath(to, os.path.dirname(frm)) or to
SW_CSS = '''<style id="pw-replica">
body{padding-top:36px!important}#pw-bar{position:fixed;top:0;left:0;right:0;height:36px;z-index:2147483000;background:#fbf4f3;border-bottom:1px solid #ecc6c0;font:500 13px/1 Geist,system-ui,sans-serif;display:flex;justify-content:space-between;align-items:center;padding:0 16px;gap:12px}
#pw-bar .note{color:#5c5e62;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}#pw-bar ul{display:flex;list-style:none;margin:0;padding:0;border:1px solid #ecc6c0;border-radius:99px;background:#fff;overflow:hidden;flex:none}
#pw-bar li+li{border-left:1px solid #ecc6c0}#pw-bar a{display:block;padding:7px 14px;color:#45474a;text-decoration:none}#pw-bar a[aria-current]{background:#9b1d4e;color:#fff}#pw-bar a:focus-visible{outline:3px solid #1b6ef3;outline-offset:-3px}
#main-header,header#main-header{top:36px!important}main#main,.main{opacity:1!important;visibility:visible!important}
@media(max-width:640px){#pw-bar .note{display:none}#pw-bar{justify-content:center}}</style>'''
def eng_date(t):
    return re.sub(r'\b(\d{1,2}) (%s) (\d{4})\b' % '|'.join(MONTHS), lambda m: f'{m[1]} {MONTHS[m[2]]} {m[3]}', t)
def eng_money(t):
    t = re.sub(r'€\s?(\d+),(\d{2})', r'€\1.\2', t)
    return re.sub(r'€\s?(\d+),-', r'€\1', t)
def build(key, lang):
    snapfile, nlp, enp, sets = PAGES[key]
    s = open(os.path.join(snap, snapfile), encoding='utf8').read()
    # scripts: tracking/consent verwijderen, rest behouden
    def keep(m):
        b = m.group(0)
        return '' if re.search(r'gtag|dataLayer|googletagmanager|cookie-consent|gtm4wp|consent', b, re.I) else b
    s = re.sub(r'<script\b[\s\S]*?</script>', keep, s)
    s = re.sub(r'<noscript>[\s\S]*?googletagmanager[\s\S]*?</noscript>', '', s)
    here = nlp if lang == 'nl' else enp
    # relatieve URL's naar absolute live-URL's omzetten (assets blijven op perswijn.nl; geen <base>, zodat eigen links lokaal blijven werken)
    s = re.sub(r'((?:src|href|poster)=")(?!https?:|//|#|mailto:|tel:|data:|javascript:)(/?)([^"]*")', lambda m: m.group(1) + LIVE + m.group(3), s)
    s = re.sub(r'<link rel="canonical"[^>]*>|<link rel="alternate"[^>]*>', '', s)
    s = re.sub(r'<meta name=.robots.[^>]*>', '', s)
    s = s.replace('<head>', '<head><meta name="robots" content="noindex, nofollow">', 1)
    # eigen link-structuur: onderlinge links tussen de drie replica-pagina's
    def fix_links(sx):
        for k, (_, n, e, _) in PAGES.items():
            target = os.path.join(out, n if lang == 'nl' else e)
            sx = sx.replace(f'href="{LIVE}{LIVEPATH[k]}"', f'href="{rel(os.path.join(out, here), target)}"')
        return sx
    s = fix_links(s)
    if lang == 'en':
        s = re.sub(r'<html lang="[^"]*"', '<html lang="en-GB"', s, count=1)
        mp = {}
        for k in sets: mp.update(tr[k])
        # tekstknopen
        def node(m):
            raw = m.group(2); txt = html.unescape(raw).replace('\xa0', ' ')
            core = txt.strip()
            if core in mp: new = mp[core]
            else:
                new = eng_money(eng_date(core))
                if new == core: return m.group(0)
            return m.group(1) + html.escape(txt.replace(core, new, 1), quote=False) + m.group(3)
        head, body = s.split('<body', 1)
        body = re.sub(r'(>)([^<>]*[^<>\s][^<>]*)(<)', node, body)
        # attributen
        def attr(m):
            v = html.unescape(m.group(2)).strip()
            return m.group(1) + html.escape(mp.get(v, v), quote=True) + m.group(3) if v in mp else m.group(0)
        body = re.sub(r'((?:aria-label|placeholder|title|alt)=")([^"]*)(")', attr, body)
        s = head + '<body' + body
        # titel + meta
        titles = {'home': 'Perswijn - The wine magazine for enthusiasts and professionals', 'abo': 'Subscriptions - Perswijn', 'art': 'Recommended wines: Belgian Chardonnay - Perswijn'}
        s = re.sub(r'<title>[\s\S]*?</title>', f'<title>{titles[key]}</title>', s, count=1)
        s = re.sub(r'<meta name="description"[^>]*>', '', s)
        s = s.replace('<head>', '<head><meta name="description" content="Independent Dutch wine magazine: over 34,000 tasting notes, eight issues a year, features and tastings for enthusiasts and professionals.">', 1)
    # schakelaar
    to_nl = rel(os.path.join(out, here), os.path.join(out, nlp)); to_en = rel(os.path.join(out, here), os.path.join(out, enp))
    note = 'Replica van de live pagina met alleen een taalschakelaar (demo). Niets op perswijn.nl is aangepast.' if lang == 'nl' else 'Replica of the live page with only a language switcher added (demo). Nothing on perswijn.nl has been changed.'
    bar = f'<div id="pw-bar"><span class="note">{note}</span><nav aria-label="{"Taalkeuze" if lang=="nl" else "Language selection"}"><ul><li><a href="{to_nl}" lang="nl" hreflang="nl" {"aria-current=true" if lang=="nl" else ""}>Nederlands</a></li><li><a href="{to_en}" lang="en" hreflang="en" {"aria-current=true" if lang=="en" else ""}>English</a></li></ul></nav></div>'
    s = s.replace('</head>', SW_CSS + '</head>', 1)
    s = re.sub(r'(<body[^>]*>)', r'\1' + bar.replace('\\', '\\\\'), s, count=1)
    # hreflang (beoogd productie-pad)
    hl = f'<link rel="alternate" hreflang="nl" href="{LIVE}{LIVEPATH[key]}"><link rel="alternate" hreflang="en" href="{LIVE}en/{LIVEPATH[key]}"><link rel="alternate" hreflang="x-default" href="{LIVE}{LIVEPATH[key]}">'
    s = s.replace('</head>', hl + '</head>', 1)
    p = os.path.join(out, here); os.makedirs(os.path.dirname(p), exist_ok=True); open(p, 'w', encoding='utf8').write(s)
for k in PAGES:
    for l in ('nl', 'en'): build(k, l)
print('replica gebouwd')
