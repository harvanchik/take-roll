'use client';
import {ContextMenu} from '@base-ui/react/context-menu';
import {Pencil,Trash2,Lock,Unlock} from 'lucide-react';
import type {ReactElement} from 'react';
export default function SubeventOptions({children,rename,remove,canDelete,busy,editLabel='Rename',locked=false,readOnly=false,onLock}:{editLabel?:string;locked?:boolean;readOnly?:boolean;onLock?:()=>void;children:ReactElement;rename:()=>void;remove:()=>void;canDelete:boolean;busy:boolean}){
 if(busy)return children;
 return <ContextMenu.Root><ContextMenu.Trigger render={children}/><ContextMenu.Portal><ContextMenu.Positioner className="event-options-positioner" sideOffset={4} collisionPadding={8}><ContextMenu.Popup className="subevent-options-popup">{!readOnly&&<ContextMenu.Item className="subevent-option" onClick={()=>requestAnimationFrame(rename)}><Pencil size={14}/>{editLabel}</ContextMenu.Item>}{onLock&&<ContextMenu.Item className="subevent-option" onClick={onLock}>{locked?<Unlock size={14}/>:<Lock size={14}/>} {locked?"Unlock Subevent":"Lock Subevent"}</ContextMenu.Item>}{!readOnly&&<ContextMenu.Item className="subevent-option danger" disabled={!canDelete} onClick={remove}><Trash2 size={14}/>Delete</ContextMenu.Item>}</ContextMenu.Popup></ContextMenu.Positioner></ContextMenu.Portal></ContextMenu.Root>;
}
