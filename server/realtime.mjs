export function createRealtime(access) {
  const clients = new Set();
  const send = (client,type,data) => client.res.write(`event: ${type}\ndata: ${JSON.stringify(data)}\n\n`);
  return {
    connect(req,res,ip) {
      res.writeHead(200,{'Content-Type':'text/event-stream; charset=utf-8','Cache-Control':'no-cache',Connection:'keep-alive','X-Accel-Buffering':'no'});
      const client={res,ip};clients.add(client);send(client,'connected',{ok:true});req.on('close',()=>clients.delete(client));
    },
    broadcast(type,data,permission='canView') {
      for(const client of clients)if(access.allowed(access.getAccount(client.ip),permission))send(client,type,data);
    },
    broadcastAll(type,data) { for(const client of clients)send(client,type,data); },
    broadcastProject(type,data,projectId,projects) {
      for(const client of clients){const account=access.getAccount(client.ip),isAdmin=account.isLocal||account.isAdmin;if(projects.canView(projectId,client.ip,isAdmin))send(client,type,data);}
    },
    sendToIp(ip,type,data) { for(const client of clients)if(client.ip===ip)send(client,type,data); },
    ping() { for(const client of clients)send(client,'ping',{time:Date.now()}); }
  };
}
