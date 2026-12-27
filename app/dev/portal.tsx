'use client';
import {useEffect,useRef,useState} from 'react';
import type {Dashboard} from '../../lib/developer-stats';
import ThemeToggle from '../theme-toggle';

function Login({error}:{error:string}){
 const dialog=useRef<HTMLDialogElement>(null);
 useEffect(()=>{dialog.current?.showModal();},[]);
 return <dialog className="dev-login" ref={dialog} aria-labelledby="dev-heading" onCancel={()=>location.assign('/')}>
  <header><h2 id="dev-heading">Developer Sign In</h2><a href="/" aria-label="Close">×</a></header>
  <p>Use an approved account. Log out of the dashboard before opening a workspace.</p>
  {error&&<p role="alert">{error}</p>}
  {['Google','ChatGPT','Microsoft'].map(name=><a className="dev-provider" key={name}
   href={(name==='ChatGPT'?'/auth/chatgpt':'/auth/sign-in/'+name.toLowerCase())+'?return_to=%2Fdev'}>Continue with {name}</a>)}
 </dialog>;
}
const actions=['Status','Flag','Note','Event note','Event','Subevent','Membership','Archive','Event Settings','Event Lock','Subevent Lock','Order','Other edit'];
function Overview({data}:{data:Dashboard}){
 const [metric,setMetric]=useState<'changes'|'editors'>('changes');
 const peak=Math.max(1,...data.days.map(d=>d[metric]));
 const duration=data.period===1?'Today':data.period+' days';
 const total=data.days.reduce((sum,d)=>sum+d.changes,0);
 const cards=[['Total accounts',data.accounts],['Total organizations',data.organizations],['New accounts · '+duration,data.joined],['Active editors · '+duration,data.active]];
 return <>

  <div className="dev-cards">{cards.map(([title,value])=><section key={title}>{title}<strong>{value}</strong></section>)}</div>
  <p>{data.previous} active editors in the previous {data.period===1?'day':duration}. Activity includes {data.action||'all actions'}.</p>
  <section><header><select aria-label="Chart metric" value={metric} onChange={e=>setMetric(e.target.value==='editors'?'editors':'changes')}>
    <option value="changes">Recorded changes</option><option value="editors">Active editors</option>
   </select><b>{(metric==='changes'?total:data.active).toLocaleString()} · {duration}</b></header>
   <div className="dev-bars">{data.days.map(d=>{
    const label=d.date+' · '+d[metric]+' '+metric;
    return <div key={d.date} tabIndex={0} aria-label={label} data-tooltip={label} style={{height:100*d[metric]/peak+'%'}}/>;
   })}</div>
   <header><small>{data.days[0].date}</small><small>Today · UTC</small></header>
  </section>
  <div className="dev-split"><section><h2>Action log</h2><p>Latest 50 groups by minute · UTC</p>
   <div className="dev-log">{data.log.map(row=><div key={row.minute+row.organizer+row.action}>
    <time>{row.minute.slice(5).replace('T',' ')}</time><span>{row.organizer?'Editor '+row.organizer:'Unknown'}</span><span>{row.action}</span><b>×{row.total}</b>
   </div>)}{!data.log.length&&'No changes recorded.'}</div>
  </section><section><h2>Most active editors</h2><p>Recorded changes · {duration}</p>
   {data.leaders.map(([id,count])=><header key={id}><span>Editor {id}</span><b>{count}</b></header>)}
   {!data.leaders.length&&'No attributed activity.'}
  </section></div>

 </>;
}
export default function DeveloperPortal(){
 const [data,setData]=useState<Dashboard|null>(null);
 const [period,setPeriod]=useState('28');
 const [action,setAction]=useState('');
 const [status,setStatus]=useState('loading');
 useEffect(()=>{
  let active=true;
  const controller=new AbortController();
  let pending=false;
  const params=new URLSearchParams({days:period,action});
  async function load(){
   if(pending)return;
   pending=true;
   try{
    const response=await fetch('/api/dev?'+params,{cache:'no-store',signal:controller.signal});
    if(!response.ok&&response.status!==401)throw Error();
    const result=response.ok?await response.json() as Dashboard:null;
    if(!active)return;
    setData(result);
    setStatus(response.status===401?'login':response.ok?'ready':'error');
   }catch{if(active)setStatus('error');}
   finally{pending=false;}
  }
  void load();
  const interval=setInterval(load,15000);
  const restore=(event:PageTransitionEvent)=>{if(event.persisted)location.reload();};
  window.addEventListener('pageshow',restore);
  return ()=>{active=false;controller.abort();clearInterval(interval);window.removeEventListener('pageshow',restore);};
 },[period,action]);
 const query=typeof window==='undefined'?null:new URLSearchParams(location.search);
 return <main className="dev-page">
  <header><strong>Take Roll · Developer</strong><ThemeToggle/></header>
  {status==='loading'&&<p role="status">Checking access…</p>}
  {status==='login'&&<Login error={query?.has('denied')?'This account does not have developer access.':query?.has('unavailable')?'Developer access is unavailable. Try again later.':''}/>}
  {status==='error'&&<p role="alert">Dashboard unavailable. <a href="/dev">Retry</a> · <a href="/auth/sign-out">Log Out</a></p>}
  {data&&<>
   <header><h1>Usage overview</h1><a href="/auth/sign-out">Log Out</a></header>
   <div className="dev-filters">
    <label>Time frame<select value={period} onChange={e=>setPeriod(e.target.value)}>
     <option value="1">Today</option>
     {[7,14,28,90].map(days=><option key={days} value={days}>Last {days} days</option>)}
    </select></label>
    <label>Action type<select value={action} onChange={e=>setAction(e.target.value)}>
     <option value="">All actions</option>
     {actions.map(name=><option key={name}>{name}</option>)}
    </select></label>
    <button onClick={()=>{setPeriod('28');setAction('');}}>Reset filters</button>
   </div>
   <Overview data={data}/>
  </>}
 </main>;
}
