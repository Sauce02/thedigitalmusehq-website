"""Make a claude.ai artifact preview from dist/: relative links, assets/ instead of _astro/,
and a banner. Pages not built yet link to the banner. Usage: python3 scripts/make-preview.py dist OUT "banner text"."""
import os, re, sys, shutil, glob
src, out, banner = sys.argv[1], sys.argv[2], sys.argv[3]
shutil.rmtree(out, ignore_errors=True); shutil.copytree(src, out)
if os.path.isdir(f'{out}/_astro'): os.rename(f'{out}/_astro', f'{out}/assets')
for f in glob.glob(f'{out}/sitemap*') + [f'{out}/robots.txt', f'{out}/_headers', f'{out}/_redirects', f'{out}/404.html']:
    if os.path.exists(f): os.remove(f)
pages = {os.path.relpath(p, out) for p in glob.glob(f'{out}/**/index.html', recursive=True)}
for p in pages:
    depth = p.count('/')
    pre = '../' * depth
    s = open(f'{out}/{p}').read()
    def fix(m):
        attr, path, frag = m.group(1), m.group(2), m.group(3) or ''
        if path.startswith('_astro/'): return f'{attr}="{pre}assets/{path[7:]}{frag}"'
        if path == '' or path.endswith('/'):
            target = (path + 'index.html') if path else 'index.html'
            if target not in pages: return f'{attr}="#stage-note"'
            return f'{attr}="{pre}{target}{frag}"'
        return f'{attr}="{pre}{path}{frag}"'
    s = re.sub(r'(href|src|action)="/(?!/)([^"#?]*)(#[^"]*)?"', fix, s)
    s = s.replace("fetch('/search.json')", f"fetch('{pre}search.json')").replace('fetch("/search.json")', f'fetch("{pre}search.json")')
    s = s.replace('<body>', f'<body><div id="stage-note" style="background:#C7A76C;color:#14243A;font:600 15px/1.4 system-ui,sans-serif;padding:10px 16px;text-align:center">{banner}</div>', 1)
    if 'claude:search' not in s:
        s = re.sub(r'(</title>)', r'\1<meta name="claude:search" content="Preview of The Digital Muse website, a digital products store with a navy and cool-white editorial design: home, shop with search and filters, collection pages, product pages for The Remote Work Playbook 2027 and an edition comparison.">', s, count=1)
    open(f'{out}/{p}', 'w').write(s)
for c in glob.glob(f'{out}/assets/*.css'):
    t = open(c).read().replace('url(/_astro/', 'url(./'); open(c, 'w').write(t)
for j in glob.glob(f'{out}/assets/*.js'):
    t = open(j).read().replace('"/search.json"', '"../search.json"').replace("'/search.json'", "'../search.json'"); open(j, 'w').write(t)
# Rename files whose names start with '_' (reserved by the artifact host) and fix references.
for f in glob.glob(f'{out}/assets/_*'):
    old = os.path.basename(f); new = 'x' + old
    os.rename(f, f'{out}/assets/{new}')
    for p in pages:
        t = open(f'{out}/{p}').read().replace(f'assets/{old}', f'assets/{new}'); open(f'{out}/{p}', 'w').write(t)
print(len(pages), 'pages')
