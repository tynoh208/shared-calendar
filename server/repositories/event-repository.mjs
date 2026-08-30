export function createEventRepository(db) {
  const select=`SELECT e.*,a.display_name AS created_by_name,ph.name AS phase_name,ph.color AS phase_color FROM events e LEFT JOIN ip_accounts a ON a.ip=e.created_by_ip LEFT JOIN project_phases ph ON ph.id=e.phase_id`;
  const find = db.prepare(`${select} WHERE e.id=?`);
  return {
    listFor(ip,isAdmin,projectId=null) {
      if(isAdmin) return projectId
        ? db.prepare(`${select} WHERE e.scope='PROJECT' AND e.project_id=? ORDER BY e.start_at`).all(projectId)
        : db.prepare(`${select} WHERE e.scope!='PRIVATE' OR e.created_by_ip=? ORDER BY e.start_at`).all(ip);
      return projectId
        ? db.prepare(`${select} JOIN project_members m ON m.project_id=e.project_id WHERE e.scope='PROJECT' AND m.account_ip=? AND e.project_id=? ORDER BY e.start_at`).all(ip,projectId)
        : db.prepare(`${select} LEFT JOIN project_members m ON m.project_id=e.project_id AND m.account_ip=? WHERE e.scope='PUBLIC' OR (e.scope='PRIVATE' AND e.created_by_ip=?) OR (e.scope='PROJECT' AND m.account_ip IS NOT NULL) ORDER BY e.start_at`).all(ip,ip);
    },
    find: id => find.get(id),
    create(value, ip) {
      const now = new Date().toISOString();
      const result = db.prepare(`INSERT INTO events(title,description,location,start_at,end_at,all_day,color,alarm_at,created_at,updated_at,created_by_ip,updated_by_ip,project_id,phase_id,scope)
        VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`).run(value.title,value.description,value.location,value.start,value.end,value.allDay,value.color,value.alarmAt,now,now,ip,ip,value.projectId,value.phaseId,value.scope);
      return find.get(result.lastInsertRowid);
    },
    update(id, value, ip) {
      db.prepare(`UPDATE events SET title=?,description=?,location=?,start_at=?,end_at=?,all_day=?,color=?,alarm_at=?,updated_at=?,updated_by_ip=?,project_id=?,phase_id=?,scope=? WHERE id=?`)
        .run(value.title,value.description,value.location,value.start,value.end,value.allDay,value.color,value.alarmAt,new Date().toISOString(),ip,value.projectId,value.phaseId,value.scope,id);
      db.prepare('DELETE FROM notification_log WHERE event_id=?').run(id);
      return find.get(id);
    },
    delete(id) { return db.prepare('DELETE FROM events WHERE id=?').run(id).changes > 0; },
    due(now) {
      return db.prepare(`SELECT e.*,a.display_name AS created_by_name FROM events e LEFT JOIN ip_accounts a ON a.ip=e.created_by_ip LEFT JOIN notification_log n ON n.event_id=e.id AND n.alarm_at=e.alarm_at
        WHERE e.alarm_at IS NOT NULL AND e.alarm_at<=? AND n.event_id IS NULL`).all(now);
    },
    markNotified(id, alarmAt, firedAt) {
      db.prepare('INSERT OR IGNORE INTO notification_log(event_id,alarm_at,fired_at) VALUES(?,?,?)').run(id,alarmAt,firedAt);
    }
  };
}
