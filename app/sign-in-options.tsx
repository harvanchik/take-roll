'use client';
import {ArrowUpRight} from 'lucide-react';
import {safeSignInReturn} from '../lib/sign-in.ts';
import {useSignIn} from './use-sign-in';

export default function SignInOptions({returnTo}:{returnTo:string}){
 const {href:signIn}=useSignIn(returnTo);
 const providerPath=(provider:string)=>'/auth/sign-in/'+provider+'?return_to='+encodeURIComponent(safeSignInReturn(returnTo));
 return <div className="auth-providers">
    <a href={providerPath('google')}><img className="provider-logo google-logo" src="/brands/google.svg" alt="" width="22" height="22"/><span>Continue with Google</span><ArrowUpRight size={16}/></a>
    <a href={providerPath('microsoft')}><img className="provider-logo" src="/brands/microsoft.svg" alt="" width="22" height="22"/><span>Continue with Microsoft</span><ArrowUpRight size={16}/></a>
    <a className="auth-chatgpt" href={signIn}><img className="provider-logo chatgpt-logo" src="/brands/chatgpt.svg" alt="" width="22" height="22"/><span>Continue with ChatGPT</span><ArrowUpRight size={16}/></a>
   </div>;
}
