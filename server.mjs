import http from 'node:http';
import { port } from './server/config.mjs';
import { openDatabase } from './server/database.mjs';
import { serveStatic, sendJson } from './server/http.mjs';
import { createAccountRepository } from './server/repositories/account-repository.mjs';
import { createEventRepository } from './server/repositories/event-repository.mjs';
import { createProjectRepository } from './server/repositories/project-repository.mjs';
import { createTaskRepository } from './server/repositories/task-repository.mjs';
import { createPersonalWorkRepository } from './server/repositories/personal-work-repository.mjs';
import { createAccessService } from './server/services/access-service.mjs';
import { createEventService } from './server/services/event-service.mjs';
import { createProjectService } from './server/services/project-service.mjs';
import { createTaskService } from './server/services/task-service.mjs';
import { createRealtime } from './server/realtime.mjs';
import { createRouter } from './server/router.mjs';
import { startSchedulers } from './server/scheduler.mjs';
import { getClientIp } from './server/client-ip.mjs';

const db = openDatabase();
const access = createAccessService(createAccountRepository(db));
const events = createEventService(createEventRepository(db));
const projects = createProjectService(createProjectRepository(db));
const tasks = createTaskService(createTaskRepository(db));
const personalWork = createPersonalWorkRepository(db);
const realtime = createRealtime(access);
const routeApi = createRouter({ access, events, projects, tasks, personalWork, realtime });
const stopSchedulers = startSchedulers({ events, projects, realtime });

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, `http://${req.headers.host || 'localhost'}`);
  const clientIp = getClientIp(req);
  const startedAt = Date.now();
  console.log(`[접속] ${new Date().toLocaleString('ko-KR')} | ${clientIp} | ${req.method} ${url.pathname}`);
  res.once('finish', () => {
    console.log(`[응답] ${clientIp} | ${res.statusCode} | ${req.method} ${url.pathname} | ${Date.now() - startedAt}ms`);
  });
  res.once('close', () => {
    if (!res.writableEnded && url.pathname !== '/api/stream') {
      console.log(`[중단] ${clientIp} | ${req.method} ${url.pathname}`);
    }
  });
  try {
    if (url.pathname.startsWith('/api/')) await routeApi(req, res, url);
    else serveStatic(res, url.pathname);
  } catch (error) {
    console.error(error);
    if (!res.headersSent) sendJson(res, 400, { message: error.message || '처리 중 오류가 발생했습니다.' });
    else res.end();
  }
});

server.on('error', error => {
  if (error.code === 'EADDRINUSE') console.error(`포트 ${port}가 이미 사용 중입니다.`);
  else console.error(error);
  process.exit(1);
});
server.listen(port, '0.0.0.0', () => console.log(`TEAM WORK 서버 실행 중: http://localhost:${port}`));

function shutdown() {
  stopSchedulers();
  server.close(() => { db.close(); process.exit(0); });
}
process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
