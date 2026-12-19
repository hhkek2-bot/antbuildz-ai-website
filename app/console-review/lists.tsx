import {useState} from 'react';
import {records, sources} from './content';
import s from './review.module.css';

export function Library({page,items,add}:{page:string;items:string[][];add:(row:string[])=>void}) {
 const [query,search]=useState('');
 const [filter,choose]=useState('');
 const [open,toggle]=useState(false);
 const [type,method]=useState('Text');
 const data=records[page]||items;
 const rows=data.filter(row=>(!filter||row[2]===filter)&&row.join(' ').toLowerCase().includes(query.toLowerCase()));
 return <>
 {page==='Knowledge Base'&&<>
 <button className={s.primary} onClick={()=>toggle(!open)}>{open?'Cancel':'+ Add source'}</button>
 {open&&<form className={s.card} onSubmit={e=>{
 e.preventDefault();
 const f=new FormData(e.currentTarget);
 const file=f.get('file') as File;
 const name=type==='Document'?file.name:String(f.get('title'));
 add([name,type,String(f.get('category')),type==='Document'?'Filename only · No file contents read':String(f.get('body'))]);
 toggle(false);choose('');search('');
 }}>
 <h2>Add a sample source</h2>
 <p>Only visible in this preview. Use sample content. No upload, crawl or indexing takes place.</p>
 <div className={s.pair}><label>Category<select name="category">{[...sources.map(row=>row[2]),'Website Content','Procedures','Other'].map(v=><option key={v}>{v}</option>)}</select></label>
 <label>Source type<select value={type} onChange={e=>method(e.target.value)}>{['Text','Website','Document'].map(v=><option key={v}>{v}</option>)}</select></label></div>
 {type==='Document'?<label>Sample file<input required type="file" name="file"/></label>:<><label>Source name<input required pattern=".*\S.*" name="title"/></label>
 <label>{type==='Website'?'Website address':'Example answer'}{type==='Website'?<input required type="url" name="body"/>:<textarea required name="body"/>}</label></>}
 <button className={s.primary}>Add to preview</button></form>}
 </>}
 <section className={s.card}>
 <div className={s.pair}><label>Search<input type="search" placeholder="Search records" value={query} onChange={e=>search(e.target.value)}/></label>
 <label>Filter<select value={filter} onChange={e=>choose(e.target.value)}><option value="">All records</option>{Array.from(new Set(data.map(row=>row[2]))).map(v=><option key={v}>{v}</option>)}</select></label></div>
 {rows.map(([name,company,status,detail,reply],i)=><details key={name+i} className={s.record}>
 <summary><span><b>{name}</b><small>{company}</small></span><span className={s.tag}>{status}</span></summary>
 <p>{detail}</p>{reply&&<p>{reply}</p>}</details>)}
 {!rows.length&&<><p>No matching records.</p><button onClick={()=>{search('');choose('')}}>Clear filters</button></>}
 </section></>
}
