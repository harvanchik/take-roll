import {parseCookieHeader,serializeCookieHeader} from '@supabase/ssr';

const cookieName='__Host-takeroll-dev';
export function developerToken(request:Request){
 return parseCookieHeader(request.headers.get('cookie')||'').find(c=>c.name===cookieName)?.value;
}
async function digest(token:string){
 const bytes=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(token));
 return Array.from(new Uint8Array(bytes),b=>b.toString(16).padStart(2,'0')).join('');
}
function setToken(response:Response,value:string,maxAge:number){
 response.headers.append('Set-Cookie',serializeCookieHeader(cookieName,value,{path:'/',httpOnly:true,secure:true,sameSite:'lax',maxAge}));
}
export async function issueDeveloperSession(db:D1Database|undefined,id:string|undefined){
 const response=new Response(null,{status:303,headers:{Location:'/dev?denied','Cache-Control':'no-store'}});
 if(!db||!id)return response;
 const token=crypto.randomUUID()+crypto.randomUUID();
 const result=await db.prepare('UPDATE developer_accounts SET session_hash=?,expires_at=? WHERE account_id=?')
  .bind(await digest(token),Date.now()+3600000,id).run();
 if(result.meta.changes){
  setToken(response,token,3600);
  response.headers.set('Location','/dev');
 }
 return response;
}
export async function developerAllowed(db:D1Database,request:Request){
 const token=developerToken(request);
 return !!token&&!!await db.prepare('SELECT 1 FROM developer_accounts WHERE session_hash=? AND expires_at>?')
  .bind(await digest(token),Date.now()).first();
}
export async function endDeveloperSession(db:D1Database|undefined,request:Request,response:Response){
 const token=developerToken(request);
 if(!token)return;
 setToken(response,'',0);
 if(db)await db.prepare('UPDATE developer_accounts SET session_hash=NULL,expires_at=NULL WHERE session_hash=?').bind(await digest(token)).run();
}
