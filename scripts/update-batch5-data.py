"""Refresh pinned Unicode/CLDR snapshots and the three locally shipped FIGlet fonts."""
from pathlib import Path
import json, urllib.request, hashlib
out=Path('packages/core/src/data/batch5'); out.mkdir(parents=True,exist_ok=True); sources=[]
def fetch(url):
 data=urllib.request.urlopen(url).read(); sources.append({'url':url,'sha256':hashlib.sha256(data).hexdigest(),'bytes':len(data)}); return data
base='https://raw.githubusercontent.com/unicode-org/cldr-json/48.0.0/cldr-json/'
annotations={}
for path in ['cldr-annotations-full/annotations/zh/annotations.json','cldr-annotations-derived-full/annotationsDerived/zh/annotations.json']:
 d=json.loads(fetch(base+path)); annotations.update(next(iter(d.values()))['annotations'])
raw=fetch('https://unicode.org/Public/17.0.0/emoji/emoji-test.txt').decode(); entries=[]; group=''
for line in raw.splitlines():
 if line.startswith('# group:'): group=line.split(': ',1)[1]
 if '; fully-qualified' not in line: continue
 left,comment=line.split('#',1); emoji=''.join(chr(int(c,16)) for c in left.split(';')[0].split()); name=comment.strip().split(' ',2)[2]
 a=annotations.get(emoji,annotations.get(emoji.replace('\ufe0f',''),{})); entries.append({'emoji':emoji,'name':a.get('tts',[name])[0],'keywords':a.get('default',[]),'en':name,'group':group})
(out/'emoji.json').write_text(json.dumps(entries,ensure_ascii=False,separators=(',',':'))+'\n')
for font in ['Standard','Small','Slant']:
 text=Path('node_modules/figlet/fonts/'+font+'.flf').read_text(); (out/('font-'+font.lower()+'.js')).write_text('export default '+json.dumps(text)+';\n')
snapshots=[]
for file in ['node_modules/@scure/bip39/wordlists/english.js','node_modules/@scure/bip39/wordlists/simplified-chinese.js','node_modules/@scure/bip39/wordlists/traditional-chinese.js','node_modules/libphonenumber-js/metadata.max.json','node_modules/ibantools/jsnext/ibantools.js']:
 data=Path(file).read_bytes(); snapshots.append({'file':file,'bytes':len(data),'sha256':hashlib.sha256(data).hexdigest()})
(out/'sources.json').write_text(json.dumps({'npmSnapshots':snapshots,'date':'2026-12-11','unicode':'17.0.0','cldr':'48.0.0','emojiCount':len(entries),'sources':sources},ensure_ascii=False,indent=2)+'\n')
print(len(entries),'emoji')
