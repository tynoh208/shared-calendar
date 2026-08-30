let currentAccount=null;
let projects=[];
export function setCurrentAccount(account){currentAccount=account;}
export const getCurrentAccount=()=>currentAccount;
export const isSystemAdmin=()=>Boolean(currentAccount?.isLocal||currentAccount?.isAdmin);
export function setProjects(value){projects=value;}
export const getProjects=()=>projects;
export const getProject=id=>projects.find(project=>Number(project.id)===Number(id));
export function canViewProject(id){return isSystemAdmin()||Boolean(getProject(id));}
export function canEditProject(id){const project=getProject(id);return isSystemAdmin()||project?.role==='EDITOR'||project?.role==='MANAGER'||project?.role==='SYSTEM_ADMIN';}
export function canManageProject(id){const project=getProject(id);return isSystemAdmin()||project?.role==='MANAGER'||project?.role==='SYSTEM_ADMIN';}
