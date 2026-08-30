import { $ } from '../../core/dom.js';

const storageKey='team-work-sidebar-collapsed',orderStorageKey='team-work-navigation-order';

function initializeMenuOrder(){const nav=document.querySelector('.sidebar nav'),label=nav.querySelector('.nav-label'),items=()=>[...nav.querySelectorAll('.nav-item:not(#admin-nav)')];let order=[];try{order=JSON.parse(localStorage.getItem(orderStorageKey)||'[]');if(!Array.isArray(order))order=[];}catch{order=[];}const byPage=new Map(items().map(item=>[item.dataset.page,item]));order.forEach(page=>{const item=byPage.get(page);if(item){nav.insertBefore(item,label);byPage.delete(page);}});byPage.forEach(item=>nav.insertBefore(item,label));items().forEach(item=>{item.draggable=true;item.title='드래그해서 메뉴 순서 변경';item.classList.add('nav-sortable');item.addEventListener('dragstart',event=>{item.classList.add('nav-dragging');event.dataTransfer.effectAllowed='move';event.dataTransfer.setData('text/plain',item.dataset.page);});item.addEventListener('dragend',()=>{item.classList.remove('nav-dragging');try{localStorage.setItem(orderStorageKey,JSON.stringify(items().map(menu=>menu.dataset.page)));}catch{}});});nav.addEventListener('dragover',event=>{event.preventDefault();const dragging=nav.querySelector('.nav-dragging'),target=event.target.closest('.nav-sortable');if(!dragging||!target||dragging===target)return;const box=target.getBoundingClientRect();nav.insertBefore(dragging,event.clientY<box.top+box.height/2?target:target.nextSibling);});}

export function initializeSidebar(){
  initializeMenuOrder();
  const button=$('#sidebar-toggle');
  const apply=collapsed=>{document.body.classList.toggle('sidebar-collapsed',collapsed);button.textContent=collapsed?'›':'‹';button.title=collapsed?'메뉴 펼치기':'메뉴 접기';button.setAttribute('aria-expanded',String(!collapsed));};
  let collapsed=false;
  try{collapsed=localStorage.getItem(storageKey)==='true';}catch{}
  apply(collapsed);
  button.addEventListener('click',()=>{collapsed=!document.body.classList.contains('sidebar-collapsed');apply(collapsed);try{localStorage.setItem(storageKey,String(collapsed));}catch{}setTimeout(()=>window.dispatchEvent(new Event('resize')),220);});
}
