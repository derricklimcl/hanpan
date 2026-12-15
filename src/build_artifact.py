import shutil
W='/tmp/work/'; s=open(W+'ui.html').read()
for ph,f in [('ENGINE','engine'),('BIG2','big2'),('MJ','mahjong'),('MJVIEW','mjview'),('RK','rummy'),('RKVIEW','rkview'),('PROFILE','profile'),('CP','cpoker'),('CPVIEW','cpview'),('EXTRAS','extras'),('GUIDE','guide'),('SOCIAL','social'),('ANIM','anim'),('JOKERS','jokers'),('QR','qrcode'),('LEAGUE','league')]:
    tag='/*'+ph+'*/'; assert s.count(tag)==1, tag
    s=s.replace(tag, open(W+f+'.js').read().replace('if (typeof module !== \'undefined\') module.exports','if (false) module.exports'))
open('/mnt/project-files/gostop-app/index.html','w').write(s)
for f in ['ui.html','engine.js','big2.js','mahjong.js','mjview.js','rummy.js','rkview.js','profile.js','cpoker.js','cpview.js','extras.js','guide.js','social.js']:
    shutil.copy(W+f,'/mnt/project-files/gostop-app/src/'+f)
print(len(s))
