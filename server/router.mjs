import { getClientIp } from './client-ip.mjs';
import { sendJson } from './http.mjs';
import { createAccountRoutes } from './routes/account-routes.mjs';
import { createEventRoutes } from './routes/event-routes.mjs';
import { createProjectRoutes } from './routes/project-routes.mjs';
import { createTaskRoutes } from './routes/task-routes.mjs';

export function createRouter({access,events,projects,tasks,personalWork,realtime}) {
  const requirePermission=(res,account,permission,message)=>{
    if(access.allowed(account,permission))return true;sendJson(res,403,{message:message||'권한이 없습니다.',code:'FORBIDDEN'});return false;
  };
  const routes=[createAccountRoutes({access,realtime,requirePermission}),createProjectRoutes({projects,access,realtime}),createTaskRoutes({tasks,projects,realtime,personalWork}),createEventRoutes({events,projects,realtime})];
  return async function route(req,res,url) {
    const ip=getClientIp(req),account=access.getAccount(ip),context={ip,account};
    if(req.method==='GET'&&url.pathname==='/api/stream'){realtime.connect(req,res,ip);return;}
    for(const handler of routes)if(await handler(req,res,url,context))return;
    sendJson(res,404,{message:'API를 찾을 수 없습니다.'});
  };
}
