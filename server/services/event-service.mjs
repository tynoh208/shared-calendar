export function createEventService(events) {
  const toDto = row => ({ id:row.id,entityType:'EVENT',calendarId:`event-${row.id}`,projectId:row.project_id,phaseId:row.phase_id,phaseName:row.phase_name,phaseColor:row.phase_color,scope:row.scope,title:row.title,description:row.description,location:row.location||'',start:row.start_at,end:row.end_at,
    allDay:Boolean(row.all_day),color:row.color,alarmAt:row.alarm_at,createdAt:row.created_at,updatedAt:row.updated_at,
    createdByIp:row.created_by_ip,createdByName:row.created_by_name||(row.created_by_ip==='127.0.0.1'?'서버 관리자':row.created_by_ip),updatedByIp:row.updated_by_ip });
  function validate(input) {
    const title=String(input.title||'').trim();
    if(!title||title.length>100)throw new Error('제목은 1~100자로 입력해 주세요.');
    if(!input.start||Number.isNaN(Date.parse(input.start)))throw new Error('올바른 시작 일시가 필요합니다.');
    if(input.end&&Number.isNaN(Date.parse(input.end)))throw new Error('종료 일시가 올바르지 않습니다.');
    if(input.alarmAt&&Number.isNaN(Date.parse(input.alarmAt)))throw new Error('알림 일시가 올바르지 않습니다.');
    const scope=['PROJECT','PUBLIC','PRIVATE'].includes(input.scope)?input.scope:(input.projectId===null?'PUBLIC':'PROJECT');
    const projectId=scope==='PROJECT'?Number(input.projectId):null;if(scope==='PROJECT'&&(!Number.isInteger(projectId)||projectId<=0))throw new Error('프로젝트를 선택해 주세요.');
    const phaseId=scope==='PROJECT'&&input.phaseId?Number(input.phaseId):null;if(phaseId!==null&&(!Number.isInteger(phaseId)||phaseId<=0))throw new Error('올바른 세부 단계를 선택해 주세요.');
    return {projectId,phaseId,scope,title,description:String(input.description||'').slice(0,2000),location:String(input.location||'').trim().slice(0,200),start:input.start,end:input.end||null,
      allDay:input.allDay?1:0,color:/^#[0-9a-f]{6}$/i.test(input.color||'')?input.color:'#3b82f6',alarmAt:input.alarmAt||null};
  }
  return {
    list:(ip,isAdmin,projectId)=>events.listFor(ip,isAdmin,projectId).map(toDto), find:id=>{const row=events.find(id);return row?toDto(row):null;},
    create:(input,ip)=>toDto(events.create(validate(input),ip)),
    update:(id,input,ip)=>toDto(events.update(id,validate(input),ip)), delete:id=>events.delete(id),
    due:now=>events.due(now).map(toDto), markNotified:(id,alarmAt,time)=>events.markNotified(id,alarmAt,time)
  };
}
