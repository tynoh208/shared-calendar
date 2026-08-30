import { $ } from '../../core/dom.js';

const dialog=$('#work-dialog');
export function showWorkDialog(type,{showTabs=false}={}){const normalized=type==='TASK'?'TASK':'EVENT';$('#work-type-tabs').hidden=!showTabs;dialog.dataset.allowTabs=String(showTabs);dialog.dataset.type=normalized;$('#event-form').hidden=normalized!=='EVENT';$('#task-form').hidden=normalized!=='TASK';document.querySelectorAll('.work-type-tab').forEach(button=>button.classList.toggle('active',button.dataset.type===normalized));if(!dialog.open)dialog.showModal();}
export function closeWorkDialog(){dialog.close();}
export function initializeWorkDialog(){document.querySelectorAll('.work-type-tab').forEach(button=>button.addEventListener('click',()=>document.dispatchEvent(new CustomEvent('work-type-requested',{detail:{type:button.dataset.type}}))));}
