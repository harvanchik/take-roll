/** Move a shared boundary while preserving the two columns' total width. */
export function moveColumnStart(widths:number[],index:number,delta:number,previousMinimum=60,currentMinimum=60){
 const next=[...widths];if(index<1||index>=next.length||!Number.isFinite(delta))return next;
 const movement=Math.max(previousMinimum-next[index-1],Math.min(next[index]-currentMinimum,delta));
 next[index-1]+=movement;next[index]-=movement;return next;
}

export type ColumnRole='fixed'|'compact'|'flexible';
export type ColumnRule={id:string;role:ColumnRole;minimum:number};

export function columnResizePair(columns:ColumnRule[],selected:number):[number,number]|undefined{
 const role=columns[selected]?.role;
 if(!role||role==='fixed')return;
 const find=(step:number)=>{
  for(let i=selected+step;i>=0&&i<columns.length;i+=step){
   if(columns[i].role==='fixed')break;
   if(columns[i].role==='flexible')return i;
  }
 };
 const right=find(1),left=find(-1);
 if(role==='compact')return left!==undefined&&right!==undefined?[left,right]:undefined;
 const donor=left??right;
 return donor===undefined?undefined:donor<selected?[donor,selected]:[selected,donor];
}

/** Move the boundary between two flexible tracks in the pointer direction. */
export function resizeColumnTitle(widths:number[],columns:ColumnRule[],pair:[number,number],delta:number){
 const [grow,shrink]=pair;
 const next=[...widths];
 if(!Number.isFinite(delta))return next;
 const growth=Math.max(0,widths[shrink]-columns[shrink].minimum);
 const shrinkage=Math.max(0,widths[grow]-columns[grow].minimum);
 const amount=Math.max(-shrinkage,Math.min(growth,delta));
 next[grow]+=amount;
 next[shrink]-=amount;
 return next;
}

const fixedIds=new Set(['','row-number','no','rank','number','flag','action','actions']);
const compactIds=new Set(['last-changed','date','sessions','attended','unexcused-absences','excused','attendance-rate']);
export function tableColumnRule(heading:string,explicitId?:string,role?:ColumnRole):ColumnRule{
 const id=explicitId||(heading==='#'?'row-number':heading.toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,''));
 return {id,role:role??(fixedIds.has(id)?'fixed':compactIds.has(id)?'compact':'flexible'),minimum:/^(full-name|last-name|pronunciation|notes?|event)$/.test(id)?100:60};
}

/** Leave the shared column starts intact while fitting the removed-only timestamp beside Notes. */
export function removedTableWidths(widths:number[],notesIndex:number,timestampWidth:number,gap:number,toolsWidth:number){
 const next=[...widths];
 next[next.length-1]=toolsWidth;
 if(notesIndex>=0&&timestampWidth>0){
  next[notesIndex]=Math.max(60,next[notesIndex]-timestampWidth-gap);
  next.splice(notesIndex+1,0,timestampWidth);
 }
 return next;
}
