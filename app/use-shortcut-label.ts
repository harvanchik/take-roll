'use client';

import {useEffect,useState} from 'react';
import {displaySearchShortcut} from '../lib/search-shortcut';

export default function useShortcutLabel(){
 const [mac,setMac]=useState(false);
 useEffect(()=>setMac(/Mac|iPhone|iPad|iPod/i.test(navigator.platform)),[]);
 return (shortcut:string)=>displaySearchShortcut(shortcut,mac);
}
