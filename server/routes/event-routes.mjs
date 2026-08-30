import { readJson, sendJson } from '../http.mjs';

export function createEventRoutes({events,projects,realtime}) {
  return async function route(req,res,url,context) {
    const isAdmin=context.account.isLocal||context.account.isAdmin;
    const canEdit=event=>event.scope==='PRIVATE'?event.createdByIp===context.ip:event.scope==='PUBLIC'?isAdmin:projects.canEdit(event.projectId,context.ip,isAdmin);
    const broadcast=(type,event)=>{if(event.scope==='PRIVATE')realtime.sendToIp(event.createdByIp,type,event);else if(event.scope==='PUBLIC')realtime.broadcastAll(type,event);else realtime.broadcastProject(type,event,event.projectId,projects);};

    if(req.method==='GET'&&url.pathname==='/api/events'){
      const projectId=url.searchParams.get('projectId')?Number(url.searchParams.get('projectId')):null;
      if(projectId&&!projects.canView(projectId,context.ip,isAdmin)){sendJson(res,403,{message:'프로젝트 일정 조회 권한이 없습니다.'});return true;}
      sendJson(res,200,events.list(context.ip,isAdmin,projectId));return true;
    }
    if(req.method==='POST'&&url.pathname==='/api/events'){
      const input=await readJson(req),scope=['PROJECT','PUBLIC','PRIVATE'].includes(input.scope)?input.scope:(input.projectId===null?'PUBLIC':'PROJECT'),projectId=scope==='PROJECT'?Number(input.projectId):null;
      if(scope==='PUBLIC'&&!isAdmin){sendJson(res,403,{message:'시스템 관리자만 공용 일정을 등록할 수 있습니다.'});return true;}
      if(scope==='PROJECT'&&!projects.canEdit(projectId,context.ip,isAdmin)){sendJson(res,403,{message:'이 프로젝트에 일정을 등록할 권한이 없습니다.'});return true;}
      if(scope==='PROJECT'&&input.phaseId&&!projects.phaseBelongs(Number(input.phaseId),projectId)){sendJson(res,400,{message:'선택한 세부 단계가 이 프로젝트에 없습니다.'});return true;}
      const created=events.create({...input,scope,projectId},context.ip);if(scope==='PROJECT')projects.log(projectId,context.ip,'EVENT_CREATED',created.title);
      broadcast('event-created',created);sendJson(res,201,created);return true;
    }
    const match=url.pathname.match(/^\/api\/events\/(\d+)$/);if(!match)return false;const id=Number(match[1]);
    if(req.method==='PUT'){
      const existing=events.find(id);if(!existing){sendJson(res,404,{message:'일정을 찾을 수 없습니다.'});return true;}
      const input=await readJson(req),scope=['PROJECT','PUBLIC','PRIVATE'].includes(input.scope)?input.scope:(input.projectId===null?'PUBLIC':'PROJECT'),projectId=scope==='PROJECT'?Number(input.projectId):null;
      const target={...existing,scope,projectId};if(!canEdit(existing)||!canEdit(target)){sendJson(res,403,{message:'일정 수정 권한이 없습니다.'});return true;}
      if(scope==='PROJECT'&&input.phaseId&&!projects.phaseBelongs(Number(input.phaseId),projectId)){sendJson(res,400,{message:'선택한 세부 단계가 이 프로젝트에 없습니다.'});return true;}
      const updated=events.update(id,{...input,scope,projectId},context.ip);if(updated.scope==='PROJECT')projects.log(updated.projectId,context.ip,'EVENT_UPDATED',updated.title);
      if(existing.scope!==updated.scope||existing.projectId!==updated.projectId)broadcast('event-deleted',{...existing,id});
      broadcast('event-updated',updated);sendJson(res,200,updated);return true;
    }
    if(req.method==='DELETE'){
      const existing=events.find(id);if(!existing){sendJson(res,404,{message:'일정을 찾을 수 없습니다.'});return true;}
      if(!canEdit(existing)){sendJson(res,403,{message:'일정 삭제 권한이 없습니다.'});return true;}
      events.delete(id);if(existing.scope==='PROJECT')projects.log(existing.projectId,context.ip,'EVENT_DELETED',existing.title);
      broadcast('event-deleted',{...existing,id});res.writeHead(204);res.end();return true;
    }
    return false;
  };
}
