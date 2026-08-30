export function createProjectService(projects) {
  const roles={VIEWER:1,EDITOR:2,MANAGER:3};
  const dto=row=>({id:row.id,name:row.name,description:row.description,status:row.status,color:row.color,startDate:row.start_date,endDate:row.end_date,
    archived:Boolean(row.archived),createdByIp:row.created_by_ip,updatedByIp:row.updated_by_ip,createdAt:row.created_at,updatedAt:row.updated_at,
    role:row.member_role||null,memberCount:Number(row.member_count||0)});
  const phaseDto=row=>({id:row.id,projectId:row.project_id,name:row.name,color:row.color,startDate:row.start_date,endDate:row.end_date,sortOrder:row.sort_order});
  function validatePhases(input){const list=Array.isArray(input.phases)?input.phases:[];if(!list.length||list.length>20)throw new Error('세부 단계는 1~20개로 설정해 주세요.');return list.map(item=>{const name=String(item.name||'').trim();if(!name||name.length>50)throw new Error('단계명은 1~50자로 입력해 주세요.');const startDate=item.startDate||null,endDate=item.endDate||null;if(startDate&&endDate&&endDate<startDate)throw new Error(`${name} 단계의 종료일이 시작일보다 빠릅니다.`);return{id:Number.isInteger(Number(item.id))?Number(item.id):null,name,color:/^#[0-9a-f]{6}$/i.test(item.color||'')?item.color:'#4f46e5',startDate,endDate};});}
  function validate(input){const name=String(input.name||'').trim();if(!name||name.length>100)throw new Error('프로젝트명은 1~100자로 입력해 주세요.');
    const status=['PLANNED','ACTIVE','ON_HOLD','DONE'].includes(input.status)?input.status:'PLANNED';
    const startDate=input.startDate||null,endDate=input.endDate||null;if(startDate&&endDate&&endDate<startDate)throw new Error('프로젝트 종료일은 시작일보다 빠를 수 없습니다.');
    return{name,description:String(input.description||'').slice(0,5000),status,color:/^#[0-9a-f]{6}$/i.test(input.color||'')?input.color:'#4f46e5',startDate,endDate,archived:Boolean(input.archived)};}
  return {
    list:(ip,isAdmin)=>projects.listFor(ip,isAdmin).map(dto),
    find:(id,ip)=>{const row=projects.find(id,ip);return row?dto(row):null;},
    create:(input,ip)=>{const value=dto(projects.create(validate(input),ip));projects.addActivity(value.id,ip,'PROJECT_CREATED',value.name);return value;},
    update:(id,input,ip)=>{const valid=validate(input),value=dto(projects.update(id,valid,ip));projects.applyDefaultPhaseDates(id,valid.startDate,valid.endDate);projects.addActivity(id,ip,'PROJECT_UPDATED',value.name);return value;},
    delete:id=>projects.delete(id),
    role:(id,ip,isAdmin)=>isAdmin?'SYSTEM_ADMIN':projects.getRole(id,ip),
    canView:(id,ip,isAdmin)=>isAdmin||Boolean(projects.getRole(id,ip)),
    canEdit:(id,ip,isAdmin)=>isAdmin||roles[projects.getRole(id,ip)]>=roles.EDITOR,
    canManage:(id,ip,isAdmin)=>isAdmin||projects.getRole(id,ip)==='MANAGER',
    members:id=>projects.listMembers(id).map(row=>({ip:row.ip,displayName:row.display_name,role:row.role,addedAt:row.added_at})),
    setMember:(id,accountIp,role,actorIp)=>{if(!['VIEWER','EDITOR','MANAGER'].includes(role))throw new Error('올바른 프로젝트 권한이 아닙니다.');projects.setMember(id,accountIp,role);projects.addActivity(id,actorIp,'MEMBER_UPDATED',`${accountIp} · ${role}`);},
    removeMember:(id,accountIp,actorIp)=>{const removed=projects.removeMember(id,accountIp);if(removed)projects.addActivity(id,actorIp,'MEMBER_REMOVED',accountIp);return removed;},
    activity:id=>projects.listActivity(id).map(row=>({id:row.id,actorIp:row.actor_ip,actorName:row.actor_name,action:row.action,detail:row.detail,createdAt:row.created_at})),
    phases:id=>projects.listPhases(id).map(phaseDto),
    phaseBelongs:(phaseId,projectId)=>projects.phaseBelongs(phaseId,projectId),
    memberExists:(projectId,accountIp)=>projects.memberExists(projectId,accountIp),
    updatePhases:(id,input,actorIp)=>{const values=projects.replacePhases(id,validatePhases(input));projects.addActivity(id,actorIp,'PHASES_UPDATED',values.map(row=>row.name).join(', '));return values.map(phaseDto);},
    log:(id,ip,action,detail)=>projects.addActivity(id,ip,action,detail)
  };
}
