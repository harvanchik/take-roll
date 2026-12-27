// Only return anonymous ranks, allowlisted categories and counts from retained history.
export const activitySQL=`WITH events AS (
 SELECT e.value AS event FROM attendance_stores s JOIN organizations o ON o.id=s.user_id,
 json_each(s.data,'$.events') e WHERE json_valid(s.data)
), entries AS (
 SELECT h.value AS entry FROM events,json_each(event,'$.history') h
 UNION ALL
 SELECT h.value FROM events,json_each(event,'$.participants') p,json_each(p.value,'$.history') h
), activity AS (
 SELECT strftime('%Y-%m-%dT%H:%M',entry->>'at') AS minute,
 json_extract(entry,'$.actor.id') AS actor,
 CASE WHEN entry->>'kind' IN ('Status','Flag','Note','Event note','Event','Subevent','Membership','Archive','Event Settings','Event Lock','Subevent Lock','Order')
 THEN entry->>'kind' ELSE 'Other edit' END AS action
 FROM entries WHERE date(entry->>'at') BETWEEN date('now',?) AND date('now')
), ranked AS (
 SELECT minute, CASE WHEN actor IS NULL THEN 0 ELSE dense_rank() OVER (ORDER BY actor NULLS LAST) END AS organizer, action FROM activity
)
SELECT minute,organizer,action,count(*) AS total FROM ranked
WHERE (?='' OR action=?) GROUP BY minute,organizer,action ORDER BY minute DESC,organizer,action`;

export type Activity={minute:string;organizer:number;action:string;total:number};
export async function developerStats(db:D1Database,query=new URLSearchParams()){
 const requested=Number(query.get('days'));
 const period=[1,7,14,28,90].includes(requested)?requested:28;
 const action=query.get('action')||'';
 const totals=await db.prepare(`SELECT (SELECT count(*) FROM workspace_accounts) AS accounts,
 (SELECT count(*) FROM organizations) AS organizations,
 (SELECT count(*) FROM workspace_accounts WHERE date(created_at)>=date('now',?)) AS joined`).bind('-'+(period-1)+' days').first<{accounts:number;organizations:number;joined:number}>();
 const {results}=await db.prepare(activitySQL).bind('-'+(period*2-1)+' days',action,action).all<Activity>();
 const days=Array.from({length:period},(_,i)=>({
  date:new Date(Date.now()-(period-1-i)*86400000).toISOString().slice(0,10),changes:0,editors:new Set<number>()
 }));
 const byDate=new Map(days.map(day=>[day.date,day]));
 const log:Activity[]=[];
 const editors=[new Set<number>(),new Set<number>()];
 const byUser=new Map<number,number>();
 for(const row of results){
  const day=byDate.get(row.minute.slice(0,10));
  if(row.organizer)editors[day?1:0].add(row.organizer);
  if(!day)continue;
  if(log.length<50)log.push(row);
  day.changes+=row.total;
  if(!row.organizer)continue;
  day.editors.add(row.organizer);
  byUser.set(row.organizer,(byUser.get(row.organizer)||0)+row.total);
 }
 return {...totals,period,action,days:days.map(day=>({...day,editors:day.editors.size})),active:editors[1].size,previous:editors[0].size,
  leaders:Array.from(byUser).sort((a,b)=>b[1]-a[1]).slice(0,6),log};
}
export type Dashboard=Awaited<ReturnType<typeof developerStats>>;
