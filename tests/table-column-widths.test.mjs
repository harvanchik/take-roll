import {test} from 'node:test';import assert from 'node:assert/strict';import {moveColumnStart} from '../lib/table-column-widths.ts';
test('moving a column start preserves its end and all later boundaries',()=>{const before=[28,180,200,350,52],after=moveColumnStart(before,2,40);assert.deepEqual(after,[28,220,160,350,52]);assert.equal(after.reduce((a,b)=>a+b),before.reduce((a,b)=>a+b));assert.equal(after.slice(0,3).reduce((a,b)=>a+b),before.slice(0,3).reduce((a,b)=>a+b));assert.deepEqual(before,[28,180,200,350,52]);});
test('boundary moves stop at each neighboring column minimum',()=>{assert.deepEqual(moveColumnStart([100,100],1,90),[140,60]);assert.deepEqual(moveColumnStart([100,100],1,-90),[60,140]);assert.deepEqual(moveColumnStart([24,180],1,-20,24),[24,180]);assert.deepEqual(moveColumnStart([100,100],0,20),[100,100]);});

import {columnResizePair,removedTableWidths,resizeColumnTitle,tableColumnRule} from '../lib/table-column-widths.ts';

test('compact headings move as a group without changing their widths',()=>{
 const columns=['#','Full Name','Sessions','Attended','Notes',''].map(label=>tableColumnRule(label));
 const widths=[24,160,70,70,160,60];
 const pair=columnResizePair(columns,2);
 assert.deepEqual(pair,[1,4]);
 assert.deepEqual(resizeColumnTitle(widths,columns,pair,500),[24,220,70,70,100,60]);
 assert.deepEqual(resizeColumnTitle(widths,columns,pair,-500),[24,100,70,70,220,60]);
 assert.equal(columnResizePair(columns,0),undefined);
 assert.equal(columnResizePair(columns,5),undefined);
});

test('dragging right moves the final flexible column start right',()=>{
 const columns=['Name','Date','Note','Flag','Other'].map(label=>tableColumnRule(label));
 const widths=[140,80,140,24,100];
 assert.deepEqual(resizeColumnTitle(widths,columns,columnResizePair(columns,2),25),[165,80,115,24,100]);
 assert.deepEqual(resizeColumnTitle(widths,columns,columnResizePair(columns,2),-25),[115,80,165,24,100]);
 assert.deepEqual(resizeColumnTitle(widths,columns,columnResizePair(columns,0),25),[165,80,115,24,100]);
 assert.equal(columnResizePair(columns,4),undefined);
 assert.equal(columnResizePair(columns.slice(1),0),undefined);
});

test('removed rows use live shared tracks and reserve room for their own tail columns',()=>{
 const main=[24,180,130,200,120];
 const removedRoster=removedTableWidths(main,3,95,6,120);
 assert.deepEqual(removedRoster,[24,180,130,99,95,120]);
 assert.deepEqual(removedTableWidths([24,190,120,200,120],3,95,6,120),[24,190,120,99,95,120]);
 assert.deepEqual(removedTableWidths(main,-1,0,6,88),[24,180,130,200,88]);
 assert.deepEqual(main,[24,180,130,200,120]);
});
