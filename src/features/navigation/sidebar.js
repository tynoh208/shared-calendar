import { $ } from '../../core/dom.js';

const storageKey='team-work-sidebar-collapsed';

export function initializeSidebar(){
  const button=$('#sidebar-toggle');
  const apply=collapsed=>{document.body.classList.toggle('sidebar-collapsed',collapsed);button.textContent=collapsed?'›':'‹';button.title=collapsed?'메뉴 펼치기':'메뉴 접기';button.setAttribute('aria-expanded',String(!collapsed));};
  let collapsed=false;
  try{collapsed=localStorage.getItem(storageKey)==='true';}catch{}
  apply(collapsed);
  button.addEventListener('click',()=>{collapsed=!document.body.classList.contains('sidebar-collapsed');apply(collapsed);try{localStorage.setItem(storageKey,String(collapsed));}catch{}setTimeout(()=>window.dispatchEvent(new Event('resize')),220);});
}
