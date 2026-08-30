import { Calendar } from '@fullcalendar/core';
import dayGridPlugin from '@fullcalendar/daygrid';
import timeGridPlugin from '@fullcalendar/timegrid';
import listPlugin from '@fullcalendar/list';
import interactionPlugin from '@fullcalendar/interaction';
import koLocale from '@fullcalendar/core/locales/ko';
import { $ } from '../../core/dom.js';
import { holidayEvents, isKoreanHoliday } from './korean-holidays.js';

let calendar=null,projectPeriod=null;
const calendarEvent=event=>({id:event.calendarId||`event-${event.id}`,title:event.phaseName?`[${event.phaseName}] ${event.title}`:event.title,start:event.start,end:event.end,allDay:event.allDay,color:event.color,extendedProps:{entityType:'EVENT',entityId:event.id,originalTitle:event.title,projectId:event.projectId,phaseId:event.phaseId,phaseName:event.phaseName,scope:event.scope,description:event.description,location:event.location,alarmAt:event.alarmAt,createdByIp:event.createdByIp,createdByName:event.createdByName}});
const calendarTask=(task,today)=>({id:task.calendarId||`task-${task.id}`,title:`[${task.projectName||'프로젝트'}] ${task.title}`,start:task.dueDate||today,allDay:true,color:task.phaseColor||task.projectColor||'#64748b',classNames:['calendar-task-event'],extendedProps:{entityType:'TASK',entityId:task.id,task,projectId:task.projectId,description:task.description,assigneeName:task.assigneeName,dueDate:task.dueDate}});
const nextDate=date=>{const value=new Date(`${date}T00:00:00`);value.setDate(value.getDate()+1);return`${value.getFullYear()}-${String(value.getMonth()+1).padStart(2,'0')}-${String(value.getDate()).padStart(2,'0')}`;};
function addCalendarDecorations(){
  if(!calendar)return;
  calendar.getEvents().filter(event=>event.extendedProps.systemEvent).forEach(event=>event.remove());
  const datedPhases=projectPeriod?.phases?.filter(phase=>phase.startDate&&phase.endDate)||[];
  if(datedPhases.length)datedPhases.forEach(phase=>calendar.addEvent({id:`phase-period-${phase.id}`,start:phase.startDate,end:nextDate(phase.endDate),allDay:true,display:'background',backgroundColor:phase.color,classNames:['phase-period-background'],extendedProps:{systemEvent:'phase-period'}}));
  else if(projectPeriod?.startDate&&projectPeriod?.endDate)calendar.addEvent({id:'project-period',start:projectPeriod.startDate,end:nextDate(projectPeriod.endDate),allDay:true,display:'background',backgroundColor:projectPeriod.color,classNames:['project-period-background'],extendedProps:{systemEvent:'project-period'}});
  holidayEvents(calendar.view.activeStart,calendar.view.activeEnd).forEach(event=>calendar.addEvent(event));
}
export function createCalendar({onEventClick,onTaskClick,onTaskComplete,onDateDoubleClick}){
  if(calendar)return calendar;
  calendar=new Calendar($('#calendar'),{plugins:[dayGridPlugin,timeGridPlugin,listPlugin,interactionPlugin],locale:koLocale,initialView:'dayGridMonth',height:'100%',selectable:false,nowIndicator:true,
    headerToolbar:{left:'prev,next today',center:'title',right:'dayGridMonth,timeGridWeek,listWeek'},buttonText:{today:'오늘',month:'월',week:'주',list:'목록'},
    eventClick:info=>{if(info.event.extendedProps.systemEvent)return;if(info.event.extendedProps.entityType==='TASK')onTaskClick?.(info.event.extendedProps.task);else onEventClick?.(info);},datesSet:addCalendarDecorations,
    dayCellClassNames:info=>isKoreanHoliday(info.date)?['fc-day-holiday']:[],
    dayCellDidMount:info=>info.el.addEventListener('dblclick',event=>{if(!event.target.closest('.fc-event'))onDateDoubleClick?.(info.date);}),
    eventDidMount(info){if(info.event.extendedProps.systemEvent)return;if(info.event.extendedProps.entityType==='TASK'){const task=info.event.extendedProps.task;info.el.title=[task.projectName,task.description,`등록자: ${task.createdByName||task.createdByIp}`,`담당자: ${task.assigneeName||task.assigneeIp}`,task.dueDate?`마감일: ${task.dueDate}`:'마감일 없음 · 오늘에 표시',task.completedAt?`완료: ${new Date(task.completedAt).toLocaleString('ko-KR')} (${task.completedByName||task.completedByIp})`:null].filter(Boolean).join('\n');const content=info.el.querySelector('.fc-event-main-frame,.fc-event-main');if(content&&!content.querySelector('.calendar-task-check')){const check=document.createElement('button');check.type='button';check.className='calendar-task-check';check.setAttribute('aria-label',`${task.title} 완료 처리`);check.textContent='○';check.addEventListener('click',event=>{event.preventDefault();event.stopPropagation();onTaskComplete?.(task);});content.prepend(check);}return;}const creator=info.event.extendedProps.createdByName||info.event.extendedProps.createdByIp,location=info.event.extendedProps.location;info.el.title=[location?`장소: ${location}`:'',info.event.extendedProps.description,creator?`등록자: ${creator}`:''].filter(Boolean).join('\n');const title=info.el.querySelector('.fc-event-title');if(title&&creator){const label=document.createElement('span');label.className='calendar-event-creator';label.textContent=` · ${creator}`;title.append(label);}}});
  calendar.render();return calendar;
}
export const getCalendar=()=>calendar;
export function upsertEvent(data){if(!calendar)return;calendar.getEventById(data.calendarId||`event-${data.id}`)?.remove();calendar.addEvent(calendarEvent(data));}
export function replaceEvents(events,period=null,tasks=[],today=null){if(!calendar)return;projectPeriod=period;calendar.removeAllEvents();events.forEach(event=>calendar.addEvent(calendarEvent(event)));tasks.forEach(task=>calendar.addEvent(calendarTask(task,today)));addCalendarDecorations();}
export const removeEvent=id=>calendar?.getEventById(`event-${id}`)?.remove();
export const resizeCalendar=()=>setTimeout(()=>calendar?.updateSize(),0);
export function destroyCalendar(){calendar?.destroy();calendar=null;}
