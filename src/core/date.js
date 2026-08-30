const pad=value=>String(value).padStart(2,'0');
export function toLocalInput(value){if(!value)return'';const date=new Date(value);return`${date.getFullYear()}-${pad(date.getMonth()+1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;}
export const toIso=value=>value?new Date(value).toISOString():null;
