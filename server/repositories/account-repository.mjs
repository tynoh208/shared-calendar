export function createAccountRepository(db) {
  const find = db.prepare('SELECT * FROM ip_accounts WHERE ip=?');
  const list = db.prepare('SELECT * FROM ip_accounts ORDER BY last_seen_at DESC');
  const touch = db.prepare(`INSERT INTO ip_accounts(ip,display_name,first_seen_at,last_seen_at) VALUES(?,?,?,?)
    ON CONFLICT(ip) DO UPDATE SET last_seen_at=excluded.last_seen_at`);
  const update = db.prepare('UPDATE ip_accounts SET display_name=?,can_view=?,can_create=?,can_edit=?,is_admin=? WHERE ip=?');
  return {
    findByIp: ip => find.get(ip),
    listAll: () => list.all(),
    touch(ip) { const now = new Date().toISOString(); touch.run(ip, ip, now, now); return find.get(ip); },
    updatePermissions(value) {
      update.run(value.displayName, value.canView ? 1 : 0, value.canCreate ? 1 : 0, value.canEdit ? 1 : 0, value.isAdmin ? 1 : 0, value.ip);
      return find.get(value.ip);
    }
  };
}
