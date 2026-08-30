export const $ = selector => document.querySelector(selector);
export function notify(message, bad = false) { const toast=$('#toast');toast.textContent=message;toast.className=`toast show${bad?' error':''}`;setTimeout(()=>toast.classList.remove('show'),2600); }
