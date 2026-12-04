'use client';
import {useEffect} from 'react';
import {columnResizePair,removedTableWidths,resizeColumnTitle,tableColumnRule,type ColumnRole} from '../lib/table-column-widths';
const storageKey='take-roll.table-widths.v2';
type Widths=Record<string,Record<string,number>>;
/** Shared browser-only sizing for both CSS-grid and semantic tables. */
export default function TableColumnResizing(){useEffect(()=>{
 let widths:Widths={};try{const saved=JSON.parse(localStorage.getItem(storageKey)||'{}');if(saved&&typeof saved==='object')widths=saved;}catch{}
 let frame=0;const known=new Map<Element,()=>void>(),signatures=new WeakMap<Element,string>();
 const previews=new Map<HTMLElement,number[]>();
 const activeLayouts=new WeakMap<HTMLElement,number[]>();
 const companions=new Map<HTMLElement,{source:HTMLElement;apply:(widths:number[])=>void}>();
 const resets=new Map<HTMLElement,{key:string;reset:()=>void}>();
 const scan=()=>{cancelAnimationFrame(frame);frame=requestAnimationFrame(()=>{
 for(const [cell,detach] of known)if(!cell.isConnected){detach();known.delete(cell);}
 for(const header of companions.keys())if(!header.isConnected)companions.delete(header);
 for(const header of resets.keys())if(!header.isConnected)resets.delete(header);
 document.querySelectorAll<HTMLElement>('.table-label,.roster-table-head,.csv-preview-head,table thead tr').forEach(header=>{
  if(header.closest('.settings-attendance-preview,.app-calendar,[role="grid"]'))return;
  const native=header.tagName==='TR',table= native?header.closest('table')!:header.parentElement!;
  const cells=[...header.children].filter((n):n is HTMLElement=>n instanceof HTMLElement&&getComputedStyle(n).display!=='none');
  const labels=cells.map(n=>(n.textContent||'').trim().replace(/\s+/g,' '));
  const columns=cells.map((cell,i)=>{
   const metadata=cell.querySelector<HTMLElement>('[data-resize-column]')??cell;
   const role=metadata.dataset.resizeRole;
   return tableColumnRule(labels[i],metadata.dataset.resizeColumn,role as ColumnRole|undefined);
  });
  const ids=columns.map((column,i)=>column.id||'fixed-'+i);
  const kind=native?(table.closest('.comparison-table-scroll')?'overview':table.closest('.compare-table-scroll')?'compare':table.closest('.person-attendance-table-scroll')?'record':'table'):header.matches('.roster-table-head')?'roster':'roll-call';
  const rollCall=header.matches('.table-label')&&table.matches('.attendance-table-scroll');
  const key=(rollCall?'roll-call-v2':header.matches('.csv-preview-head')?'csv':table.classList.contains('removed-roster-table')?'removed-roster':kind)+':'+ids.join('|');if(signatures.has(header)&&signatures.get(header)!==key){cells.forEach(cell=>{known.get(cell)?.();known.delete(cell);});if(!native)table.querySelectorAll<HTMLElement>('.table-label,.row-main,.roster-table-head,.roster-person-main,.csv-preview-row').forEach(row=>{row.style.removeProperty('grid-template-columns');row.style.removeProperty('min-width');});}signatures.set(header,key);const saved=widths[key];
  const removedRoster=table.classList.contains('removed-roster-table');
  const source=removedRoster
   ?table.closest('.roster-record-page')?.querySelector<HTMLElement>(':scope > .roster-rows-scroll > .roster-table-head')
   :rollCall&&table.classList.contains('removed-table')
    ?table.closest('.roll-call-panel')?.querySelector<HTMLElement>(':scope > .attendance-table-scroll:not(.removed-table) > .table-label')
    :null;
  resets.set(header,{key,reset:()=>{
   activeLayouts.delete(header);
   if(native){
    table.querySelector('colgroup[data-resize-columns]')?.remove();
    delete table.dataset.columnsResized;
    for(const property of ['table-layout','width','min-width'])table.style.removeProperty(property);
   }else{
    table.querySelectorAll<HTMLElement>('.table-label,.row-main,.roster-table-head,.roster-person-main,.csv-preview-row').forEach(row=>{
     row.style.removeProperty('grid-template-columns');
     row.style.removeProperty('min-width');
     if(table.classList.contains('removed-roster-table'))for(const child of row.children){
      if(!(child instanceof HTMLElement))continue;
      for(const property of ['grid-column','grid-row','margin-right','width'])child.style.removeProperty(property);
     }
    });
   }
   for(const [target,link] of companions)if(link.source===header)resets.get(target)?.reset();
  }});
  const apply=(values:number[])=>{

   if(native){table.dataset.columnsResized='true';table.style.tableLayout='fixed';table.style.width=values.reduce((a,b)=>a+b,0)+'px';table.style.minWidth='100%';let group=table.querySelector<HTMLTableColElement>('colgroup[data-resize-columns]');if(!group){group=document.createElement('colgroup');group.dataset.resizeColumns='true';table.insertBefore(group,table.firstChild);}while(group.children.length<values.length)group.appendChild(document.createElement('col'));[...group.children].forEach((col,i)=>(col as HTMLElement).style.width=values[i]+'px');}
   else{const tracks=values.map(v=>v+'px').join(' '),style=getComputedStyle(header),gap=parseFloat(style.columnGap)||0,padding=(parseFloat(style.paddingLeft)||0)+(parseFloat(style.paddingRight)||0);table.querySelectorAll<HTMLElement>(header.matches('.csv-preview-head')?'.csv-preview-row':header.matches('.roster-table-head')?'.roster-table-head,.roster-person-main':'.table-label,.row-main').forEach(row=>{row.style.setProperty('grid-template-columns',tracks,'important');if(table.classList.contains('removed-roster-table'))[...row.children].filter(child=>getComputedStyle(child).display!=='none').forEach((child,i)=>{const el=child as HTMLElement;el.style.setProperty('grid-column',String(i+1),'important');el.style.setProperty('grid-row','1','important');el.style.setProperty('margin-right','0','important');el.style.setProperty('width','auto','important');});row.style.setProperty('min-width',values.reduce((a,b)=>a+b,0)+gap*(values.length-1)+padding+'px','important');});}
  };
  if(source){
   for(const cell of cells){known.get(cell)?.();known.delete(cell);}
   const timestamp=removedRoster?95:0;
   const notes=removedRoster?ids.indexOf('notes'):-1;
   const gap=parseFloat(getComputedStyle(header).columnGap)||0;
   const sync=(values:number[])=>{
    const expected=cells.length-(timestamp?1:0);
    if(values.length!==expected){resets.get(header)?.reset();return;}
    const tools=removedRoster?values.at(-1)!:parseFloat(getComputedStyle(table).getPropertyValue('--row-tools-width'))||values.at(-1)!;
    apply(removedTableWidths(values,notes,timestamp,gap,tools));
   };
   companions.set(header,{source,apply:sync});
   const widths=activeLayouts.get(source);
   if(widths)sync(widths);
   else resets.get(header)?.reset();
   return;
  }
  if(companions.delete(header))resets.get(header)?.reset();
  const applyLayout=(values:number[])=>{
   apply(values);
   activeLayouts.set(header,values);
   for(const [target,link] of companions)if(target.isConnected&&link.source===header)link.apply(values);
  };
  const viewport= native?table.parentElement??table:table;
  const visibleWidth=viewport.clientWidth;
  const restored=saved&&saved.available===visibleWidth?ids.map(id=>saved[id]):null;
  const preview=previews.get(header);
  if(preview)applyLayout(preview);
  else if(restored&&restored.every(value=>Number.isFinite(value)&&value>=0))applyLayout(restored);
  else if(saved)resets.get(header)?.reset();
  cells.forEach((cell,column)=>{
   const pair=columnResizePair(columns,column);
   if(!pair||known.has(cell))return;
   const measureWidths=()=>{
    if(!native){
     const tracks=getComputedStyle(header).gridTemplateColumns.split(' ').map(track=>parseFloat(track));
     if(tracks.length===cells.length&&tracks.every(Number.isFinite))return tracks;
    }
    const measured=cells.map(cell=>cell.getBoundingClientRect().width);
    // Removed-roster notes and timestamp share a default track with one internal gap.
    const notes=ids.indexOf('notes');
    if(!native&&notes>=0&&table.classList.contains('removed-roster-table')){
     const occupied=measured.reduce((sum,width)=>sum+width,0);
     const style=getComputedStyle(header);
     const available=header.clientWidth-(parseFloat(style.paddingLeft)||0)-(parseFloat(style.paddingRight)||0)-(parseFloat(style.columnGap)||0)*(cells.length-1);
     measured[notes]=Math.max(0,measured[notes]+available-occupied);
    }
    return measured;
   };
   const title=cell.querySelector<HTMLElement>('.sort-heading-text')??cell;
   title.classList.add('column-resize-title');
   const commit=(values:number[],available:number)=>{
    widths[key]={...Object.fromEntries(values.map((value,i)=>[ids[i],value])),available};
    try{localStorage.setItem(storageKey,JSON.stringify(widths));}catch{}
   };
   const rulesForDrag=(initial:number[])=>columns.map((rule,i)=>{
    let minimum=rule.minimum;
    if(rollCall&&rule.id==='attendance'){
     for(const group of table.querySelectorAll<HTMLElement>('.row-main > .status-options')){
      const buttons=[...group.children];
      const gap=parseFloat(getComputedStyle(group).columnGap)||0;
      minimum=Math.max(minimum,Math.ceil(buttons.reduce((sum,button)=>sum+button.getBoundingClientRect().width,0)+gap*Math.max(0,buttons.length-1)));
     }
    }
    return {...rule,minimum:Math.min(minimum,initial[i])};
   });
   let suppressClick=false;
   let stopDrag:(()=>void)|undefined;
   const resize=(event:PointerEvent)=>{
    suppressClick=false;
    if(event.button!==0||event.pointerType==='touch')return;
    const start=event.clientX,available=viewport.clientWidth;
    let initial:number[]|undefined;
    let values:number[]|undefined;
    let rules:ReturnType<typeof rulesForDrag>;
    const move=(next:PointerEvent)=>{
     if(next.pointerId!==event.pointerId)return;
     const delta=next.clientX-start;
     if(!initial){
      if(Math.abs(delta)<5)return;
      initial=measureWidths();
      rules=rulesForDrag(initial);
      suppressClick=true;
      document.documentElement.classList.add('resizing-table-column');
     }
     next.preventDefault();
     values=resizeColumnTitle(initial,rules,pair,delta);
     previews.set(header,values);
     applyLayout(values);
    };
    const cleanup=()=>{
     window.removeEventListener('pointermove',move);
     window.removeEventListener('pointerup',end);
     window.removeEventListener('pointercancel',end);
     window.removeEventListener('blur',cancel);
     window.removeEventListener('keydown',escape,true);
     previews.delete(header);
     document.documentElement.classList.remove('resizing-table-column');
     stopDrag=undefined;
    };
    const cancel=()=>{
     if(initial){
      const prior=widths[key];
      if(prior?.available===available)applyLayout(initial);
      else resets.get(header)?.reset();
     }
     cleanup();
    };
    const escape=(next:KeyboardEvent)=>{
     if(next.key!=='Escape'||!initial)return;
     next.preventDefault();
     next.stopPropagation();
     cancel();
    };
    const end=(next:PointerEvent)=>{
     if(next.pointerId!==event.pointerId)return;
     if(next.type==='pointercancel'){cancel();return;}
     if(values&&initial&&values.some((value,i)=>value!==initial?.[i]))commit(values,available);
     else if(initial){cancel();return;}
     cleanup();
    };
    stopDrag?.();
    stopDrag=cancel;
    window.addEventListener('pointermove',move);
    window.addEventListener('pointerup',end);
    window.addEventListener('pointercancel',end);
    window.addEventListener('blur',cancel);
    window.addEventListener('keydown',escape,true);
   };
   const click=(event:MouseEvent)=>{
    if(!suppressClick||event.detail===0)return;
    suppressClick=false;
    event.preventDefault();
    event.stopImmediatePropagation();
   };
   title.addEventListener('pointerdown',resize);
   cell.addEventListener('click',click,true);
   const detach=()=>{
    stopDrag?.();
    title.removeEventListener('pointerdown',resize);
    cell.removeEventListener('click',click,true);
    title.classList.remove('column-resize-title');
   };
   known.set(cell,detach);
  });
 });
 });};
 const resetVisible=(event:KeyboardEvent)=>{
  if(!(event.ctrlKey||event.metaKey)||!event.shiftKey||event.altKey||event.code!=='KeyM')return;
  const visible=[...resets].filter(([header])=>{
   if(!header.isConnected)return false;
   const box=header.getBoundingClientRect();
   return box.width>0&&box.height>0&&box.bottom>0&&box.top<window.innerHeight;
  });
  if(!visible.length)return;
  event.preventDefault();
  for(const [header,entry] of visible){
   const source=companions.get(header)?.source;
   const owner=source?resets.get(source)??entry:entry;
   delete widths[owner.key];
   owner.reset();
  }
  try{localStorage.setItem(storageKey,JSON.stringify(widths));}catch{}
  scan();
 };
 window.addEventListener('keydown',resetVisible);
 const observer=new MutationObserver(scan);observer.observe(document.body,{childList:true,subtree:true});scan();window.addEventListener('resize',scan);
 return()=>{window.removeEventListener('keydown',resetVisible);observer.disconnect();cancelAnimationFrame(frame);window.removeEventListener('resize',scan);known.forEach(fn=>fn());document.documentElement.classList.remove('resizing-table-column');};
},[]);return null;}
