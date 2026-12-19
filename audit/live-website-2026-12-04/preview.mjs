import fs from 'node:fs';import WebSocket from 'ws';
const out='/Volumes/AI-Work/Projects/Antbuildz/antbuildz-ai-website/audit/2026-12-04';
const port=fs.readFileSync(out+'/browser-profile/DevToolsActivePort','utf8').split('\n')[0];
const targets=await(await fetch(`http://127.0.0.1:${port}/json/list`)).json();const target=targets.find(t=>t.type==='page'&&t.id===JSON.parse(fs.readFileSync(out+'/browser-result-1.json')).data.targetId);
if(!target)throw Error('Owned audit page missing');
const ws=new WebSocket(target.webSocketDebuggerUrl);await new Promise((r,j)=>{ws.on('open',r);ws.on('error',j)});
let seq=0,pending=new Map(),events=[],pageurl='';
ws.on('message',raw=>{const m=JSON.parse(raw);if(m.id){const p=pending.get(m.id);if(p){pending.delete(m.id);clearTimeout(p.timer);m.error?p.reject(Error(JSON.stringify(m.error))):p.resolve(m.result)}}else events.push({page:pageurl,...m})});
const send=(method,params={})=>new Promise((resolve,reject)=>{let id=++seq;let timer=setTimeout(()=>{pending.delete(id);reject(Error(method+' timeout'))},25000);pending.set(id,{resolve,reject,timer});ws.send(JSON.stringify({id,method,params}))});
const ev=async expression=>{const r=await send('Runtime.evaluate',{expression,awaitPromise:true,returnByValue:true});if(r.exceptionDetails)throw Error(r.exceptionDetails.text);return r.result.value};
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const extract=`(()=>{const visible=e=>e.getClientRects().length>0&&getComputedStyle(e).visibility!=='hidden';return {url:location.href,title:document.title,canonical:[...document.querySelectorAll('link[rel=canonical]')].map(e=>e.href),description:[...document.querySelectorAll('meta[name=description]')].map(e=>e.content),robots:[...document.querySelectorAll('meta[name=robots]')].map(e=>e.content),h1:[...document.querySelectorAll('h1')].map(e=>({text:e.textContent.trim(),visible:visible(e)})),text:document.body.innerText,links:[...document.querySelectorAll('a[href]')].map(e=>({url:e.href,text:e.textContent.trim(),visible:visible(e)})),images:[...document.images].map(e=>({src:e.currentSrc||e.src,complete:e.complete,width:e.naturalWidth,alt:e.getAttribute('alt'),visible:visible(e),loading:e.loading})),jsonld:[...document.querySelectorAll('script[type="application/ld+json"]')].map(e=>{try{return {valid:true,data:JSON.parse(e.textContent)}}catch{return {valid:false,text:e.textContent}}}),width:innerWidth,scrollWidth:document.documentElement.scrollWidth,height:document.documentElement.scrollHeight,ready:document.readyState,ids:[...document.querySelectorAll('[id]')].map(e=>e.id),bodyError:/Application error|Internal Server Error|This page is no longer available|Something went wrong|404.*not found/i.test(document.body.innerText)}})()`;

try{
 await send('Page.enable');await send('Runtime.enable');await send('Emulation.setDeviceMetricsOverride',{width:1440,height:1000,deviceScaleFactor:1,mobile:false});
 await send('Page.navigate',{url:new URL('./Antbuildz-AI-Live-Website-Audit-2026-12-04.html',import.meta.url).href});
 await sleep(700);console.log(await ev(`({url:location.href,title:document.title,body:document.body.innerText.slice(0,200),images:[...document.images].map(e=>({width:e.naturalWidth})),width:innerWidth,scrollWidth:document.documentElement.scrollWidth})`));
 const s=await send('Page.captureScreenshot',{format:'png'});fs.writeFileSync(out+'/screenshots/report-preview.png',Buffer.from(s.data,'base64'));
}finally{ws.close()}
