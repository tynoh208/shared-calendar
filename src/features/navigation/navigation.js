import { $ } from '../../core/dom.js';

const titles={home:['OVERVIEW','홈'],'my-work':['MY WORK','내 업무'],calendar:['SCHEDULE','전체 일정'],projects:['PROJECTS','프로젝트'],admin:['ADMINISTRATION','시스템 관리'],'project-detail':['PROJECT','프로젝트 상세']};
let handlers={};

export function initializeNavigation(value){handlers=value;document.querySelectorAll('.nav-item').forEach(button=>button.addEventListener('click',()=>navigate(button.dataset.page)));}
export async function navigate(page,payload){document.querySelectorAll('.page').forEach(element=>element.hidden=true);$(`#page-${page}`).hidden=false;document.querySelectorAll('.nav-item').forEach(button=>button.classList.toggle('active',button.dataset.page===page));const [eyebrow,title]=titles[page]||titles.home;$('#page-eyebrow').textContent=eyebrow;$('#page-title').textContent=title;$('#context-action').hidden=true;if(handlers[page])await handlers[page](payload);}
export function setPageTitle(title){$('#page-title').textContent=title;}
export function setContextAction(label,callback){const button=$('#context-action');button.textContent=label;button.hidden=false;button.onclick=callback;}
