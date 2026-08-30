export const DEFAULT_COLORS=['#4f46e5','#2563eb','#0891b2','#059669','#65a30d','#d97706','#dc2626','#9333ea','#db2777','#475569'];

export function createColorPicker(container,input,{colors=DEFAULT_COLORS}={}){
  container.innerHTML=`<select class="color-picker-select" aria-label="색상 선택">${colors.map(color=>`<option value="${color}" style="color:${color}">● ${color}</option>`).join('')}<option value="__custom__">🎨 직접 색상 선택…</option></select><input class="custom-color-input" type="color" aria-label="직접 색상 선택">`;
  const select=container.querySelector('select'),custom=container.querySelector('input[type="color"]');
  const normalize=value=>/^#[0-9a-f]{6}$/i.test(value||'')?String(value).toLowerCase():colors[0];
  const set=value=>{const color=normalize(value);container.dataset.value=color;input.value=color;custom.value=color;if(colors.includes(color)){select.value=color;}else{const option=select.querySelector('[data-custom-value]');option.textContent=`🎨 사용자 지정 ${color}`;select.value='__custom__';}select.style.color=color;};
  select.addEventListener('change',()=>{if(select.value==='__custom__'){custom.click();return;}set(select.value);});
  custom.addEventListener('input',()=>set(custom.value));custom.addEventListener('change',()=>set(custom.value));
  select.querySelector('option[value="__custom__"]').dataset.customValue='true';
  set(input.value||colors[0]);
  return{set,get:()=>container.dataset.value||colors[0]};
}
