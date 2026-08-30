import { request } from '../../core/api.js';
import { $ } from '../../core/dom.js';
import { getProjects } from '../../core/session.js';
import { createCalendar, replaceEvents, resizeCalendar } from './calendar-view.js';
import { openExistingEvent, openNewEvent } from '../events/event-dialog.js';
import { completeTask,openTaskDialog } from '../tasks/task-dialog.js';
import { canEditProject } from '../../core/session.js';
import { notify } from '../../core/dom.js';
import { createEntityMap } from '../../core/entity-map.js';

const calendarEvents=createEntityMap('event'),calendarTasks=createEntityMap('task'),phaseCache=new Map();let calendarLoaded=false;

export async function renderCalendarPage(){const projects=getProjects().filter(project=>!project.archived),filter=$('#calendar-project-filter'),selected=filter.value;filter.innerHTML='<option value="">모든 프로젝트</option>';for(const project of projects){const option=document.createElement('option');option.value=project.id;option.textContent=project.name;filter.append(option);}filter.value=selected;filter.disabled=!$('#show-project-events').checked;createCalendar({onDateDoubleClick:date=>openNewEvent(date,null,true,filter.value||null),onEventClick:openExistingEvent,onTaskClick:task=>canEditProject(task.projectId)?openTaskDialog(task.projectId,task):notify('이 할 일의 수정 권한이 없습니다.',true),onTaskComplete:task=>canEditProject(task.projectId)?completeTask(task):notify('이 할 일의 완료 처리 권한이 없습니다.',true)});if(calendarLoaded)await applyCalendarFilters();else await refreshCalendarData();resizeCalendar();
  if(!filter.dataset.ready){filter.dataset.ready='true';filter.addEventListener('change',applyCalendarFilters);['show-public-events','show-private-events','show-my-tasks','show-project-events'].forEach(id=>$(`#${id}`).addEventListener('change',()=>{filter.disabled=!$('#show-project-events').checked;applyCalendarFilters();}));document.addEventListener('calendar-data-changed',()=>{calendarLoaded=false;if(!$('#page-calendar').hidden)refreshCalendarData();});}}
async function refreshCalendarData(){const [events,tasks]=await Promise.all([request('/api/events'),request('/api/tasks?assignedToMe=1')]);calendarEvents.replace(events);calendarTasks.replace(tasks);calendarLoaded=true;await applyCalendarFilters();}
async function applyCalendarFilters(){const projectId=$('#calendar-project-filter').value,showProject=$('#show-project-events').checked,project=showProject&&projectId?getProjects().find(item=>Number(item.id)===Number(projectId)):null;if(project&&!phaseCache.has(Number(projectId)))phaseCache.set(Number(projectId),await request(`/api/projects/${projectId}/phases`));const events=calendarEvents.filter(event=>event.scope==='PUBLIC'?$('#show-public-events').checked:event.scope==='PRIVATE'?$('#show-private-events').checked:showProject&&(!projectId||Number(event.projectId)===Number(projectId))),tasks=$('#show-my-tasks').checked?calendarTasks.values():[];replaceEvents(events,project?{...project,phases:phaseCache.get(Number(projectId))||[]}:null,tasks,localDateText(new Date()));}
function localDateText(date){const offset=date.getTimezoneOffset();return new Date(date.getTime()-offset*60000).toISOString().slice(0,10);}
