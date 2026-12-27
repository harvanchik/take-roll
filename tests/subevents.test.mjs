import assert from 'node:assert/strict';
import {test} from 'node:test';
import {applyAction,counts} from '../lib/model.ts';
import {seedData} from './fixtures.mjs';
import {eventFamily,familySummary,comparisonRows} from '../lib/subevents.ts';
import {withSlugs,resolvePage,eventPath} from '../lib/navigation.ts';
const at='2026-10-14T15:00:00Z';
function setup(){let d=seedData(at);d=applyAction(d,{type:'create-event',name:'Basketball Training',date:'2026-10-14',rosterId:d.rosters[0].id,note:'Court 2'},at);const e=d.events[0];d=applyAction(d,{type:'status',eventId:e.id,personId:e.participants[0].id,status:'Tardy'},at);d=applyAction(d,{type:'person-note',eventId:e.id,personId:e.participants[0].id,note:'Bus delay'},at);return d;}
test('subevents preserve existing attendance and stable people while starting unmarked',()=>{let d=setup(),root=structuredClone(d.events[0]);d=applyAction(d,{type:'create-subevent',eventId:root.id,name:'Day 2',date:'2026-10-15'},at);const sub=d.events[1];assert.equal(sub.parentEventId,root.id);assert.equal(d.events[0].subeventName,'Day 1');assert.deepEqual(d.events[0].participants,root.participants);assert.equal(sub.participants[0].id,root.participants[0].id);assert.ok(sub.participants.every(p=>!p.status&&!p.excuse&&!p.note&&!p.flag&&!p.updatedAt&&p.history.length===0));d=applyAction(d,{type:'status',eventId:sub.id,personId:sub.participants[0].id,status:'Present'},at);assert.equal(d.events[0].participants[0].status,'Tardy');assert.equal(d.events[1].participants[0].status,'Present');assert.equal(counts(familySummary(d,d.events[0])).total,root.participants.length*2);});
test('subevent comparison joins by identity, keeps duplicate names separate, and ignores removed entries',()=>{let d=setup();d=applyAction(d,{type:'create-subevent',eventId:d.events[0].id,name:'Day 2',date:'2026-10-15'},at);const id=d.events[0].participants[0].id;d=applyAction(d,{type:'status',eventId:d.events[1].id,personId:id,status:'Present'},at);let rows=comparisonRows(d.events);let r=rows.find(r=>r.person.id===id);assert.equal(r.total,2);assert.equal(r.present,2);assert.equal(r.marked,2);assert.equal(rows.filter(r=>r.person.name==='JExample27').length,2);d=applyAction(d,{type:'remove-event-person',eventId:d.events[1].id,personId:id},at);r=comparisonRows(d.events).find(r=>r.person.id===id);assert.equal(r.total,1);assert.equal(r.cells.has(d.events[1].id),false);assert.equal(comparisonRows([]).length,0);});
test('family archive, restore, duplicate, and permanent deletion cover every subevent',()=>{let d=setup();const rootId=d.events[0].id;d=applyAction(d,{type:'create-subevent',eventId:rootId,name:'Day 2',date:'2026-10-15'},at);d=applyAction(d,{type:'duplicate-event',eventId:rootId},at);const copy=d.events.at(-1);const copied=eventFamily(d,copy);assert.equal(copied.length,2);assert.notEqual(copy.id,rootId);assert.ok(copied.every(e=>e.participants.every(p=>p.status===null&&p.history.length===0)));d=applyAction(d,{type:'archive-event',eventId:rootId},at);assert.ok(eventFamily(d,d.events[0]).every(e=>e.archivedAt===at));assert.throws(()=>applyAction(d,{type:'create-subevent',eventId:rootId,name:'Day 3',date:'2026-10-16'}),/Restore/);d=applyAction(d,{type:'restore-event',eventId:rootId});assert.ok(eventFamily(d,d.events[0]).every(e=>!e.archivedAt));d=applyAction(d,{type:'archive-event',eventId:rootId},at);d=applyAction(d,{type:'delete-archived-event',eventId:rootId});assert.equal(d.events.length,2);assert.ok(d.events.every(e=>e.id!==rootId&&e.parentEventId!==rootId));});
test('subevent links survive title changes and invalid dates cannot create records',()=>{let d=setup();const rootId=d.events[0].id;assert.throws(()=>applyAction(d,{type:'create-subevent',eventId:rootId,name:'Bad',date:'2026-02-30'}),/valid date/);d=withSlugs(applyAction(d,{type:'create-subevent',eventId:rootId,name:'Day 2',date:'2026-10-15'},at));const sub=d.events[1],path=eventPath(sub);d=withSlugs(applyAction(d,{type:'rename-subevent',eventId:sub.id,name:'Scrimmages'}));assert.equal(resolvePage(d,path).eventId,sub.id);assert.equal(eventFamily(d,sub)[0].id,rootId);});

