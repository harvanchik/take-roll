'use client';
import {useState} from 'react';
import MultiSelect from './multi-select';
import type {Roster} from '../lib/model';

export default function EventRosterSelect({rosters,initialRosterId}:{rosters:Roster[];initialRosterId?:string}){
 const [selected,setSelected]=useState(initialRosterId?[initialRosterId]:[]);
 return <MultiSelect name="roster" label="Roster(s)" placeholder="Select Rosters" includeAllOption={false}
  value={selected} onValueChange={setSelected}
  options={rosters.map(roster=>({value:roster.id,label:roster.name+' ('+roster.people.length+')'}))}/>;
}
