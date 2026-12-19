from crawl import *
a=json.loads((OUT/'pages.json').read_text());e=json.loads((OUT/'extra-checks.json').read_text());disc=json.loads((OUT/'discovery.json').read_text())
redirects=[r['url'] for r in a+e if 300<=r['status']<400];rr=list(ThreadPoolExecutor(4).map(fetch,redirects));(OUT/'redirect-checks.json').write_text(json.dumps(rr,indent=2));print('REDIRECTS',json.dumps([{k:r.get(k) for k in ['url','status','final_url','redirects']} for r in rr]),flush=True)
# Recheck actual broken links with independent curl status to confirm persistent failures.
recheck=[]
import subprocess
for r in a:
 if r['status']==404:
  p=subprocess.run(['curl','-sS','-L','--max-time','25','-o','/dev/null','-w','%{http_code}',r['url']],text=True,capture_output=True);recheck.append({'url':r['url'],'status':p.stdout,'error':p.stderr})
(OUT/'broken-recheck.json').write_text(json.dumps(recheck,indent=2));print('BROKEN_RECHECK',len(recheck),collections.Counter(x['status'] for x in recheck),flush=True)
links=set()
for r in disc:
 if r['url'].endswith('/llms.txt'):links.update(re.findall(r'https://antbuildz\.ai[^\s\)\]>]+',r['text']))
links={norm(u.rstrip('.,')) for u in links};known={r['url'] for r in a};more=list(ThreadPoolExecutor(4).map(fetch,sorted(links-known)));(OUT/'llms-checks.json').write_text(json.dumps(more,indent=2));print('LLMS',len(more),collections.Counter(x['status'] for x in more),flush=True)
assets=sorted(set(x for r in a for x in r.get('assets',[]) if U.urlsplit(x).netloc=='antbuildz.ai'))
def check_asset(url):
 r={'url':url};tr=Trace()
 try:
  try:resp=urllib.request.build_opener(tr).open(urllib.request.Request(url,headers={'User-Agent':UA,'Range':'bytes=0-1023'}),timeout=20)
  except urllib.error.HTTPError as e:resp=e
  r.update(status=resp.code,content_type=resp.headers.get('Content-Type'),content_length=resp.headers.get('Content-Length'),final_url=resp.geturl());resp.read(1024);resp.close()
 except Exception as e:r.update(status=0,error=str(e))
 return r
ar=list(ThreadPoolExecutor(5).map(check_asset,assets));(OUT/'assets.json').write_text(json.dumps(ar,indent=2));print('ASSETS',len(ar),collections.Counter(x['status'] for x in ar),flush=True)
external=sorted(set(norm(x) for r in a for x in r.get('links',[]) if U.urlsplit(x).scheme in ['http','https'] and U.urlsplit(x).netloc not in ['antbuildz.ai','www.antbuildz.ai']))
er=list(ThreadPoolExecutor(3).map(check_asset,external));(OUT/'external-links.json').write_text(json.dumps(er,indent=2));print('EXTERNAL',len(er),collections.Counter(x['status'] for x in er),flush=True)
