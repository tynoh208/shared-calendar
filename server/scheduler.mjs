export function startSchedulers({events,projects,realtime}) {
  const alarmTimer=setInterval(()=>{
    const now=new Date().toISOString();
    for(const event of events.due(now)){events.markNotified(event.id,event.alarmAt,now);if(event.scope==='PRIVATE')realtime.sendToIp(event.createdByIp,'alarm',event);else if(event.scope==='PUBLIC')realtime.broadcastAll('alarm',event);else realtime.broadcastProject('alarm',event,event.projectId,projects);}
  },5000);
  const pingTimer=setInterval(()=>realtime.ping(),25000);
  alarmTimer.unref();pingTimer.unref();
  return ()=>{clearInterval(alarmTimer);clearInterval(pingTimer);};
}
