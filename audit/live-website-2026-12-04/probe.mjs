import fs from 'node:fs';import WebSocket from 'ws';
const out='/Volumes/AI-Work/Projects/Antbuildz/antbuildz-ai-website/audit/2026-12-04';
const port=fs.readFileSync(out+'/browser-profile/DevToolsActivePort','utf8').split('\n')[0];
const targets=await(await fetch(`http://127.0.0.1:${port}/json/list`)).json();const target=targets.find(t=>t.type==='page'&&t.url.startsWith('https://antbuildz.ai'));
if(!target)throw Error('Owned audit page missing');
const ws=new WebSocket(target.webSocketDebuggerUrl);await new Promise((r,j)=>{ws.on('open',r);ws.on('error',j)});
let seq=0,pending=new Map(),events=[],pageurl='';
ws.on('message',raw=>{const m=JSON.parse(raw);if(m.id){const p=pending.get(m.id);if(p){pending.delete(m.id);clearTimeout(p.timer);m.error?p.reject(Error(JSON.stringify(m.error))):p.resolve(m.result)}}else events.push({page:pageurl,...m})});
const send=(method,params={})=>new Promise((resolve,reject)=>{let id=++seq;let timer=setTimeout(()=>{pending.delete(id);reject(Error(method+' timeout'))},25000);pending.set(id,{resolve,reject,timer});ws.send(JSON.stringify({id,method,params}))});
const ev=async expression=>{const r=await send('Runtime.evaluate',{expression,awaitPromise:true,returnByValue:true});if(r.exceptionDetails)throw Error(r.exceptionDetails.text);return r.result.value};
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const extract=`(()=>{const visible=e=>e.getClientRects().length>0&&getComputedStyle(e).visibility!=='hidden';return {url:location.href,title:document.title,canonical:[...document.querySelectorAll('link[rel=canonical]')].map(e=>e.href),description:[...document.querySelectorAll('meta[name=description]')].map(e=>e.content),robots:[...document.querySelectorAll('meta[name=robots]')].map(e=>e.content),h1:[...document.querySelectorAll('h1')].map(e=>({text:e.textContent.trim(),visible:visible(e)})),text:document.body.innerText,links:[...document.querySelectorAll('a[href]')].map(e=>({url:e.href,text:e.textContent.trim(),visible:visible(e)})),images:[...document.images].map(e=>({src:e.currentSrc||e.src,complete:e.complete,width:e.naturalWidth,alt:e.getAttribute('alt'),visible:visible(e),loading:e.loading})),jsonld:[...document.querySelectorAll('script[type="application/ld+json"]')].map(e=>{try{return {valid:true,data:JSON.parse(e.textContent)}}catch{return {valid:false,text:e.textContent}}}),width:innerWidth,scrollWidth:document.documentElement.scrollWidth,height:document.documentElement.scrollHeight,ready:document.readyState,ids:[...document.querySelectorAll('[id]')].map(e=>e.id),bodyError:/Application error|Internal Server Error|This page is no longer available|Something went wrong|404.*not found/i.test(document.body.innerText)}})()`;
async function navigate(url,width=1440,height=1000){
 pageurl=url;events=[];await send('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:1,mobile:width<600});let nav=await send('Page.navigate',{url});if(nav.errorText)return {requested:url,error:nav.errorText};
 for(let i=0;i<60;i++){await sleep(150);try{if(await ev(`location.href!=="about:blank"&&document.readyState==='complete'&&!!document.body&&(!!document.querySelector('h1')||document.body.innerText.length>200)`))break}catch{}}
 await sleep(500);await ev(`(async()=>{for(let y=0;y<document.documentElement.scrollHeight;y+=800){scrollTo(0,y);await new Promise(r=>setTimeout(r,35))}scrollTo(0,0)})()`);await sleep(300);
 const r=await ev(extract);r.requested=url;r.events=events.filter(e=>['Runtime.exceptionThrown','Network.loadingFailed'].includes(e.method)||(e.method==='Network.responseReceived'&&e.params.response.status>=400));
 return r;
}
const all=JSON.parse(fs.readFileSync(out+'/rendered-link-checks.json'));
const previous=JSON.parse(fs.readFileSync(out+'/rendered-pages.json'));const seen=new Set(previous.map(r=>r.url?.split('?')[0]));
const urls=[...new Set(all.filter(r=>r.status===200&&r.content_type?.includes('html')&&!seen.has(r.final_url.split('?')[0])).map(r=>r.final_url.split('?')[0]))];
const result=[];
try{
 await send('Page.enable');await send('Runtime.enable');await send('Network.enable');
 for(const u of urls){let r;try{r=await navigate(u)}catch(e){r={requested:u,error:e.message}}result.push(r);fs.writeFileSync(out+'/rendered-extra.json',JSON.stringify(result,null,2));console.log('EXTRA',u,r.title,r.bodyError,r.error||'');}
 for(const [path,name] of [['/resources/quick-start-ai-agent','tutorial-error'],['/resources/ai-agent-console-billing','article-404']]){
 const r=await navigate('https://antbuildz.ai'+path);fs.writeFileSync(out+'/'+name+'-render.json',JSON.stringify(r,null,2));const ss=await send('Page.captureScreenshot',{format:'png'});fs.writeFileSync(out+'/screenshots/'+name+'.png',Buffer.from(ss.data,'base64'));
 }
 const help=await navigate('https://antbuildz.ai/help/ai');
 const opened=await ev(`(()=>{const b=[...document.querySelectorAll('button')].find(b=>b.textContent.includes('How do I test and improve my AI Agent'));if(!b)return {found:false};b.scrollIntoView({block:'center'});b.click();return {found:true}})()`);await sleep(300);
 const afterHelp=await ev(extract);fs.writeFileSync(out+'/help-expanded.json',JSON.stringify({opened,...afterHelp},null,2));let ss=await send('Page.captureScreenshot',{format:'png'});fs.writeFileSync(out+'/screenshots/help-expanded.png',Buffer.from(ss.data,'base64'));
 await navigate('https://antbuildz.ai/',390,844);
 const menu=await ev(`(()=>{const b=[...document.querySelectorAll('button')].find(b=>/menu/i.test(b.getAttribute('aria-label')||b.textContent));if(!b)return {found:false,buttons:[...document.querySelectorAll('button')].map(b=>({text:b.textContent,label:b.getAttribute('aria-label')})).slice(0,12)};b.click();return {found:true,label:b.getAttribute('aria-label')}})()`);await sleep(200);fs.writeFileSync(out+'/mobile-menu.json',JSON.stringify({menu,...await ev(extract)},null,2));ss=await send('Page.captureScreenshot',{format:'png'});fs.writeFileSync(out+'/screenshots/mobile-menu.png',Buffer.from(ss.data,'base64'));
}finally{ws.close()}
