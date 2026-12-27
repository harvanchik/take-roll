import {attendanceAccount} from '../../../lib/owner-access';
import {nativeDestination,finishNativeReturn,waitForIdentity} from '../../../lib/native-return';
import {GET as finishDeveloper} from '../dev-finish/route';

export const dynamic='force-dynamic';
export async function GET(request:Request){
 const next=nativeDestination(request);
 if(!next)return new Response(null,{status:303,headers:{Location:'/?auth_error=expired','Cache-Control':'no-store'}});
 if(!attendanceAccount(request)){
  const retry=waitForIdentity(request);
  if(retry)return retry;
  return finishNativeReturn(new Response(null,{status:303,headers:{Location:next==='/dev'?'/dev?retry':'/?auth_error=callback'}}));
 }
 if(next==='/dev')return finishNativeReturn(await finishDeveloper(request));
 return finishNativeReturn(new Response(null,{status:303,headers:{Location:next}}));
}
