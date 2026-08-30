import { mkdirSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import { dataDir, databaseFile } from './config.mjs';

export function openDatabase() {
  mkdirSync(dataDir, { recursive: true });
  const db = new DatabaseSync(databaseFile);
  db.exec(`
    PRAGMA journal_mode = WAL;
    PRAGMA foreign_keys = ON;
    CREATE TABLE IF NOT EXISTS events (
      id INTEGER PRIMARY KEY AUTOINCREMENT, title TEXT NOT NULL,
      description TEXT NOT NULL DEFAULT '', location TEXT NOT NULL DEFAULT '', start_at TEXT NOT NULL, end_at TEXT,
      all_day INTEGER NOT NULL DEFAULT 0, color TEXT NOT NULL DEFAULT '#3b82f6',
      alarm_at TEXT, created_at TEXT NOT NULL, updated_at TEXT NOT NULL,
      created_by_ip TEXT, updated_by_ip TEXT,
      scope TEXT NOT NULL DEFAULT 'PROJECT'
    );
    CREATE TABLE IF NOT EXISTS notification_log (
      event_id INTEGER NOT NULL, alarm_at TEXT NOT NULL, fired_at TEXT NOT NULL,
      PRIMARY KEY (event_id, alarm_at),
      FOREIGN KEY (event_id) REFERENCES events(id) ON DELETE CASCADE
    );
    CREATE TABLE IF NOT EXISTS ip_accounts (
      ip TEXT PRIMARY KEY, display_name TEXT NOT NULL,
      can_view INTEGER NOT NULL DEFAULT 0, can_create INTEGER NOT NULL DEFAULT 0,
      can_edit INTEGER NOT NULL DEFAULT 0, is_admin INTEGER NOT NULL DEFAULT 0,
      first_seen_at TEXT NOT NULL, last_seen_at TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS projects (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      description TEXT NOT NULL DEFAULT '',
      status TEXT NOT NULL DEFAULT 'PLANNED',
      color TEXT NOT NULL DEFAULT '#4f46e5',
      start_date TEXT,
      end_date TEXT,
      archived INTEGER NOT NULL DEFAULT 0,
      created_by_ip TEXT NOT NULL,
      updated_by_ip TEXT NOT NULL,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS project_members (
      project_id INTEGER NOT NULL,
      account_ip TEXT NOT NULL,
      role TEXT NOT NULL CHECK(role IN ('VIEWER','EDITOR','MANAGER')),
      added_at TEXT NOT NULL,
      PRIMARY KEY (project_id, account_ip),
      FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE,
      FOREIGN KEY (account_ip) REFERENCES ip_accounts(ip) ON DELETE CASCADE
    );
    CREATE TABLE IF NOT EXISTS project_activity (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      project_id INTEGER NOT NULL,
      actor_ip TEXT NOT NULL,
      action TEXT NOT NULL,
      detail TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL,
      FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE
    );
    CREATE TABLE IF NOT EXISTS project_phases (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      project_id INTEGER NOT NULL,
      name TEXT NOT NULL,
      color TEXT NOT NULL DEFAULT '#4f46e5',
      start_date TEXT,
      end_date TEXT,
      sort_order INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL,
      FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE
    );
    CREATE TABLE IF NOT EXISTS project_tasks (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      project_id INTEGER NOT NULL,
      phase_id INTEGER,
      title TEXT NOT NULL,
      description TEXT NOT NULL DEFAULT '',
      status TEXT NOT NULL DEFAULT 'TODO' CHECK(status IN ('TODO','IN_PROGRESS','HOLD','DONE','CANCELLED')),
      assignee_ip TEXT NOT NULL,
      due_date TEXT,
      sort_order INTEGER NOT NULL DEFAULT 0,
      created_by_ip TEXT NOT NULL,
      updated_by_ip TEXT NOT NULL,
      completed_by_ip TEXT,
      completed_at TEXT,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL,
      FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE,
      FOREIGN KEY (phase_id) REFERENCES project_phases(id) ON DELETE SET NULL,
      FOREIGN KEY (assignee_ip) REFERENCES ip_accounts(ip)
    );
    CREATE TABLE IF NOT EXISTS task_private_notes (
      task_id INTEGER NOT NULL, account_ip TEXT NOT NULL, content TEXT NOT NULL DEFAULT '', updated_at TEXT NOT NULL,
      PRIMARY KEY (task_id,account_ip), FOREIGN KEY (task_id) REFERENCES project_tasks(id) ON DELETE CASCADE
    );
    CREATE TABLE IF NOT EXISTS task_work_logs (
      id INTEGER PRIMARY KEY AUTOINCREMENT, task_id INTEGER NOT NULL, account_ip TEXT NOT NULL,
      work_date TEXT NOT NULL, content TEXT NOT NULL, created_at TEXT NOT NULL, updated_at TEXT NOT NULL,
      FOREIGN KEY (task_id) REFERENCES project_tasks(id) ON DELETE CASCADE
    );
    CREATE INDEX IF NOT EXISTS idx_task_work_logs_owner ON task_work_logs(task_id,account_ip,work_date);
  `);
  migrateEvents(db);
  migrateProjectTasks(db);
  migrateTaskAudit(db);
  seedDefaultPhases(db);
  return db;
}

function migrateProjectTasks(db){
  const schema=db.prepare("SELECT sql FROM sqlite_master WHERE type='table' AND name='project_tasks'").get()?.sql||'';
  if(schema.includes("'HOLD'")&&schema.includes("'CANCELLED'"))return;
  db.exec(`
    PRAGMA foreign_keys=OFF;
    BEGIN;
    ALTER TABLE project_tasks RENAME TO project_tasks_legacy;
    CREATE TABLE project_tasks (
      id INTEGER PRIMARY KEY AUTOINCREMENT, project_id INTEGER NOT NULL, phase_id INTEGER,
      title TEXT NOT NULL, description TEXT NOT NULL DEFAULT '',
      status TEXT NOT NULL DEFAULT 'TODO' CHECK(status IN ('TODO','IN_PROGRESS','HOLD','DONE','CANCELLED')),
      assignee_ip TEXT NOT NULL, due_date TEXT, sort_order INTEGER NOT NULL DEFAULT 0,
      created_by_ip TEXT NOT NULL, updated_by_ip TEXT NOT NULL, completed_by_ip TEXT, completed_at TEXT,
      created_at TEXT NOT NULL, updated_at TEXT NOT NULL,
      FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE,
      FOREIGN KEY (phase_id) REFERENCES project_phases(id) ON DELETE SET NULL,
      FOREIGN KEY (assignee_ip) REFERENCES ip_accounts(ip)
    );
    INSERT INTO project_tasks(id,project_id,phase_id,title,description,status,assignee_ip,due_date,sort_order,created_by_ip,updated_by_ip,completed_at,created_at,updated_at)
      SELECT id,project_id,phase_id,title,description,status,assignee_ip,due_date,sort_order,created_by_ip,updated_by_ip,completed_at,created_at,updated_at FROM project_tasks_legacy;
    DROP TABLE project_tasks_legacy;
    COMMIT;
    PRAGMA foreign_keys=ON;
    CREATE INDEX IF NOT EXISTS idx_tasks_project_status ON project_tasks(project_id,status,sort_order);
    CREATE INDEX IF NOT EXISTS idx_tasks_assignee ON project_tasks(assignee_ip,status);
  `);
}

function migrateTaskAudit(db){const columns=db.prepare('PRAGMA table_info(project_tasks)').all();if(!columns.some(column=>column.name==='completed_by_ip'))db.exec('ALTER TABLE project_tasks ADD COLUMN completed_by_ip TEXT');db.exec("UPDATE project_tasks SET completed_by_ip=updated_by_ip WHERE status='DONE' AND completed_at IS NOT NULL AND completed_by_ip IS NULL");}

function migrateEvents(db) {
  const columns = db.prepare('PRAGMA table_info(events)').all();
  const addedScope=!columns.some(column=>column.name==='scope');
  for (const [name, type] of [['created_by_ip','TEXT'],['updated_by_ip','TEXT'],['project_id','INTEGER'],['phase_id','INTEGER'],['scope',"TEXT NOT NULL DEFAULT 'PROJECT'"],['location',"TEXT NOT NULL DEFAULT ''"]]) {
    if (!columns.some(column => column.name === name)) db.exec(`ALTER TABLE events ADD COLUMN ${name} ${type}`);
  }
  if(addedScope)db.exec("UPDATE events SET scope=CASE WHEN project_id IS NULL THEN 'PUBLIC' ELSE 'PROJECT' END");
  db.exec("UPDATE events SET scope='PROJECT' WHERE project_id IS NOT NULL; UPDATE events SET scope='PUBLIC' WHERE project_id IS NULL AND scope NOT IN ('PUBLIC','PRIVATE')");
  db.exec('CREATE INDEX IF NOT EXISTS idx_events_project ON events(project_id); CREATE INDEX IF NOT EXISTS idx_events_phase ON events(phase_id); CREATE INDEX IF NOT EXISTS idx_members_account ON project_members(account_ip); CREATE INDEX IF NOT EXISTS idx_phases_project ON project_phases(project_id,sort_order); CREATE INDEX IF NOT EXISTS idx_tasks_project_status ON project_tasks(project_id,status,sort_order); CREATE INDEX IF NOT EXISTS idx_tasks_assignee ON project_tasks(assignee_ip,status);');
}

function seedDefaultPhases(db) {
  const insert=db.prepare(`INSERT INTO project_phases(project_id,name,color,start_date,end_date,sort_order,created_at,updated_at) VALUES(?,?,?,?,?,?,?,?)`);
  for(const project of db.prepare('SELECT id,start_date,end_date FROM projects p WHERE NOT EXISTS (SELECT 1 FROM project_phases x WHERE x.project_id=p.id)').all()){
    const now=new Date().toISOString();
    const periods=splitDefaultPeriods(project.start_date,project.end_date);
    [['설계','#2563eb'],['계획','#d97706'],['테스트','#059669']].forEach(([name,color],index)=>insert.run(project.id,name,color,periods[index]?.startDate||null,periods[index]?.endDate||null,index,now,now));
  }
}

function splitDefaultPeriods(startDate,endDate){if(!startDate||!endDate||endDate<startDate)return[];const start=new Date(`${startDate}T00:00:00Z`),end=new Date(`${endDate}T00:00:00Z`),total=Math.floor((end-start)/86400000)+1,at=offset=>new Date(start.getTime()+offset*86400000).toISOString().slice(0,10);const firstEnd=Math.max(0,Math.ceil(total*.4)-1),secondStart=Math.min(total-1,firstEnd+1),secondEnd=Math.max(secondStart,Math.ceil(total*.7)-1),thirdStart=Math.min(total-1,secondEnd+1);return[{startDate:at(0),endDate:at(firstEnd)},{startDate:at(secondStart),endDate:at(secondEnd)},{startDate:at(thirdStart),endDate:at(total-1)}];}
