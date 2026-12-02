/** Calendar dates stay local; converting through UTC can move a selected day. */
export function calendarDate(value:string):Date|undefined{
 if(!/^\d{4}-\d{2}-\d{2}$/.test(value))return;
 const [year,month,day]=value.split('-').map(Number),date=new Date(2000,month-1,day,12);
 date.setFullYear(year);
 if(year<1||date.getFullYear()!==year||date.getMonth()!==month-1||date.getDate()!==day)return;
 return date;
}
export function calendarValue(date:Date):string{
 return `${String(date.getFullYear()).padStart(4,'0')}-${String(date.getMonth()+1).padStart(2,'0')}-${String(date.getDate()).padStart(2,'0')}`;
}
export function calendarMonth(year:number,month:number):Date{
 const date=new Date(2000,month,1,12);date.setFullYear(year+(date.getFullYear()-2000));return date;
}

/** Move one calendar month ahead, clamping to the destination month's last day. */
export function nextCalendarMonth(value:string):string {
 const date=calendarDate(value);
 if(!date)return value;
 const target=calendarMonth(date.getFullYear(),date.getMonth()+1);
 if(target.getFullYear()>9999)return '9999-12-31';
 const lastDay=calendarMonth(target.getFullYear(),target.getMonth()+1);
 lastDay.setDate(0);
 target.setDate(Math.min(date.getDate(),lastDay.getDate()));
 return calendarValue(target);
}
