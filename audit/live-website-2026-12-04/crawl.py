import urllib.request, urllib.error, urllib.parse as U, xml.etree.ElementTree as ET
from html.parser import HTMLParser
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
import json,time,csv,collections,re,hashlib
OUT=Path('/Volumes/AI-Work/Projects/Antbuildz/antbuildz-ai-website/audit/2026-12-04'); (OUT/'html').mkdir(exist_ok=True)
BASE='https://antbuildz.ai'; UA='Mozilla/5.0 (compatible; AntbuildzOwnerAudit/1.0)'
class Trace(urllib.request.HTTPRedirectHandler):
 def __init__(self): self.hops=[]
 def redirect_request(self,req,fp,code,msg,headers,newurl):
  self.hops.append({'url':req.full_url,'status':code,'target':newurl}); return super().redirect_request(req,fp,307 if code==308 else code,msg,headers,newurl)
Trace.http_error_308 = urllib.request.HTTPRedirectHandler.http_error_302
class Parse(HTMLParser):
 def __init__(self):
  super().__init__(); self.stack=[];self.text=[];self.links=[];self.assets=[];self.ids=[];self.meta={};self.canonical=[];self.h1=[];self.title=[];self.jsonld=[];self.noscript=[]
 def handle_starttag(self,tag,attrs):
  a=dict(attrs);self.stack.append(tag) if tag not in ['meta','link','img','input','source','br','hr','area','base','embed','param','track','wbr'] else None
  if a.get('id'):self.ids.append(a['id'])
  if tag=='a' and a.get('href'):self.links.append(a['href'])
  if tag=='meta':self.meta.setdefault(a.get('name',a.get('property','')).lower(),[]).append(a.get('content',''))
  if tag=='link' and 'canonical' in a.get('rel',''):self.canonical.append(a.get('href',''))
  if tag=='script' and a.get('src'):self.assets.append(a['src'])
  if tag in ['img','source'] and a.get('src'):self.assets.append(a['src'])
  if tag=='link' and a.get('rel') in ['stylesheet','icon','preload','modulepreload']:self.assets.append(a.get('href',''))
 def handle_endtag(self,tag):
  if tag in self.stack:self.stack=self.stack[:len(self.stack)-1-self.stack[::-1].index(tag)]
 def handle_data(self,data):
  d=data.strip()
  if not d:return
  if 'title' in self.stack:self.title.append(d)
  if 'script' in self.stack or 'style' in self.stack:return
  if 'noscript' in self.stack:self.noscript.append(d);return
  if 'h1' in self.stack:self.h1.append(d)
  if 'body' in self.stack:self.text.append(d)
def norm(url):
 p=U.urlsplit(url);return U.urlunsplit((p.scheme,p.netloc,p.path or '/',p.query,''))
def fetch(url):
 t=time.monotonic();tr=Trace();r={'url':url}
 try:
  req=urllib.request.Request(url,headers={'User-Agent':UA})
  try:resp=urllib.request.build_opener(tr).open(req,timeout=25)
  except urllib.error.HTTPError as e:resp=e
  body=resp.read(6_000_000);ctype=resp.headers.get('Content-Type','');final=resp.geturl()
  r.update(status=resp.code,final_url=final,redirects=tr.hops,seconds=round(time.monotonic()-t,3),content_type=ctype,bytes=len(body),headers=dict(resp.headers))
  if 'html' in ctype:
   html=body.decode('utf-8','replace');p=Parse();p.feed(html);key=hashlib.sha256(url.encode()).hexdigest()[:16];(OUT/'html'/f'{key}.html').write_text(html)
   r.update(title=' '.join(p.title),h1=p.h1,description=p.meta.get('description',[]),canonical=p.canonical,robots=p.meta.get('robots',[]),og_url=p.meta.get('og:url',[]),text=' '.join(p.text),noscript=' '.join(p.noscript),links=[U.urljoin(final,x) for x in p.links],assets=[U.urljoin(final,x) for x in p.assets if x],ids=p.ids,html_file=f'html/{key}.html')
  elif any(x in ctype for x in ['xml','text/plain']):r['text']=body.decode('utf-8','replace')
 except Exception as e:r.update(status=0,error=str(e),seconds=round(time.monotonic()-t,3),redirects=tr.hops)
 return r
if __name__=='__main__':
 special=[BASE+'/robots.txt',BASE+'/sitemap.xml',BASE+'/llms.txt'];pre=list(ThreadPoolExecutor(3).map(fetch,special));(OUT/'discovery.json').write_text(json.dumps(pre,indent=2))
 sitemap=[norm(x.text) for x in ET.fromstring(pre[1]['text']).iter() if x.tag.endswith('}loc')]
 (OUT/'sitemap-urls.json').write_text(json.dumps(sitemap,indent=2));todo=set(sitemap);seen=set();pages=[]
 for wave in range(8):
  batch=sorted(todo-seen)
  if not batch:break
  if len(seen)+len(batch)>350:raise RuntimeError('Safety URL bound')
  print('wave',wave,'fetching',len(batch),flush=True)
  results=list(ThreadPoolExecutor(4).map(fetch,batch));seen.update(batch);pages.extend(results)
  for r in results:
   for x in r.get('links',[]):
    p=U.urlsplit(x)
    if p.netloc=='antbuildz.ai' and p.scheme=='https' and not re.search(r'\.(pdf|mp4|webm|jpe?g|png|svg|zip|webp)$',p.path,re.I) and not p.path.startswith('/api/'):
     todo.add(norm(x))
  (OUT/'pages.json').write_text(json.dumps(pages,indent=2))
  print('total',len(pages),'status',dict(collections.Counter(r['status'] for r in pages)),flush=True)
 extra=['http://antbuildz.ai/','http://www.antbuildz.ai/','https://www.antbuildz.ai/','https://www.antbuildz.ai/pricing',BASE+'/audit-page-does-not-exist-20261204',BASE+'/resources/audit-page-does-not-exist-20261204',BASE+'/pricing/',BASE+'/ai-sales-agent',BASE+'/ai-agent-console',BASE+'/faqs',BASE+'/signup',BASE+'/signin',BASE+'/try-agent']
 extras=list(ThreadPoolExecutor(4).map(fetch,extra));(OUT/'extra-checks.json').write_text(json.dumps(extras,indent=2))
 fields=['url','status','final_url','title','canonical','robots','h1','bytes','seconds']
 with (OUT/'page-inventory.csv').open('w') as f:
  w=csv.DictWriter(f,fieldnames=fields);w.writeheader();w.writerows({k:json.dumps(r.get(k,'')) if isinstance(r.get(k),list) else r.get(k,'') for k in fields} for r in pages)
 print('COMPLETE',len(pages),'pages',len(sitemap),'sitemap URLs',flush=True)
