import { request } from './core/api.js';
import { notify } from './core/dom.js';
import { applyAccount } from './features/access/access-view.js';
import { initializeAlarmDialog } from './features/alarms/alarm-dialog.js';
import { initializeIpAdmin, renderIpAdmin } from './features/admin/ip-admin.js';
import { renderCalendarPage } from './features/calendar/calendar-page.js';
import { initializeEventDialog } from './features/events/event-dialog.js';
import { renderHome } from './features/home/home-view.js';
import { initializeNavigation, navigate } from './features/navigation/navigation.js';
import { initializeSidebar } from './features/navigation/sidebar.js';
import { initializeProjectUi, renderProjectDetail, renderProjectList } from './features/projects/project-ui.js';
import { refreshProjects } from './features/projects/project-store.js';
import { connectRealtime } from './features/realtime/realtime-client.js';
import { initializeTaskDialog } from './features/tasks/task-dialog.js';
import { initializeWorkDialog } from './features/work/work-dialog.js';
import { renderMyWork } from './features/tasks/my-work-view.js';

async function start(){
  initializeWorkDialog();initializeEventDialog();initializeTaskDialog();initializeProjectUi();initializeIpAdmin();initializeAlarmDialog();initializeSidebar();
  initializeNavigation({home:renderHome,'my-work':renderMyWork,calendar:renderCalendarPage,projects:renderProjectList,admin:renderIpAdmin,'project-detail':renderProjectDetail});
  try{applyAccount(await request('/api/me'));await refreshProjects();connectRealtime();await navigate('home');}
  catch(error){notify(error.message,true);}
}
start();
