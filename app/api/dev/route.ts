import {env} from 'cloudflare:workers';
import {developerAllowed} from '../../../lib/developer';
import {developerStats} from '../../../lib/developer-stats';

export const dynamic='force-dynamic';
export async function GET(request:Request){
 const headers={'Cache-Control':'private, no-store','X-Robots-Tag':'noindex, nofollow'};
 try{
  if(!env.DB||!await developerAllowed(env.DB,request))return new Response(null,{status:401,headers});
  return Response.json(await developerStats(env.DB,new URL(request.url).searchParams),{headers});
 }catch{return new Response(null,{status:503,headers});}
}
