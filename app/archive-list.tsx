'use client';
import SearchClear from './search-clear';
import {useDisplayDates,usePageSearch} from './personal-preferences';
import {useNamePreferences} from './name-preferences';
import {useState} from 'react';
import {Undo2,Trash2,Search,CalendarDays,Users,CheckCheck} from 'lucide-react';
import {counts,type Event} from '../lib/model';
import {archiveDaysRemaining,archiveExpiresAt} from '../lib/workspace-settings';
import {mergeEventSettings} from '../lib/event-settings';
import {NamePreferences} from './name-preferences';
import EventCardContent from './event-card-content';
import EventOptions from './event-options';
export default function ArchiveList({events,busy,onAction,onView}:{events:Event[];busy:boolean;onAction:(action:{type:'restore-event'|'delete-archived-event';eventId:string})=>Promise<unknown>;onView:(event:Event)=>void}){
 const {formatDay}=useDisplayDates();
 const {settings}=useNamePreferences();
 const [confirm,setConfirm]=useState(''),[filters,setFilters]=usePageSearch('archive');const search=filters.search,setSearch=(search:string)=>setFilters({search});
 const visible=events.filter(e=>!e.parentEventId).filter(e=>`${e.name} ${e.rosterName}`.toLowerCase().includes(search.toLowerCase())).toSorted((a,b)=>(b.archivedAt||'').localeCompare(a.archivedAt||''));
 const roots=events.filter(e=>!e.parentEventId),summary=(e:Event)=>({...e,participants:events.filter(item=>!item.subeventDeleted&&(item.id===e.id||item.parentEventId===e.id)).flatMap(item=>item.participants)});
 return <><div className="page-heading"><div><div className="eyebrow">ATTENDANCE WORKSPACE</div><h1>Archive</h1></div></div><div className="overview"><div><CalendarDays size={20}/><span><strong>{roots.length}</strong> archived events</span></div><div><Users size={20}/><span><strong>{new Set(roots.map(e=>e.rosterId)).size}</strong> rosters</span></div><div><CheckCheck size={20}/><span><strong>{roots.filter(e=>!e.settings?.testOnly&&counts(summary(e)).unmarked===0).length}</strong> attendance records complete</span></div></div><div className="section-title"><h2>Archived Events</h2></div><div className="event-list-toolbar archive-list-toolbar"><div className="search-box" data-tooltip="Search Archived Events"><Search size={17}/><input data-page-search aria-label="Search Archived Events" placeholder="Search Archived Events…" value={search} onChange={e=>setSearch(e.target.value)}/><SearchClear value={search} onClear={()=>setSearch("")}/></div></div><div className="events-grid archive-events-grid">{visible.map(e=>{
  const family=events.filter(item=>item.id===e.id||item.parentEventId===e.id),expires=archiveExpiresAt(e.archivedAt!,settings.archiveRetention);
  
  const days=archiveDaysRemaining(expires),expiryDate=formatDay(expires.toISOString().slice(0,10));
  return <EventOptions key={e.id} archived busy={busy} onSettings={()=>{}} onDuplicate={()=>{}} onArchive={async()=>false} onRestore={()=>void onAction({type:'restore-event',eventId:e.id})} onDelete={()=>setConfirm(e.id)}><section className="event-card archive-card" role="link" tabIndex={0} aria-label={'View '+e.name} onClick={()=>onView(e)} onKeyDown={key=>{if(key.target===key.currentTarget&&(key.key==='Enter'||key.key===' ')){key.preventDefault();onView(e);}}}><NamePreferences settings={mergeEventSettings(settings,e.settings)}><EventCardContent event={e} summary={summary(e)} subevents={family.filter(item=>!item.subeventDeleted).length} badge="Archived"/></NamePreferences><div className="archive-card-footer" onClick={event=>event.stopPropagation()}><time dateTime={expires.toISOString()} data-tooltip={expiryDate} tabIndex={0}>{days===0?"Expires Today":`Expires in ${days} ${days===1?"Day":"Days"}`}</time><div className="archive-actions"><button type="button" className="icon" disabled={busy} data-tooltip="Restore Event" aria-label={`Restore ${e.name}`} onClick={()=>void onAction({type:'restore-event',eventId:e.id})}><Undo2 size={16}/></button><button type="button" className="icon danger" disabled={busy} data-tooltip="Delete Permanently" aria-label={`Permanently Delete ${e.name}`} aria-expanded={confirm===e.id} onClick={()=>setConfirm(confirm===e.id?'':e.id)}><Trash2 size={16}/></button></div></div>{confirm===e.id&&<div className="inline-confirm" onClick={event=>event.stopPropagation()}><span>Permanently delete {e.name}, including attendance, notes, and history? This cannot be undone.</span><button className="danger small" disabled={busy} onClick={async()=>{if(await onAction({type:'delete-archived-event',eventId:e.id}))setConfirm('');}}>Delete Permanently</button><button className="small" disabled={busy} onClick={()=>setConfirm('')}>Cancel</button></div>}</section></EventOptions>;
 })}</div>{!visible.length&&<div className="empty-state bordered"><div className="empty-icon"><CalendarDays size={28}/></div><h2>{events.length?'No Matching Events':'No Archived Events'}</h2><p>Right-click a recent event to archive it.</p></div>}</>;
}
