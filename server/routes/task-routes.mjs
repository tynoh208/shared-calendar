import { readJson,sendJson } from '../http.mjs';

export function createTaskRoutes({tasks,projects,realtime}){
  const admin=account=>account.isLocal||account.isAdmin;
  const validateLinks=(input,projectId)=>{if(!projects.memberExists(projectId,String(input.assigneeIp||'').trim()))throw new Error('담당자는 프로젝트 구성원 중에서 선택해 주세요.');if(input.phaseId&&!projects.phaseBelongs(Number(input.phaseId),projectId))throw new Error('선택한 세부 단계가 이 프로젝트에 없습니다.');};
  return async function route(req,res,url,context){
    if(req.method==='GET'&&url.pathname==='/api/tasks'&&url.searchParams.get('assignedToMe')==='1'){sendJson(res,200,tasks.listAssigned(context.ip,context.account.isLocal));return true;}
    const projectMatch=url.pathname.match(/^\/api\/projects\/(\d+)\/tasks$/);
    if(projectMatch){const projectId=Number(projectMatch[1]);if(!projects.canView(projectId,context.ip,admin(context.account))){sendJson(res,403,{message:'이 프로젝트의 할 일을 볼 권한이 없습니다.'});return true;}if(req.method==='GET'){sendJson(res,200,tasks.list(projectId));return true;}if(req.method==='POST'){if(!projects.canEdit(projectId,context.ip,admin(context.account))){sendJson(res,403,{message:'할 일 등록 권한이 없습니다.'});return true;}const input=await readJson(req);validateLinks(input,projectId);const task=tasks.create(projectId,input,context.ip);projects.log(projectId,context.ip,'TASK_CREATED',task.title);realtime.broadcastProject('task-created',task,projectId,projects);sendJson(res,201,task);return true;}return false;}
    const taskMatch=url.pathname.match(/^\/api\/tasks\/(\d+)$/);if(!taskMatch)return false;const id=Number(taskMatch[1]),existing=tasks.find(id);if(!existing){sendJson(res,404,{message:'할 일을 찾을 수 없습니다.'});return true;}const projectId=existing.projectId;if(!projects.canView(projectId,context.ip,admin(context.account))){sendJson(res,403,{message:'이 할 일을 볼 권한이 없습니다.'});return true;}
    if(req.method==='PUT'){if(!projects.canEdit(projectId,context.ip,admin(context.account))){sendJson(res,403,{message:'할 일 수정 권한이 없습니다.'});return true;}const input=await readJson(req);validateLinks(input,projectId);const task=tasks.update(id,projectId,input,context.ip);projects.log(projectId,context.ip,task.status==='DONE'&&existing.status!=='DONE'?'TASK_COMPLETED':'TASK_UPDATED',task.title);realtime.broadcastProject('task-updated',task,projectId,projects);sendJson(res,200,task);return true;}
    if(req.method==='DELETE'){if(!projects.canEdit(projectId,context.ip,admin(context.account))){sendJson(res,403,{message:'할 일 삭제 권한이 없습니다.'});return true;}tasks.delete(id);projects.log(projectId,context.ip,'TASK_DELETED',existing.title);realtime.broadcastProject('task-deleted',{id,projectId},projectId,projects);res.writeHead(204);res.end();return true;}
    return false;
  };
}