test('comparison stats combine only selected subevents and keep individual totals unchanged',async()=>{const {comparisonSummary,selectedComparisonEvents}=await import('../lib/subevents.ts');let d=setup();const parent=d.events[0],personId=parent.participants[0].id;d=applyAction(d,{type:'create-subevent',eventId:parent.id,name:'Day 2',date:'2026-10-15'});d=applyAction(d,{type:'status',eventId:d.events[1].id,personId,status:'Present'});let stats=counts(comparisonSummary(d,parent));assert.equal(stats.total,96);assert.equal(stats.values[0],1);assert.equal(stats.values[2],1);assert.equal(stats.unmarked,94);stats=counts(comparisonSummary(d,parent,{scope:'family',selected:[d.events[1].id]}));assert.equal(stats.total,48);assert.equal(stats.values[0],1);assert.equal(stats.values[2],0);assert.equal(counts(d.events[0]).values[2],1);assert.equal(counts(comparisonSummary(d,parent,{scope:'family',selected:[]})).total,0);assert.equal(selectedComparisonEvents(d,parent).length,2);});
test('new subevents use the current roster independently of earlier subevent removals',()=>{let d=setup();const root=d.events[0],person=root.participants[0];d=applyAction(d,{type:'remove-event-person',eventId:root.id,personId:person.id},at);const prior=structuredClone(d.events[0].participants);d=applyAction(d,{type:'create-subevent',eventId:root.id,name:'Fresh Day',date:'2026-10-16'},at);assert.deepEqual(d.events[1].participants.map(p=>p.id),d.rosters[0].people.map(p=>p.id));assert.ok(d.events[1].participants.some(p=>p.id===person.id&&!p.removed&&p.status===null));assert.deepEqual(d.events[0].participants,prior);});

test('editing a subevent updates name and date without changing attendance',()=>{let d=setup();const e=d.events[0],people=structuredClone(e.participants);d=applyAction(d,{type:'rename-subevent',eventId:e.id,name:'Updated Session',date:'2026-11-17'},at);assert.equal(d.events[0].subeventName,'Updated Session');assert.equal(d.events[0].date,'2026-11-17');assert.deepEqual(d.events[0].participants,people);assert.ok(d.events[0].history.some(h=>h.kind==='Subevent Date'));assert.throws(()=>applyAction(d,{type:'rename-subevent',eventId:e.id,name:'Invalid',date:'2026-02-30'},at),/valid date/);});

test('weekly series creates independent sessions in one action and enforces the family limit',()=>{
 const before=setup(),root=before.events[0];
 const action={type:'create-subevent',eventId:root.id,name:'Weekly Training',date:'2026-11-01',repeat:{days:[1,3],end:'2026-11-09'}};
 const after=applyAction(before,action);
 const sessions=after.events.slice(before.events.length);
 assert.deepEqual(sessions.map(event=>event.date),['2026-11-02','2026-11-04','2026-11-09']);
 assert.equal(new Set(sessions.map(event=>event.subeventName)).size,3);
 assert.ok(sessions.every(event=>event.parentEventId===root.id&&event.participants.every(person=>person.status===null)));
 assert.throws(()=>applyAction(before,{...action,repeat:{days:[1,3],end:'2030-01-01'}}),/100 subevents/);
 assert.throws(()=>applyAction(before,{...action,repeat:{days:[],end:'2026-11-09'}}),/weekday/);
});

test('ordinal weekday rules support multiple weeks and skip intervening quarter months',async()=>{
 const {weeklySubeventDates}=await import('../lib/weekly-subevents.ts');
 assert.deepEqual(weeklySubeventDates('2026-11-01','2026-12-31',[1],10,'monthly',[2,4]),['2026-11-09','2026-11-23','2026-12-14','2026-12-28']);
 assert.deepEqual(weeklySubeventDates('2026-11-01','2027-02-28',[5],10,'quarterly',[1]),['2026-11-06','2027-02-05']);
 assert.deepEqual(weeklySubeventDates('2026-11-01','2027-11-30',[5],10,'yearly',[-1]),['2026-11-27','2027-11-26']);
});

