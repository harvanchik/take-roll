'use client';
import {useEffect} from 'react';
/** Do not show textarea scrollbars for subpixel rounding or an empty focused field. */
export default function TextareaOverflow(){
 useEffect(()=>{const fields=new Set<HTMLTextAreaElement>();let frame=0;
 const measure=(field:HTMLTextAreaElement)=>{
  if(!field.isConnected||!field.getClientRects().length)return;
  const top=field.scrollTop;
  // Measure at the full text width so the scrollbar cannot create its own wrap.
  field.removeAttribute('data-text-overflow');
  if(!field.value)return;
  const style=getComputedStyle(field);
  const line=parseFloat(style.lineHeight)||parseFloat(style.fontSize)*1.5;
  const oneLine=line+(parseFloat(style.paddingTop)||0)+(parseFloat(style.paddingBottom)||0);
  if(field.scrollHeight>Math.max(field.clientHeight,Math.ceil(oneLine))+1){
   field.setAttribute('data-text-overflow','');
   field.scrollTop=top;
  }
 };
 // Changing overflow can resize the table. Defer those writes until the next frame.
 const resize=new ResizeObserver(()=>scan());
 const scan=()=>{cancelAnimationFrame(frame);frame=requestAnimationFrame(()=>{document.querySelectorAll('textarea').forEach(field=>{if(!fields.has(field)){fields.add(field);resize.observe(field);}measure(field);});for(const field of fields)if(!field.isConnected){resize.unobserve(field);fields.delete(field);}});};
 const edit=(event:Event)=>{if(event.target instanceof HTMLTextAreaElement)measure(event.target);};
 const observer=new MutationObserver(scan);observer.observe(document.body,{childList:true,subtree:true,characterData:true});document.addEventListener('input',edit);document.addEventListener('focusin',edit);document.fonts.ready.then(scan);scan();return()=>{observer.disconnect();resize.disconnect();cancelAnimationFrame(frame);for(const field of fields)field.removeAttribute("data-text-overflow");document.removeEventListener('input',edit);document.removeEventListener('focusin',edit);};
 },[]);return null;
}
