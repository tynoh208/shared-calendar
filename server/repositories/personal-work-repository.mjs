export function createPersonalWorkRepository(db){
  const note=db.prepare('SELECT content,updated_at FROM task_private_notes WHERE task_id=? AND account_ip=?');
  const logs=db.prepare('SELECT id,work_date,content,created_at,updated_at FROM task_work_logs WHERE task_id=? AND account_ip=? ORDER BY work_date DESC,id DESC');
  return{
    get(taskId,ip){const saved=note.get(taskId,ip);return{note:saved?.content||'',noteUpdatedAt:saved?.updated_at||null,logs:logs.all(taskId,ip).map(row=>({id:row.id,workDate:row.work_date,content:row.content,createdAt:row.created_at,updatedAt:row.updated_at}))};},
    saveNote(taskId,ip,content){const now=new Date().toISOString();db.prepare(`INSERT INTO task_private_notes(task_id,account_ip,content,updated_at) VALUES(?,?,?,?) ON CONFLICT(task_id,account_ip) DO UPDATE SET content=excluded.content,updated_at=excluded.updated_at`).run(taskId,ip,content,now);return this.get(taskId,ip);},
    addLog(taskId,ip,workDate,content){const now=new Date().toISOString();db.prepare('INSERT INTO task_work_logs(task_id,account_ip,work_date,content,created_at,updated_at) VALUES(?,?,?,?,?,?)').run(taskId,ip,workDate,content,now,now);return this.get(taskId,ip);}
  };
}
