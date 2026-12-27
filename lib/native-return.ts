import {parseCookieHeader,serializeCookieHeader} from '@supabase/ssr';
import {safeSignInReturn} from './sign-in';

const name='__Host-takeroll-return';
export function nativeDestination(request:Request){
 const value=parseCookieHeader(request.headers.get('cookie')||'').find(c=>c.name===name)?.value;
 return value?safeSignInReturn(value):null;
}
export function finishNativeReturn(response:Response,destination=''){
 response.headers.set('Cache-Control','private, no-store');
 response.headers.append('Set-Cookie',serializeCookieHeader(name,destination,{
  path:'/',secure:true,httpOnly:true,sameSite:'lax',maxAge:destination?600:0
 }));
 return response;
}

// A fresh same-site navigation lets the browser attach newly established provider cookies.
export function waitForIdentity(request:Request){
 const attempt=Number(new URL(request.url).searchParams.get('attempt'));
 if(!Number.isInteger(attempt)||attempt<0||attempt>=4)return null;
 const url='/auth/native-finish?attempt='+(attempt+1);
 return new Response('<!doctype html><html lang="en"><meta name="viewport" content="width=device-width"><title>Signing in · Take Roll</title><body style="background:#101c2a;color:#f1eadd;text-align:center;padding:20vh 1rem;font:18px system-ui">Signing in to Take Roll…</body></html>',{
  headers:{'Content-Type':'text/html; charset=utf-8','Cache-Control':'private, no-store',Refresh:'1; url='+url}
 });
}
