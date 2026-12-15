#!/usr/bin/env python3
"""Build the GitHub Pages site from src/: python3 src/build_site.py [outdir]   (default: beta)
Fills ui.html's /*...*/ placeholders with the source files, adds the site <head> lines (site_head.html),
and copies sw.js + manifest.json. Icons, hwatu.jpg and config.js already sit in the output folder.
fb.js (Firebase bundle) is built separately: npx esbuild src/adapter.js --bundle --minify --outfile=<outdir>/fb.js"""
import os, re, sys
SRC = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.dirname(SRC)
out = os.path.join(ROOT, sys.argv[1] if len(sys.argv) > 1 else 'beta')
s = open(os.path.join(SRC, 'ui.html')).read()
PH = [('ENGINE','engine'),('BIG2','big2'),('MJ','mahjong'),('MJVIEW','mjview'),('RK','rummy'),('RKVIEW','rkview'),('PROFILE','profile'),
      ('CP','cpoker'),('CPVIEW','cpview'),('EXTRAS','extras'),('GUIDE','guide'),('SOCIAL','social'),('ANIM','anim'),('JOKERS','jokers'),('PWA','pwa'),('QR','qrcode'),('LEAGUE','league')]
for ph, f in PH:
    tag = '/*'+ph+'*/'
    if tag not in s: continue
    assert s.count(tag) == 1, tag
    s = s.replace(tag, open(os.path.join(SRC, f+'.js')).read().replace("if (typeof module !== 'undefined') module.exports", 'if (false) module.exports'))
left = re.findall(r'/\*[A-Z0-9]+\*/', s); assert not left, left
i = s.index('<script>')
s = s[:i] + '<script src="config.js"></script>\n<script src="fb.js"></script>\n' + s[i:]
HEAD = open(os.path.join(SRC, 'site_head.html')).read().strip() if os.path.exists(os.path.join(SRC, 'site_head.html')) else \
  '<link rel="manifest" href="manifest.json"><link rel="icon" href="icon.svg"><meta name="theme-color" content="#1d2f4a"><meta name="apple-mobile-web-app-capable" content="yes">'
s = s.replace('</head>', HEAD + '\n</head>', 1)
os.makedirs(out, exist_ok=True)
open(os.path.join(out, 'index.html'), 'w').write(s)
import shutil
for f in ['sw.js','manifest.json']: shutil.copy(os.path.join(SRC, f), os.path.join(out, f))
print('built', os.path.relpath(out, ROOT), len(s))
