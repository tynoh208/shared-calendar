import { request } from '../../core/api.js';
import { $,notify } from '../../core/dom.js';
import { escapeHtml } from '../../core/html.js';
import { canEditProject, getProjects } from '../../core/session.js';
import { closeWorkDialog, showWorkDialog } from '../work/work-dialog.js';

const form=$('#task-form');let editingTask=null;

async function loadOptions(projectId,task={}){
  if(!projectId){$('#task-assignee').innerHTML='<option value="">담당자 선택</option>';$('#task-phase').innerHTML='<option value="">프로젝트 공통</option>';return;}
  const [members,phases]=await Promise.all([request(`/api/projects/${projectId}/members`),request(`/api/projects/${projectId}/phases`)]);
  $('#task-assignee').innerHTML=`<option value="">담당자 선택</option>${members.map(member=>`<option value="${escapeHtml(member.ip)}">${escapeHtml(member.displayName)} · ${escapeHtml(member.ip)}</option>`).join('')}`;
  $('#task-phase').innerHTML=`<option value="">프로젝트 공통</option>${phases.map(phase=>`<option value="${phase.id}">${escapeHtml(phase.name)}</option>`).join('')}`;
  $('#task-assignee').value=task.assigneeIp||'';$('#task-phase').value=task.phaseId||'';
}
function populateProjects(selected){const projects=getProjects().filter(project=>(!project.archived||Number(selected)===Number(project.id))&&canEditProject(project.id));$('#task-project-select').innerHTML=projects.map(project=>`<option value="${project.id}">${escapeHtml(project.name)}</option>`).join('');if(selected)$('#task-project-select').value=String(selected);return Number($('#task-project-select').value)||null;}
export async function openTaskDialog(projectId=null,task=null,{showTabs=false}={}){editingTask=task;form.reset();const selectedProject=populateProjects(projectId||task?.projectId);if(!selectedProject){notify('할 일을 등록할 수 있는 프로젝트가 없습니다.',true);return;}$('#task-project-row').hidden=!showTabs;$('#task-dialog-title').textContent=task?'할 일 수정':'새 할 일';$('#task-title').value=task?.title||'';$('#task-description').value=task?.description||'';$('#task-status').value=task?.status||'TODO';$('#task-due').value=task?.dueDate||'';$('#delete-task').hidden=!task;const audit=$('#task-audit-row');audit.hidden=!task;if(task)audit.textContent=`등록자 ${task.createdByName||task.createdByIp} · 담당자 ${task.assigneeName||task.assigneeIp}${task.completedAt?` · 완료 ${new Date(task.completedAt).toLocaleString('ko-KR')} (${task.completedByName||task.completedByIp||'알 수 없음'})`:''}`;await loadOptions(selectedProject,task||{});$('#task-project-id').value=selectedProject;$('#task-id').value=task?.id||'';showWorkDialog('TASK',{showTabs});$('#task-title').focus();}
const value=()=>({title:$('#task-title').value,description:$('#task-description').value,status:$('#task-status').value,assigneeIp:$('#task-assignee').value,phaseId:$('#task-phase').value?Number($('#task-phase').value):null,dueDate:$('#task-due').value||null});
export async function completeTask(task){await request(`/api/tasks/${task.id}`,{method:'PUT',body:JSON.stringify({...task,status:'DONE'})});document.dispatchEvent(new CustomEvent('tasks-changed',{detail:{projectId:task.projectId}}));notify('할 일을 완료 처리했습니다.');}
export function initializeTaskDialog(){
  $('#close-task-dialog').addEventListener('click',closeWorkDialog);$('#cancel-task').addEventListener('click',closeWorkDialog);document.addEventListener('work-type-requested',event=>{if(event.detail.type==='TASK')openTaskDialog(null,null,{showTabs:true});});$('#task-project-select').addEventListener('change',async event=>{const projectId=Number(event.target.value);$('#task-project-id').value=projectId;await loadOptions(projectId);});
  form.addEventListener('submit',async event=>{event.preventDefault();const id=$('#task-id').value,projectId=Number($('#task-project-id').value);try{await request(id?`/api/tasks/${id}`:`/api/projects/${projectId}/tasks`,{method:id?'PUT':'POST',body:JSON.stringify(value())});closeWorkDialog();document.dispatchEvent(new CustomEvent('tasks-changed',{detail:{projectId}}));notify(id?'할 일을 수정했습니다.':'할 일을 등록했습니다.');}catch(error){notify(error.message,true);}});
  $('#delete-task').addEventListener('click',async()=>{const id=$('#task-id').value,projectId=Number($('#task-project-id').value);if(!id||!confirm('이 할 일을 삭제할까요?'))return;try{await request(`/api/tasks/${id}`,{method:'DELETE'});closeWorkDialog();document.dispatchEvent(new CustomEvent('tasks-changed',{detail:{projectId}}));notify('할 일을 삭제했습니다.');}catch(error){notify(error.message,true);}});
}
