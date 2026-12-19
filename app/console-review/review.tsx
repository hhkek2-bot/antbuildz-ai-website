'use client';

import Image from 'next/image';
import {useRef,useState,type ReactNode} from 'react';
import {Icon} from './icons';
import {groups,notes,records,sources,tabs} from './content';
import {Library} from './lists';
import s from './review.module.css';

const defaults: Record<string,string>={
 name:'AI Sales Specialist',role:'Equipment rental advisor',avatar:'Assistant icon',tone:'Professional',welcome:'How can I help you today?',
 questions:'I need a scissor lift\nCompare forklift options\nRequest a quotation',prompt:'Ask about equipment rental…',
 email:'sales@northline.example',phone:'+65 0000 0000',scope:'Equipment specifications, rental terms and delivery options.',
 exclude:'Final prices, confirmed availability and site safety approval.',language:'Match the customer',style:'Short and practical',
 trigger:'When a customer requests a quotation or asks to speak to a person.',days:'Mon Tue Wed Thu Fri',start:'09:00',end:'18:00',
 after:'Collect contact details for the team to follow up.',zone:'Singapore (UTC+8)',colour:'#172554',font:'Inter',size:'14',wall:'Mist',
 company:'Northline Equipment',industry:'Rental & leasing',description:'We supply access equipment and forklifts for industrial projects.'
};
const pages:Record<string,[string,number]>={
 Overview:['See what needs attention across your workspace.',13],
 'Company Profile':['Shared by every agent in your workspace.',14],
 'Agent Setup':['Set how your agent introduces itself and speaks to customers.',2],
 'Knowledge Base':['Add approved answers, documents and website content.',11],
 'Product Data':['Explore sample product records. Live catalogue access is unverified.',10],
 'Test Agent':['Try a scripted conversation using your current settings.',15],
 Deploy:['Share a chat link or add chat to your website.',16],
 Conversations:['Review customer messages and follow-up status.',17],
 Leads:['Customers who engaged in chat. Qualification is tracked separately.',18],
 Quotations:['Quotations customers generated on your website or Webstore.',19],
 'Customer Sign-ins':['Registrations and sign-ins on your Webstore.',20],
 Settings:['Manage personal security and workspace preferences.',22],
 'Billing & Usage':['Illustrative credit usage and payment information.',21]
};
const link='https://northline.example/ai';
const snippet='<div data-chat="sample"></div>';
export default function Review(){
 const [page,setPage]=useState('Agent Setup'),[tab,setTab]=useState(0);
 const [review,setReview]=useState(false),[note,setNote]=useState(0);
 const [draft,setDraft]=useState(defaults),[saved,setSaved]=useState(defaults);
 const [items,setItems]=useState(sources);
 const [messages,chat]=useState<string[]>([]),[text,type]=useState('');
 const [status,notify]=useState('');
 const dialog=useRef<HTMLDialogElement>(null),drawer=useRef<HTMLDialogElement>(null);
 const setup=page==='Agent Setup', editing=setup||page==='Company Profile';
 const keys=Object.keys(defaults).filter(k=>['company','industry','description'].includes(k)===!setup);
 const dirty=keys.some(k=>draft[k]!==saved[k]);
 function navigate(p:string){setPage(p);drawer.current?.close();notify('');window.scrollTo(0,0)}
 function update(k:string,v:string){setDraft(d=>({...d,[k]:v}));notify('')}
 function field(k:string,label:string,kind:string|string[]='text',hint=''){
 const props={value:draft[k],onChange:(e:{target:{value:string}})=>update(k,e.target.value)};
 return <label>{label}{hint&&<small>{hint}</small>}{Array.isArray(kind)?<select {...props}>{kind.map(v=><option key={v}>{v}</option>)}</select>:kind==='area'?<textarea rows={3} {...props}/>:<input type={kind} {...props}/>}</label>
 }
 function inspect(n:number){setNote(n);dialog.current?.showModal()}
 function pin(n:number){return review?<button className={s.pin} aria-label={'Note '+n+' · '+notes[n-1][1]} onClick={()=>inspect(n)}>{n}</button>:null}
 function card(title:string,n:number,children:ReactNode){return <section className={s.card}><h2>{title} {n>0&&pin(n)}</h2>{children}</section>}
 function avatar(){return <span className={s.bot} aria-hidden="true">{draft.avatar==='Assistant icon'?'✦':draft.avatar}</span>}
 function nav(){return <>
 <div className={s.brand}><span className="antbuildz-ai-wordmark"><span className="antbuildz-ai-wordmark__brand"><Image src="/images/antbuildz-wordmark.png" alt="Antbuildz" width={1471} height={225} unoptimized/></span><span className="antbuildz-ai-wordmark__ai">.ai</span></span><button className={s.mobile} aria-label="Close navigation" onClick={()=>drawer.current?.close()}><Icon name="close"/></button></div>
 <nav aria-label="Console">{groups.map(([group,...links],i)=><div key={group}>
 {i===1&&<details className={s.agent}><summary>{avatar()}<span><small>Active agent</small><b>{draft.name||'Untitled agent'}</b></span>⌄</summary><p>One agent in this sample workspace.</p></details>}
 {group&&<div className={s.group}>{group}{i===1&&pin(1)}</div>}
 {links.map(p=><button key={p} aria-current={p===page?'page':undefined} onClick={()=>navigate(p)}><Icon name={p}/>{p}</button>)}
 </div>)}</nav>
 <div className={s.bottom}><button onClick={()=>navigate('Billing & Usage')}>Credits remaining <b>740 / 1,000</b></button><progress value="740" max="1000"/>
 <details><summary><b>Account</b> · Northline</summary><button onClick={()=>navigate('Settings')}>Sign-in & security</button></details></div></>}
 function send(value:string){
 if(!value.trim())return;
 chat(m=>[...m,value,/quot|price|cost/i.test(value)?'Please share your rental dates and site location so our team can prepare a quotation.':/fork/i.test(value)?'What load weight and aisle width should we check?':'What working height and rental dates do you need?']);type('');
 }
 function preview(){return <section className={s.preview}>
 <div className={s.row}><b>{setup?'Live preview':'Test conversation'}</b><button onClick={()=>{chat([]);type('')}}>Reset</button></div>
 <div className={s.chat} style={{fontFamily:draft.font==='Inter'?'var(--font-body)':draft.font,fontSize:draft.size+'px',background:draft.wall==='Mist'?'#f1eff8':'white'}}>
 <div className={s.chatHead} style={{background:draft.colour}}>{avatar()}<span><b>{draft.name}</b><small>{draft.role}</small></span></div>
 <div className={s.thread} ref={el=>{if(el&&messages.length)el.scrollTop=el.scrollHeight}}><div>{draft.welcome}</div>
 {!messages.length&&draft.questions.split('\n').filter(v=>v.trim()).map((q,i)=><button key={i} onClick={()=>send(q)}>{q}</button>)}
 {messages.map((m,i)=><div key={i} style={i%2?{}:{background:draft.colour,color:'white',alignSelf:'flex-end'}}>{m}</div>)}</div>
 <form onSubmit={e=>{e.preventDefault();send(text)}}><input aria-label="Test message" value={text} placeholder={draft.prompt} onChange={e=>type(e.target.value)}/><button className={s.primary} aria-label="Send test message"><Icon name="arrow"/></button></form></div>
 <small>Scripted replies · No messages are sent</small></section>}
 async function copy(value:string){try{await navigator.clipboard.writeText(value);notify(value===link?'Sample link copied':'Sample code copied')}catch{notify('Select the example and copy it manually.')}}
 function content(){
 if(setup&&tab===0)return <>
 {card('Agent Identity',3,<>{field('name','Agent Name')}<div><label>Avatar</label><small>Choose an assistant icon for this preview.</small><div className={s.avatars}>{['Assistant icon','🍅','🤖','🦊','🐝','🌻','⚡','🎯','🔧'].map(v=><button key={v} aria-label={v} aria-pressed={draft.avatar===v} onClick={()=>update('avatar',v)}>{v==='Assistant icon'?'✦':v}</button>)}</div></div>
 <div><label>Communication Tone</label><small>How the assistant should sound in replies.</small></div><div className={s.tones}>{[['Professional','Professional & Formal','Composed and respectful. Precise wording, no slang or emoji.'],['Friendly','Friendly & Approachable','Warm and easy to talk to, while staying credible for equipment sales.'],['Casual','Casual & Conversational','Relaxed, plain-spoken chat. Still accurate on specs, price, and safety.']].map(([v,title,desc])=><button key={v} aria-pressed={draft.tone===v} onClick={()=>update('tone',v)}>{title}<small>{desc}</small></button>)}</div><div><label>Public chat address</label><small>Installation and sharing options are available in Deploy.</small><button onClick={()=>navigate('Deploy')}>{link} ↗</button></div></>)}
 {card('Contact information',0,<><p>This contact information is visible to customers.</p><div className={s.pair}>{field('email','Email','email')}{field('phone','Phone','tel')}</div></>)}
 {card('Chat welcome screen config',4,<>{field('role','Agent role')}{field('welcome','Greeting')}{field('questions','Suggested questions','area','One per line. Customers can select a question to start chatting.')}{field('prompt','Message box prompt')}</>)}</>;
 if(setup&&tab===1)return <>
 {card('Answer boundaries',5,<>{field('scope','Topics this agent can answer','area')}{field('exclude','Topics to refer to your team','area')}<div className={s.pair}>{field('language','Language',['Match the customer','English'])}{field('style','Reply style',['Short and practical','Detailed'])}</div></>)}
 {card('Human handover',6,<>{field('trigger','When should a person take over?','area')}{field('zone','Time zone',['Singapore (UTC+8)','Bangkok (UTC+7)'])}
 <b>Working days</b><div className={s.days}>{'Mon Tue Wed Thu Fri Sat Sun'.split(' ').map(day=>{const all=draft.days.split(' '),on=all.includes(day);return <button key={day} aria-pressed={on} onClick={()=>update('days',(on?all.filter(x=>x!==day):[...all,day]).join(' '))}>{day}</button>})}</div>
 <div className={s.pair}>{field('start','Start time','time')}{field('end','End time','time')}</div>{field('after','Outside working hours','area')}</>)}</>;
 if(setup)return card('Chat appearance',7,<><p>Applies to all agents in this workspace. Preview the change before saving.</p><b>Theme preset</b><div className={s.days}>{['#172554','#0f766e','#6b21a8'].map((v,i)=><button key={v} aria-pressed={draft.colour===v} style={{background:v,color:'white'}} onClick={()=>update('colour',v)}>{draft.colour===v?'✓ ':''}{['Navy','Teal','Violet'][i]}</button>)}</div>{field('font','Typography',['Inter','Georgia','Arial'])}{field('size','Text size in pixels',['14','16','18'])}{field('wall','Chat background',['Mist','White'])}</>);
 if(page==='Company Profile')return card('Company information',0,<>{field('company','Company name')}{field('industry','Industry')}{field('description','Business description','area')}<small>Shared across the workspace. Your company logo also appears on the Webstore.</small></>);
 if(page==='Overview')return <><div className={s.tones}>{['Conversations','Leads','Quotations'].map(k=><button key={k} onClick={()=>navigate(k)}><h2>{records[k].length}</h2>{k}</button>)}</div>
 {card('Latest enquiries',0,records.Conversations.slice(0,2).map(([n,,state,msg])=><button key={n} onClick={()=>navigate('Conversations')}>{n} · {state}<small>{msg}</small></button>))}
 <details className={s.card}><summary>Setup guide</summary>{['Company Profile','Agent Setup','Knowledge Base','Test Agent','Deploy','Conversations'].map(k=><button key={k} onClick={()=>navigate(k)}>{k}</button>)}</details></>;
 if(page==='Test Agent')return <>{preview()}<div className={s.row}>{['Agent Setup','Knowledge Base'].map(k=><button key={k} onClick={()=>navigate(k)}>{k}</button>)}</div></>;
 if(page==='Deploy')return <>{card('Share a chat link',0,<><code>{link}</code><button onClick={()=>copy(link)}>Copy sample link</button></>)}{card('Add chat to your website',0,<details><summary>Show example code</summary><pre>{snippet}</pre><button onClick={()=>copy(snippet)}>Copy sample code</button></details>)}<p role="status">{status}</p></>;
 if(page==='Settings')return <>{card('Sign-in & security',0,<p>Your personal sign-in is shared with Antbuildz. Password changes are disabled in this preview.</p>)}{card('Email notifications',9,<><b>New conversation started · Always on</b><p>Workspace alert for team members, including invitees as described in the Console.</p></>)}{card('Team members & permissions',8,<><p>People with access to this workspace</p><div className={s.row}>Jo Lim <b>Owner</b></div><div className={s.row}>Sam Tan <b>Admin</b></div></>)}</>;
 if(page==='Billing & Usage')return <>{card('Plan & usage',0,<><b>740 of 1,000 sample credits remaining</b><progress value="740" max="1000"/><p>260 credits used this month</p></>)}{['Payment history','Payment methods'].map(label=><details className={s.card} key={label}><summary>{label}</summary><p>No {label.toLowerCase()} in this sample workspace.</p></details>)}</>;
 return <>{page==='Knowledge Base'&&review&&<div>Adding a source {pin(12)}</div>}<Library key={page} page={page} items={items} add={row=>setItems([row,...items])}/></>;
 }
 const info=notes[note-1];
 return <div data-console-system="" className={s.root}>
 <aside className={s.side}>{nav()}</aside>
 <dialog className={s.drawer} ref={drawer} aria-label="Navigation">{nav()}</dialog>
 <main className={s.main}>
 <header><button className={s.mobile} aria-label="Open navigation" onClick={()=>drawer.current?.showModal()}><Icon name="menu"/></button>
 <span className={s.local}>Local preview</span><div className={s.actions}>{review&&<button onClick={()=>inspect(0)}>Checklist</button>}<button aria-pressed={review} onClick={()=>setReview(!review)}><Icon name="help"/> Review notes</button><button onClick={()=>navigate('Test Agent')}><Icon name="Test Agent"/> Test Agent</button></div></header>
 <div className={s.frame}>
 {review&&<p className={s.banner}>Select a numbered note to see the issue, proposed change and check.</p>}
 <div className={s.row}><div><h1>{page} {setup&&<span className={s.agentBadge}>✦ AI Sales Specialist</span>} {pin(pages[page][1])}</h1><p>{setup?"Configure your agent's identity, tone, and contact details.":pages[page][0]}</p></div>{editing&&<button className={s.topSave} disabled={!dirty} onClick={()=>{setSaved({...saved,...Object.fromEntries(keys.map(k=>[k,draft[k]]))});notify('Saved in preview')}}>Save Changes</button>}</div>
 {setup&&<div className={s.tabs}>{tabs.map((v,i)=><button key={v} aria-pressed={i===tab} onClick={()=>setTab(i)}>{v}</button>)}</div>}
 <div className={setup?s.columns:s.single}><div className={s.stack}>{content()}</div>{setup&&tab===2&&preview()}</div>
 </div>
 {editing&&<footer className={s.save}><small role="status">{dirty?'Unsaved changes':status||'Sample data · Resets on reload'}</small><button disabled={!dirty} onClick={()=>{setDraft({...draft,...Object.fromEntries(keys.map(k=>[k,saved[k]]))});notify('Changes discarded')}}>Discard</button><button className={s.primary} disabled={!dirty} onClick={()=>{setSaved({...saved,...Object.fromEntries(keys.map(k=>[k,draft[k]]))});notify('Saved in preview')}}>Save changes</button></footer>}
 </main>
 <dialog ref={dialog} className={s.notes} aria-label="Design review">
 <div className={s.row}><b>{info?'Note '+note+' · '+info[0]:'Implementation checklist'}</b><button aria-label="Close notes" onClick={()=>dialog.current?.close()}><Icon name="close"/></button></div>
 {info?<><h2>{info[1]}</h2>{['Current experience','Proposed change','How to verify'].map((v,i)=><section key={v}><b>{v}</b><p>{info[i+2]}</p></section>)}<button onClick={()=>setNote(0)}>All 22 notes</button></>:['P0','P1','P2'].map((v,i)=><section key={v}><h2>{v} · {['Resolve before uploads','Core workflows','Clarity and polish'][i]}</h2>{notes.map(([priority,title],j)=>priority===v&&<button key={title} onClick={()=>{setNote(j+1);dialog.current?.scrollTo(0,0)}}>{j+1}. {title}</button>)}</section>)}</dialog>
 </div>
}
