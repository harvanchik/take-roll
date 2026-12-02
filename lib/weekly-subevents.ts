export const MAX_SUBEVENTS=100;

/** Expand a recurrence rule using calendar dates independent of browser time zone and DST. */
export function weeklySubeventDates(start:string,end:unknown,days:unknown,limit:number,frequency:unknown="weekly",ordinals:unknown=[1]):string[]{
 const parse=(value:unknown)=>{
  if(typeof value!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(value))return NaN;
  const at=Date.parse(value+'T12:00:00Z');
  return Number.isFinite(at)&&new Date(at).toISOString().slice(0,10)===value?at:NaN;
 };
 const first=parse(start),last=parse(end);
 if(!Number.isFinite(first)||!Number.isFinite(last)||last<first)throw new Error('Choose an end date on or after the start date.');
 const alternating=frequency==='biweekly';
 const twiceMonthly=frequency==='semimonthly';
 const usesOrdinals=frequency==='monthly'||frequency==='quarterly'||frequency==='yearly';
 if(frequency!=='weekly'&&!alternating&&!twiceMonthly&&!usesOrdinals)throw new Error('Choose a valid repeat frequency.');
 if(!twiceMonthly&&(!Array.isArray(days)||!days.length||days.some(day=>!Number.isInteger(day)||day<0||day>6)))throw new Error('Choose at least one weekday.');
 if(usesOrdinals&&(!Array.isArray(ordinals)||!ordinals.length||ordinals.some(order=>!Number.isInteger(order)||(order!==-1&&(order<1||order>5)))))throw new Error('Choose at least one week of the month.');
 const selected=new Set(Array.isArray(days)?days:[]),orders=new Set(Array.isArray(ordinals)?ordinals:[]),dates:string[]=[];
 const startDate=new Date(first);
 const monthInterval=frequency==='monthly'?1:frequency==='quarterly'?3:12;
 for(let at=first;at<=last;at+=86400000){
  const date=new Date(at);
  if(twiceMonthly?date.getUTCDate()!==1&&date.getUTCDate()!==15:!selected.has(date.getUTCDay()))continue;
  if(alternating&&Math.floor(((at-first)/86400000+startDate.getUTCDay())/7)%2!==0)continue;
  if(usesOrdinals){
   const monthOffset=(date.getUTCFullYear()-startDate.getUTCFullYear())*12+date.getUTCMonth()-startDate.getUTCMonth();
   const ordinal=Math.ceil(date.getUTCDate()/7);
   const lastOfKind=new Date(at+7*86400000).getUTCMonth()!==date.getUTCMonth();
   if(monthOffset%monthInterval!==0||(!orders.has(ordinal)&&!(lastOfKind&&orders.has(-1))))continue;
  }
  if(dates.length>=limit)throw new Error('Use at most 100 subevents. Choose an earlier end date.');
  dates.push(date.toISOString().slice(0,10));
 }
 if(!dates.length)throw new Error('No selected weekdays fall in this date range.');
 return dates;
}
