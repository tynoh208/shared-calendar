export function createProjectRepository(db) {
  const find=db.prepare(`SELECT p.*,pm.role AS member_role FROM projects p LEFT JOIN project_members pm ON pm.project_id=p.id AND pm.account_ip=? WHERE p.id=?`);
  return {
    listFor(ip,isAdmin) {
      return isAdmin
        ? db.prepare(`SELECT p.*,NULL AS member_role,(SELECT COUNT(*) FROM project_members m WHERE m.project_id=p.id) member_count FROM projects p ORDER BY p.archived,p.updated_at DESC`).all()
        : db.prepare(`SELECT p.*,pm.role AS member_role,(SELECT COUNT(*) FROM project_members m WHERE m.project_id=p.id) member_count FROM projects p JOIN project_members pm ON pm.project_id=p.id WHERE pm.account_ip=? ORDER BY p.archived,p.updated_at DESC`).all(ip);
    },
    find(id,ip) { return find.get(ip,id); },
    create(value,ip) {
      const now=new Date().toISOString();
      const result=db.prepare(`INSERT INTO projects(name,description,status,color,start_date,end_date,created_by_ip,updated_by_ip,created_at,updated_at) VALUES(?,?,?,?,?,?,?,?,?,?)`)
        .run(value.name,value.description,value.status,value.color,value.startDate,value.endDate,ip,ip,now,now);
      const projectId=Number(result.lastInsertRowid);
      const phase=db.prepare(`INSERT INTO project_phases(project_id,name,color,start_date,end_date,sort_order,created_at,updated_at) VALUES(?,?,?,?,?,?,?,?)`),periods=splitDefaultPeriods(value.startDate,value.endDate);
      [['설계','#2563eb'],['계획','#d97706'],['테스트','#059669']].forEach(([name,color],index)=>phase.run(projectId,name,color,periods[index]?.startDate||null,periods[index]?.endDate||null,index,now,now));
      return find.get(ip,projectId);
    },
    update(id,value,ip) {
      db.prepare(`UPDATE projects SET name=?,description=?,status=?,color=?,start_date=?,end_date=?,archived=?,updated_by_ip=?,updated_at=? WHERE id=?`)
        .run(value.name,value.description,value.status,value.color,value.startDate,value.endDate,value.archived?1:0,ip,new Date().toISOString(),id);
      return find.get(ip,id);
    },
    applyDefaultPhaseDates(id,startDate,endDate){const phases=db.prepare('SELECT * FROM project_phases WHERE project_id=? ORDER BY sort_order,id').all(id);if(phases.length!==3||phases.some(row=>row.start_date||row.end_date)||phases.map(row=>row.name).join('|')!=='설계|계획|테스트')return;const periods=splitDefaultPeriods(startDate,endDate),update=db.prepare('UPDATE project_phases SET start_date=?,end_date=?,updated_at=? WHERE id=?');phases.forEach((row,index)=>update.run(periods[index]?.startDate||null,periods[index]?.endDate||null,new Date().toISOString(),row.id));},
    delete(id) {
      db.prepare('DELETE FROM notification_log WHERE event_id IN (SELECT id FROM events WHERE project_id=?)').run(id);
      db.prepare('DELETE FROM events WHERE project_id=?').run(id);
      return db.prepare('DELETE FROM projects WHERE id=?').run(id).changes>0;
    },
    listMembers(id) {
      return db.prepare(`SELECT a.ip,a.display_name,pm.role,pm.added_at FROM project_members pm JOIN ip_accounts a ON a.ip=pm.account_ip WHERE pm.project_id=? ORDER BY CASE pm.role WHEN 'MANAGER' THEN 1 WHEN 'EDITOR' THEN 2 ELSE 3 END,a.display_name`).all(id);
    },
    setMember(id,accountIp,role) {
      db.prepare(`INSERT INTO project_members(project_id,account_ip,role,added_at) VALUES(?,?,?,?) ON CONFLICT(project_id,account_ip) DO UPDATE SET role=excluded.role`)
        .run(id,accountIp,role,new Date().toISOString());
    },
    removeMember(id,accountIp) { return db.prepare('DELETE FROM project_members WHERE project_id=? AND account_ip=?').run(id,accountIp).changes>0; },
    getRole(id,ip) { return db.prepare('SELECT role FROM project_members WHERE project_id=? AND account_ip=?').get(id,ip)?.role||null; },
    addActivity(id,ip,action,detail='') { db.prepare('INSERT INTO project_activity(project_id,actor_ip,action,detail,created_at) VALUES(?,?,?,?,?)').run(id,ip,action,detail,new Date().toISOString()); },
    listActivity(id) { return db.prepare(`SELECT x.*,COALESCE(a.display_name,x.actor_ip) actor_name FROM project_activity x LEFT JOIN ip_accounts a ON a.ip=x.actor_ip WHERE x.project_id=? ORDER BY x.created_at DESC LIMIT 100`).all(id); }
    ,listPhases(id) { return db.prepare('SELECT * FROM project_phases WHERE project_id=? ORDER BY sort_order,id').all(id); }
    ,phaseBelongs(phaseId,projectId) { return Boolean(db.prepare('SELECT 1 FROM project_phases WHERE id=? AND project_id=?').get(phaseId,projectId)); }
    ,memberExists(projectId,accountIp){return Boolean(db.prepare('SELECT 1 FROM project_members WHERE project_id=? AND account_ip=?').get(projectId,accountIp));}
    ,replacePhases(projectId,values) {
      db.exec('BEGIN');
      try{
        const existing=this.listPhases(projectId),keep=new Set(),now=new Date().toISOString();
        const update=db.prepare('UPDATE project_phases SET name=?,color=?,start_date=?,end_date=?,sort_order=?,updated_at=? WHERE id=? AND project_id=?');
        const insert=db.prepare('INSERT INTO project_phases(project_id,name,color,start_date,end_date,sort_order,created_at,updated_at) VALUES(?,?,?,?,?,?,?,?)');
        values.forEach((value,index)=>{if(value.id&&existing.some(row=>row.id===value.id)){update.run(value.name,value.color,value.startDate,value.endDate,index,now,value.id,projectId);keep.add(value.id);}else{keep.add(Number(insert.run(projectId,value.name,value.color,value.startDate,value.endDate,index,now,now).lastInsertRowid));}});
        for(const row of existing)if(!keep.has(row.id)){db.prepare('UPDATE events SET phase_id=NULL WHERE phase_id=?').run(row.id);db.prepare('DELETE FROM project_phases WHERE id=? AND project_id=?').run(row.id,projectId);}
        db.exec('COMMIT');return this.listPhases(projectId);
      }catch(error){db.exec('ROLLBACK');throw error;}
    }
  };
}

function splitDefaultPeriods(startDate,endDate){if(!startDate||!endDate||endDate<startDate)return[];const start=new Date(`${startDate}T00:00:00Z`),end=new Date(`${endDate}T00:00:00Z`),total=Math.floor((end-start)/86400000)+1,at=offset=>new Date(start.getTime()+offset*86400000).toISOString().slice(0,10);const firstEnd=Math.max(0,Math.ceil(total*.4)-1),secondStart=Math.min(total-1,firstEnd+1),secondEnd=Math.max(secondStart,Math.ceil(total*.7)-1),thirdStart=Math.min(total-1,secondEnd+1);return[{startDate:at(0),endDate:at(firstEnd)},{startDate:at(secondStart),endDate:at(secondEnd)},{startDate:at(thirdStart),endDate:at(total-1)}];}
