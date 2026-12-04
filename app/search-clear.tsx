'use client';
import {X} from 'lucide-react';

export default function SearchClear({value,onClear}:{value:string;onClear:()=>void}){
 if(!value)return null;
 return <button type="button" className="icon search-clear" aria-label="Clear Search" data-tooltip="Clear Search" onClick={event=>{
  onClear();
  event.currentTarget.parentElement?.querySelector('input')?.focus();
 }}><X size={14} aria-hidden="true"/></button>;
}
