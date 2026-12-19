from crawl import *
p=OUT/'rendered-pages.json';rendered=json.loads(p.read_text());known={r['url'] for r in json.loads((OUT/'pages.json').read_text())};links={norm(x['url']) for r in rendered for x in r.get('links',[]) if U.urlsplit(x['url']).netloc=='antbuildz.ai' and U.urlsplit(x['url']).scheme=='https'};results=[];prev=OUT/'rendered-link-checks.json'
if prev.exists():results=json.loads(prev.read_text());known.update(r['url'] for r in results)
for wave in range(4):
 batch=sorted(links-known)
 if not batch:break
 rr=list(ThreadPoolExecutor(4).map(fetch,batch));known.update(batch);results.extend(rr)
 for r in rr:
  for x in r.get('links',[]):
   if U.urlsplit(x).netloc=='antbuildz.ai' and U.urlsplit(x).scheme=='https':links.add(norm(x))
 prev.write_text(json.dumps(results,indent=2));print('RENDER_LINKS',len(results),dict(collections.Counter(r['status'] for r in results)),flush=True)
print(json.dumps([{k:r.get(k) for k in ['url','status','final_url','title']} for r in results if r['status']!=200],indent=2),flush=True)
