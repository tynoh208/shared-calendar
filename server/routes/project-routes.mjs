import { readJson, sendJson } from '../http.mjs';

export function createProjectRoutes({projects,access,realtime}) {
  const admin=account=>account.isLocal||account.isAdmin;
  return async function route(req,res,url,context) {
    if(req.method==='GET'&&url.pathname==='/api/projects'){sendJson(res,200,projects.list(context.ip,admin(context.account)));return true;}
    if(req.method==='POST'&&url.pathname==='/api/projects'){
      if(!admin(context.account)){sendJson(res,403,{message:'시스템 관리자만 프로젝트를 만들 수 있습니다.'});return true;}
      sendJson(res,201,projects.create(await readJson(req),context.ip));return true;
    }
    const match=url.pathname.match(/^\/api\/projects\/(\d+)(?:\/(members|activity|directory|phases))?$/);if(!match)return false;
    const id=Number(match[1]),section=match[2];
    if(!projects.canView(id,context.ip,admin(context.account))){sendJson(res,403,{message:'이 프로젝트에 접근할 권한이 없습니다.'});return true;}
    if(!section&&req.method==='GET'){const project=projects.find(id,context.ip);project.role=projects.role(id,context.ip,admin(context.account));sendJson(res,200,project);return true;}
    if(!section&&req.method==='PUT'){
      if(!projects.canManage(id,context.ip,admin(context.account))){sendJson(res,403,{message:'프로젝트 관리자만 설정을 변경할 수 있습니다.'});return true;}
      sendJson(res,200,projects.update(id,await readJson(req),context.ip));return true;
    }
    if(!section&&req.method==='DELETE'){
      if(!admin(context.account)){sendJson(res,403,{message:'시스템 관리자만 프로젝트를 삭제할 수 있습니다.'});return true;}
      projects.delete(id);res.writeHead(204);res.end();return true;
    }
    if(section==='members'&&req.method==='GET'){sendJson(res,200,projects.members(id));return true;}
    if(section==='directory'&&req.method==='GET'){
      if(!projects.canManage(id,context.ip,admin(context.account))){sendJson(res,403,{message:'프로젝트 관리자만 구성원을 관리할 수 있습니다.'});return true;}
      sendJson(res,200,access.listAccounts());return true;
    }
    if(section==='members'&&(req.method==='PUT'||req.method==='DELETE')){
      if(!projects.canManage(id,context.ip,admin(context.account))){sendJson(res,403,{message:'프로젝트 관리자만 구성원을 관리할 수 있습니다.'});return true;}
      const input=await readJson(req),target=String(input.ip||'').trim();
      if(!access.exists(target)){sendJson(res,404,{message:'먼저 해당 IP가 시스템에 한 번 접속해야 합니다.'});return true;}
      if(req.method==='PUT')projects.setMember(id,target,input.role,context.ip);else projects.removeMember(id,target,context.ip);
      realtime.sendToIp(target,'projects-updated',{projectId:id});
      sendJson(res,200,{ok:true});return true;
    }
    if(section==='activity'&&req.method==='GET'){
      if(!projects.canManage(id,context.ip,admin(context.account))){sendJson(res,403,{message:'프로젝트 관리자만 변경 이력을 볼 수 있습니다.'});return true;}
      sendJson(res,200,projects.activity(id));return true;
    }
    if(section==='phases'&&req.method==='GET'){sendJson(res,200,projects.phases(id));return true;}
    if(section==='phases'&&req.method==='PUT'){
      if(!projects.canManage(id,context.ip,admin(context.account))){sendJson(res,403,{message:'프로젝트 관리자만 세부 단계를 설정할 수 있습니다.'});return true;}
      sendJson(res,200,projects.updatePhases(id,await readJson(req),context.ip));return true;
    }
    return false;
  };
}
