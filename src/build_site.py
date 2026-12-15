"""Build the standalone site page from src/.

  python3 src/build_site.py <out-dir>

Fills every /*NAME*/ placeholder in src/ui.html with its source file and adds the
Firebase/manifest tags. fb.js (src/adapter.js bundled with firebase 13.4.0) is built separately:
  npx esbuild src/adapter.js --bundle --minify --format=iife --outfile=<out-dir>/fb.js
"""
import os, re, sys
SRC = os.path.dirname(os.path.abspath(__file__))
FILES = {'ENGINE': 'engine', 'BIG2': 'big2', 'MJ': 'mahjong', 'MJVIEW': 'mjview', 'RK': 'rummy', 'RKVIEW': 'rkview',
         'PROFILE': 'profile', 'CP': 'cpoker', 'CPVIEW': 'cpview', 'EXTRAS': 'extras', 'GUIDE': 'guide', 'SOCIAL': 'social',
         'ANIM': 'anim', 'JOKERS': 'jokers', 'QR': 'qrcode', 'LEAGUE': 'league'}

def page(standalone=True):
    s = open(os.path.join(SRC, 'ui.html')).read()
    for ph, f in FILES.items():
        tag = '/*' + ph + '*/'
        if tag not in s: continue
        assert s.count(tag) == 1, tag
        code = open(os.path.join(SRC, f + '.js')).read().replace("if (typeof module !== 'undefined') module.exports", 'if (false) module.exports')
        s = s.replace(tag, code)
    if standalone:
        i = s.index('<script>')
        s = s[:i] + '<script src="config.js"></script>\n<script src="fb.js"></script>\n' + s[i:]
        s = s.replace('</head>', '<link rel="manifest" href="manifest.json"><link rel="icon" href="icon.svg"><meta name="theme-color" content="#1d2f4a"><meta name="apple-mobile-web-app-capable" content="yes">\n</head>', 1)
    return s

if __name__ == '__main__':
    out = sys.argv[1]; os.makedirs(out, exist_ok=True)
    open(os.path.join(out, 'index.html'), 'w').write(page())
    print('built', os.path.join(out, 'index.html'))
