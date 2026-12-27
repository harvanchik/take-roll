import {env} from 'cloudflare:workers';
import {parseCookieHeader,serializeCookieHeader} from '@supabase/ssr';
import {attendanceAccount} from '../../../lib/owner-access';
import {issueDeveloperSession} from '../../../lib/developer';

export const dynamic='force-dynamic';
export async function GET(request:Request){
 const pending=parseCookieHeader(request.headers.get('cookie')||'').some(c=>c.name==='__Host-dev-pending'&&c.value==='1');
 if(!pending)return new Response(null,{status:303,headers:{Location:'/dev?denied'}});
 const accountId=attendanceAccount(request)?.storeKey;
 const configured=(env as {DEVELOPER_CHATGPT_ACCOUNT?:string}).DEVELOPER_CHATGPT_ACCOUNT;
 if(env.DB&&accountId&&accountId===configured){
  await env.DB.prepare('INSERT INTO developer_accounts(account_id) VALUES (?) ON CONFLICT(account_id) DO NOTHING').bind(accountId).run();
 }
 const response=await issueDeveloperSession(env.DB,accountId)
  .catch(()=>new Response(null,{status:303,headers:{Location:'/dev?unavailable'}}));
 response.headers.append('Set-Cookie',serializeCookieHeader('__Host-dev-pending','',{path:'/',secure:true,httpOnly:true,maxAge:0}));
 return response;
}
