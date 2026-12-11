#!/usr/bin/env python3
"""更新随站 IEEE 注册表。仅维护时联网，页面查询永不联网。"""
import csv, datetime, hashlib, io, json, pathlib, sys, urllib.request
root = pathlib.Path(__file__).resolve().parent.parent
sources = [('MA-L','https://standards-oui.ieee.org/oui/oui.csv','oui'),('MA-M','https://standards-oui.ieee.org/oui28/mam.csv','mam'),('MA-S','https://standards-oui.ieee.org/oui36/oui36.csv','oui36')]
rows, metadata = {}, []
for registry, url, name in sources:
    cached = pathlib.Path('/tmp/mdtools-'+name+'.csv')
    data = cached.read_bytes() if '--from-cache' in sys.argv and cached.exists() else urllib.request.urlopen(url).read()
    entries = list(csv.DictReader(io.StringIO(data.decode('utf-8-sig'))))
    for row in entries:
        rows[row['Assignment'].lower()] = row['Organization Name']
    metadata.append(dict(registry=registry,url=url,sha256=hashlib.sha256(data).hexdigest(),entries=len(entries)))
folder = root/'packages/core/src/data'
(folder/'mac-prefixes.json').write_text(json.dumps(rows,ensure_ascii=False,separators=(',',':'))+'\n')
(folder/'mac-sources.json').write_text(json.dumps(dict(retrieved=datetime.datetime.now(datetime.timezone.utc).date().isoformat(),sources=metadata),ensure_ascii=False,indent=2)+'\n')
print('MAC prefixes:',len(rows))