test('every other week and twice a month produce distinct schedules',async()=>{
 const {weeklySubeventDates}=await import('../lib/weekly-subevents.ts');
 assert.deepEqual(weeklySubeventDates('2026-11-04','2026-12-05',[1,3],10,'biweekly'),['2026-11-04','2026-11-16','2026-11-18','2026-11-30','2026-12-02']);
 assert.deepEqual(weeklySubeventDates('2026-11-04','2026-12-16',[],10,'semimonthly'),['2026-11-15','2026-12-01','2026-12-15']);
});

test('event and subevent locks are independent and preserve attendance and archive behavior',async()=>{
 const {eventIsLocked}=await import('../lib/model.ts');
 let data=setup();
 const root=data.events[0].id;
 data=applyAction(data,{type:'create-subevent',eventId:root,name:'Next',date:'2026-10-22'});
 const child=data.events.at(-1).id,personId=data.events[0].participants[0].id;
 const lock=(eventId,scope,locked)=>{data=applyAction(data,{type:'set-event-lock',eventId,scope,locked});};
 lock(root,'subevent',true);
 assert.equal(eventIsLocked(data.events[0],data.events),true);
 assert.equal(eventIsLocked(data.events.at(-1),data.events),false);
 data=applyAction(data,{type:'status',eventId:child,personId,status:'Present'});
 assert.throws(()=>applyAction(data,{type:'remove-family-person',eventId:child,personId}),/Unlock/);
 assert.throws(()=>applyAction(data,{type:'add-event-people',eventId:child,names:'Example Person',scope:'all'}),/Unlock/);
 lock(child,'event',true);
 for(const action of [
  {type:'status',status:'Absent'},{type:'person-note',note:'Changed'},
  {type:'person-flag',flag:'flagged'},{type:'event-note',note:'Changed'},
  {type:'delete-subevent',restoreId:'test'},{type:'create-subevent',name:'Extra',date:'2026-11-03'},
  {type:'attendance-state',status:'Absent',historyIntent:'undo'}
 ])assert.throws(()=>applyAction(data,{...action,eventId:child,personId}),/Locked/);
 data=applyAction(data,{type:'update-event-settings',eventId:root,settings:{testOnly:true}});
 assert.equal(data.events[0].settings.testOnly,true);
 assert.ok(data.events.every(event=>!event.archivedAt));
 data=applyAction(data,{type:'archive-event',eventId:root});
 data=applyAction(data,{type:'restore-event',eventId:root});
 lock(root,'event',false);
 assert.equal(eventIsLocked(data.events[0],data.events),true);
 assert.equal(eventIsLocked(data.events.at(-1),data.events),false);
 assert.equal(data.events.at(-1).participants[0].status,'Present');
 lock(root,'subevent',false);
 assert.equal(eventIsLocked(data.events[0],data.events),false);
});

test('events combine selected rosters and keep their source roster IDs for future sessions',()=>{
 let data=seedData(at);
 const first=data.rosters[0],shared=first.people[0],other={...shared,id:'second-roster-only',name:'Second Roster Person'};
 data.rosters.push({...first,id:'second-roster',name:'Second Roster',people:[shared,other]});
 data=applyAction(data,{type:'create-event',name:'Shared Event',date:'2026-10-14',rosterIds:[first.id,'second-roster']},at);
 const root=data.events[0];
 assert.deepEqual(root.rosterIds,[first.id,'second-roster']);
 assert.equal(root.participants.length,first.people.length+1);
 assert.equal(root.participants.find(person=>person.id===other.id).sourceRosterId,'second-roster');
 data=applyAction(data,{type:'create-subevent',eventId:root.id,name:'Next Session',date:'2026-10-15'},at);
 assert.deepEqual(data.events[1].participants.map(person=>person.id),root.participants.map(person=>person.id));
});

test('subevent copies default to clean attendance and each copy toggle is independent',()=>{
 const initial=setup(),source=initial.events[0],person=source.participants[0];
 const action={type:'copy-subevent',eventId:source.id,name:'Copied Session',date:'2026-10-20'};
 const blank=applyAction(initial,action,at).events.at(-1);
 assert.equal(blank.parentEventId,source.id);
 assert.equal(blank.date,'2026-10-20');
 assert.equal(blank.participants[0].status,null);
 assert.equal(blank.participants[0].note,'');
 assert.deepEqual(blank.participants[0].history,[]);
 for(const key of ['attendance','notes','history']){
  const copy=applyAction(initial,{...action,copy:{[key]:true}},at).events.at(-1).participants[0];
  assert.equal(copy.status,key==='attendance'?person.status:null);
  assert.equal(copy.note,key==='notes'?person.note:'');
  assert.equal(copy.history.length,key==='history'?person.history.length:0);
 }
});
