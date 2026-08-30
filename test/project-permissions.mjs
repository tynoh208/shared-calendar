import test from 'node:test';
import assert from 'node:assert/strict';
import { createProjectService } from '../server/services/project-service.mjs';

test('프로젝트 역할별 권한', () => {
  const roleByIp = new Map([['viewer','VIEWER'],['editor','EDITOR'],['manager','MANAGER']]);
  const repository = {
    getRole: (_id, ip) => roleByIp.get(ip) || null,
    listFor: () => [], find: () => null, listMembers: () => [], listActivity: () => []
  };
  const projects = createProjectService(repository);
  assert.equal(projects.canView(1, 'viewer', false), true);
  assert.equal(projects.canEdit(1, 'viewer', false), false);
  assert.equal(projects.canEdit(1, 'editor', false), true);
  assert.equal(projects.canManage(1, 'editor', false), false);
  assert.equal(projects.canManage(1, 'manager', false), true);
  assert.equal(projects.canManage(1, 'unknown', true), true);
  assert.equal(projects.canView(1, 'unknown', false), false);
});
