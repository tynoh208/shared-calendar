import { isLocalhost } from '../client-ip.mjs';
import { readJson, sendJson } from '../http.mjs';

export function createAccountRoutes({access,realtime,requirePermission}) {
  return async function route(req,res,url,context) {
    if(req.method==='GET'&&url.pathname==='/api/me'){sendJson(res,200,context.account);return true;}
    if(req.method==='GET'&&url.pathname==='/api/admin/accounts'){
      if(!requirePermission(res,context.account,'isAdmin','관리자만 IP 관리 화면을 사용할 수 있습니다.'))return true;
      sendJson(res,200,access.listAccounts());return true;
    }
    if(req.method==='PUT'&&url.pathname==='/api/admin/accounts'){
      if(!requirePermission(res,context.account,'isAdmin','관리자만 권한을 변경할 수 있습니다.'))return true;
      const input=await readJson(req),ip=String(input.ip||'').trim();
      if(!ip||isLocalhost(ip)){sendJson(res,400,{message:'변경할 원격 IP가 올바르지 않습니다.'});return true;}
      if(!access.exists(ip)){sendJson(res,404,{message:'해당 IP 계정을 찾을 수 없습니다.'});return true;}
      const updated=access.updateAccount({ip,displayName:String(input.displayName||ip).trim().slice(0,50)||ip,
        canView:false,canCreate:false,canEdit:false,isAdmin:Boolean(input.isAdmin)});
      realtime.sendToIp(ip,'permissions-updated',updated);sendJson(res,200,updated);return true;
    }
    return false;
  };
}
