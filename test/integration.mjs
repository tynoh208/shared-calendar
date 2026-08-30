import test from 'node:test';
import assert from 'node:assert/strict';

const base = process.env.TEST_BASE_URL || 'http://127.0.0.1:8080';

test('CRUD와 전체 접속자 알림 스트림', async () => {
  const projectResponse = await fetch(`${base}/api/projects`, { method:'POST', headers:{'Content-Type':'application/json'}, body:JSON.stringify({name:'자동 테스트 프로젝트',description:'통합 테스트',status:'ACTIVE',color:'#4f46e5'}) });
  assert.equal(projectResponse.status, 201);
  const project = await projectResponse.json();
  const controller = new AbortController();
  const stream = await fetch(`${base}/api/stream`, { signal: controller.signal });
  assert.equal(stream.status, 200);
  const reader = stream.body.getReader();
  const decoder = new TextDecoder();
  let buffer = '';
  const alarmPromise = new Promise(async (resolve, reject) => {
    const timeout = setTimeout(() => reject(new Error('알림 이벤트 시간 초과')), 12000);
    try {
      while (true) {
        const { value, done } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        if (buffer.includes('event: alarm')) { clearTimeout(timeout); resolve(buffer); break; }
      }
    } catch (error) { if (error.name !== 'AbortError') reject(error); }
  });
  const event = {
    projectId: project.id, title: '자동 테스트', description: '알림 스트림 확인', location:'통합 테스트 회의실',
    start: new Date(Date.now() + 60000).toISOString(), end: null, allDay: false,
    color: '#4f46e5', alarmAt: new Date(Date.now() + 1000).toISOString()
  };
  const createdResponse = await fetch(`${base}/api/events`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(event) });
  assert.equal(createdResponse.status, 201);
  const created = await createdResponse.json();
  assert.equal(created.location, '통합 테스트 회의실');
  const listed = await (await fetch(`${base}/api/events?projectId=${project.id}`)).json();
  assert.equal(listed.find(item=>item.id===created.id)?.location, '통합 테스트 회의실');
  const alarmData = await alarmPromise;
  assert.match(alarmData, /자동 테스트/);
  const deleted = await fetch(`${base}/api/events/${created.id}`, { method: 'DELETE' });
  assert.equal(deleted.status, 204);
  const projectDeleted = await fetch(`${base}/api/projects/${project.id}`, { method:'DELETE' });
  assert.equal(projectDeleted.status, 204);
  controller.abort();
});
