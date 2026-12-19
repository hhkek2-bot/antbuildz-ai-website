from crawl import *
raw=json.loads((OUT/'pages.json').read_text())+json.loads((OUT/'rendered-link-checks.json').read_text());rend=json.loads((OUT/'rendered-pages.json').read_text());rend+=json.loads((OUT/'rendered-extra.json').read_text()) if (OUT/'rendered-extra.json').exists() else []
byurl={r['url']:r for r in raw};render={r.get('requested'):r for r in rend};refs=collections.defaultdict(set);rrefs=collections.defaultdict(set);vrefs=collections.defaultdict(set)
for r in raw:
 for x in r.get('links',[]):refs[norm(x)].add(r['url'])
for r in rend:
 for x in r.get('links',[]):
  rrefs[norm(x['url'])].add(r['requested'])
  if x['visible']:vrefs[norm(x['url'])].add(r['requested'])
issues=[]
for url,r in byurl.items():
 rd=render.get(url,{})
 kind='HTTP 404' if r['status']==404 else 'HTTP 200 renders not found' if r['status']==200 and rd.get('bodyError') else None
 if kind:issues.append({'url':url,'status':r['status'],'failure':kind,'initial_html_referrers':'; '.join(sorted(refs[url])),'rendered_dom_referrers':'; '.join(sorted(rrefs[url])),'visible_referrers_at_capture':'; '.join(sorted(vrefs[url]))})
with (OUT/'broken-links.csv').open('w') as f:
 w=csv.DictWriter(f,fieldnames=issues[0].keys());w.writeheader();w.writerows(issues)
(OUT/'issues.json').write_text(json.dumps(issues,indent=2));print('COUNTS',collections.Counter(x['failure'] for x in issues))
print('VISIBLE404',[(x['url'],x['visible_referrers_at_capture']) for x in issues if x['visible_referrers_at_capture']])
sitemap=set(json.loads((OUT/'sitemap-urls.json').read_text()));pub=[r for r in rend if r.get('requested') in sitemap];
summary={'sitemap_urls':len(sitemap),'http_url_inventory':len(byurl),'rendered_pages':len(rend),'sitemap_rendered':len(pub),'issues':len(issues),'http_404':len([i for i in issues if i['status']==404]),'http_200_error_pages':len([i for i in issues if i['status']==200]),'sitemap_noindex':sum(any('noindex' in x for x in r.get('robots',[])) for r in pub),'sitemap_canonical_missing':sum(not r.get('canonical') for r in pub),'sitemap_error_pages':sum(r.get('bodyError',False) for r in pub)}
(OUT/'summary.json').write_text(json.dumps(summary,indent=2));print('SUMMARY',summary)
# Only evaluate fragments against fully rendered canonical targets; do not call hidden or untested fragments broken.
canon={U.urlsplit(r.get('url','')).path:r for r in rend};frags=[]
for r in rend:
 for x in r.get('links',[]):
  p=U.urlsplit(x['url']);dest=canon.get(p.path)
  if p.netloc=='antbuildz.ai' and p.fragment and ':~:text' not in p.fragment and dest and not dest.get('bodyError') and U.unquote(p.fragment) not in dest.get('ids',[]):frags.append({'source':r['requested'],'target':x['url'],'visible':x['visible']})
(OUT/'fragment-candidates.json').write_text(json.dumps(frags,indent=2));print('FRAGMENT_CANDIDATES',len(frags),frags[:10])
