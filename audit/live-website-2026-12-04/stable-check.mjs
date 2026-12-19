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
const results=[];
try{
 await send('Page.enable');await send('Runtime.enable');await send('Network.enable');
 for(const p of ['/about','/who-we-serve/rental-businesses','/resources/quick-start-ai-agent']){
 let r=await navigate('https://antbuildz.ai'+p);await sleep(3000);r={...await ev(extract),requested:'https://antbuildz.ai'+p,events:r.events};results.push(r);console.log(p,r.canonical,r.title,r.bodyError,r.text.split(/\s+/).length);
 }
 fs.writeFileSync(out+'/stable-render-recheck.json',JSON.stringify(results,null,2));
}finally{ws.close()}
