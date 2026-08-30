import { request } from '../../core/api.js';
import { setProjects } from '../../core/session.js';

export async function refreshProjects(){const projects=await request('/api/projects');setProjects(projects);return projects;}
