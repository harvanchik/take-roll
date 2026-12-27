'use client';
import {useId,useLayoutEffect,useRef,useState,type FormEvent,type ReactNode} from 'react';
import {CalendarDays,Repeat2,TriangleAlert} from 'lucide-react';
import {MAX_SUBEVENTS,weeklySubeventDates} from '../lib/weekly-subevents';
import {nextCalendarMonth} from '../lib/calendar-date';
import DatePicker from './date-picker';
import {useDisplayDates} from './personal-preferences';
import Select from './select';

const weekdays=['Sun','Mon','Tue','Wed','Thu','Fri','Sat'];
const frequencies={weekly:'Weekly',biweekly:'Every Other Week',monthly:'Monthly',quarterly:'Quarterly',yearly:'Yearly'} as const;
const positions=[{value:1,label:'1st'},{value:2,label:'2nd'},{value:3,label:'3rd'},{value:4,label:'4th'},{value:5,label:'5th'},{value:-1,label:'Last'}];
type Repeat={end:string;days:number[];frequency:keyof typeof frequencies;ordinals:number[]};

const copyOptions=['Attendance','Notes','History'] as const;
export type SubeventCopyOptions=Record<Lowercase<(typeof copyOptions)[number]>,boolean>;

function toggleValue(values:number[],value:number){
 return values.includes(value)?values.filter(item=>item!==value):[...values,value];
}

export default function SubeventForm({initialName,initialDate,editing,copying=false,count,busy,error,cancel,onSave}:{
 initialName:string;initialDate:string;editing:boolean;copying?:boolean;count:number;busy:boolean;error:string;
 cancel:ReactNode;onSave:(name:string,date:string,repeat?:Repeat,count?:number,copy?:SubeventCopyOptions)=>Promise<void>;
}){
 const [name,setName]=useState(initialName),[date,setDate]=useState(initialDate);
 const [repeat,setRepeat]=useState<Repeat|null>(null),[showRepeat,setShowRepeat]=useState(false);
 const [copy,setCopy]=useState<SubeventCopyOptions>({attendance:false,notes:false,history:false});
 const {formatDay}=useDisplayDates();
 const frequencyId=useId(),repeatButton=useRef<HTMLButtonElement>(null),restoreFocus=useRef(false);

 useLayoutEffect(()=>{
  if(showRepeat)document.getElementById(frequencyId)?.focus({preventScroll:true});
  else if(restoreFocus.current)repeatButton.current?.focus({preventScroll:true});
 },[frequencyId,showRepeat]);

 let dates:string[]=[];
 let scheduleError='';
 if(repeat){
  try{dates=weeklySubeventDates(date,repeat.end,repeat.days,MAX_SUBEVENTS-count,repeat.frequency,repeat.ordinals);}
  catch(error){scheduleError=(error as Error).message;}
 }
 const openRepeat=()=>{
  restoreFocus.current=true;
  setRepeat(current=>current??{
   end:nextCalendarMonth(date),frequency:'weekly',ordinals:[Math.ceil(Number(date.slice(-2))/7)],
   days:[new Date(date+'T12:00:00Z').getUTCDay()],
  });
  setShowRepeat(true);
 };
 const submit=async(event:FormEvent<HTMLFormElement>)=>{
  event.preventDefault();
  if(busy||!name.trim()||!date||scheduleError)return;
  await onSave(name,date,repeat??undefined,dates.length||1,copying?copy:undefined);
 };

 return <form className="subevent-form" onSubmit={submit}>
  {/* Keep the modal's unsaved-changes baseline mounted across both views. */}
  <input type="hidden" name="subeventName" value={name}/>
  <input type="hidden" name="subeventDate" value={date}/>
  <input type="hidden" name="subeventRepeat" value={JSON.stringify(repeat)}/>
  <div className="subevent-form-fields">
   {showRepeat&&repeat?<div className="subevent-repeat-fields">
    <div className="subevent-repeat-top">
     <div className="subevent-frequency-field">
      <label htmlFor={frequencyId}>Repeat</label>
      <Select id={frequencyId} value={repeat.frequency} onValueChange={value=>{
       if(value==='none'){setRepeat(null);setShowRepeat(false);}
       else setRepeat({...repeat,frequency:value as Repeat['frequency']});
      }}>
       <option value="none">Does Not Repeat</option>
       {Object.entries(frequencies).map(([value,label])=><option key={value} value={value}>{label}</option>)}
      </Select>
     </div>
     <DatePicker label="Ends On" min={date} value={repeat.end} onChange={end=>setRepeat({...repeat,end})}/>
    </div>
    {['monthly','quarterly','yearly'].includes(repeat.frequency)&&<div className="subevent-choice-row subevent-weeks-row" role="group" aria-label="Weeks of the month">
     <div className="subevent-ordinals">
      {positions.map(({value,label})=><button key={value} type="button" aria-label={label+' occurrence in the month'} aria-pressed={repeat.ordinals.includes(value)} onClick={()=>setRepeat({...repeat,ordinals:toggleValue(repeat.ordinals,value)})}>{label}</button>)}
     </div>
    </div>}
<div className="subevent-choice-row subevent-days-row" role="group" aria-label="Weekdays">
     <div className="subevent-weekdays">
      {weekdays.map((day,index)=><button key={day} type="button" aria-pressed={repeat.days.includes(index)} onClick={()=>setRepeat({...repeat,days:toggleValue(repeat.days,index)})}>{day}</button>)}
     </div>
    </div>
    <div className={scheduleError?"subevent-repeat-preview subevent-preview-error":"subevent-repeat-preview"}>
     
     {scheduleError?<div role="status"><TriangleAlert size={15} aria-hidden="true"/><span>{scheduleError}</span></div>:<>
      <span className="subevent-preview-count" role="status"><CalendarDays size={14} aria-hidden="true"/>{dates.length} {dates.length===1?'date':'dates'}</span>
      <div className="subevent-preview-dates" tabIndex={0} role="region" aria-label="Scheduled dates">{dates.map(day=><time key={day} dateTime={day}>{formatDay(day)}</time>)}</div>
        </>}
    </div>
   </div>:<>
    <label>Subevent Name<input name="name" autoFocus required maxLength={200} value={name} onChange={event=>setName(event.target.value)}/></label>
    <div className="subevent-date-row">
     <DatePicker label={repeat?'Starts On':'Date'} value={date} onChange={setDate}/>
     {!editing&&!copying&&<button ref={repeatButton} className="subevent-repeat-toggle" type="button" aria-pressed={!!repeat} disabled={!/^\d{4}-\d{2}-\d{2}$/.test(date)||!name.trim()} onClick={openRepeat}><Repeat2 size={16} aria-hidden="true"/>{repeat?'Repeat On':'Repeat'}</button>}
    </div>
    {copying&&<div className="subevent-copy-options" role="group" aria-label="Include in Copy">
     {copyOptions.map(label=>{
      const key=label.toLowerCase() as keyof SubeventCopyOptions;
      return <label key={key} className="settings-check"><input type="checkbox" checked={copy[key]} onChange={event=>setCopy({...copy,[key]:event.target.checked})}/>{label}</label>;
     })}
    </div>}
   </>}
  </div>
  {error&&<p className="form-error" role="alert">{error}</p>}
  <div className="modal-footer">{showRepeat?<button type="button" onClick={()=>setShowRepeat(false)}>Back</button>:cancel}<button className="primary" disabled={busy||!name.trim()||!date||!!scheduleError}>{copying?'Make Copy':editing?'Save':repeat&&dates.length>1?'Add '+dates.length+' Subevents':'Add Subevent'}</button></div>
 </form>;
}
