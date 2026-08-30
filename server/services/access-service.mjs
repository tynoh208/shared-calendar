import { isLocalhost } from '../client-ip.mjs';

export function createAccessService(accounts) {
  function toDto(row, local = false) {
    if (local) return { ip:'127.0.0.1',displayName:'서버 관리자',canView:true,canCreate:true,canEdit:true,isAdmin:true,isLocal:true };
    return { ip:row.ip,displayName:row.display_name,canView:Boolean(row.can_view),canCreate:Boolean(row.can_create),
      canEdit:Boolean(row.can_edit),isAdmin:Boolean(row.is_admin),isLocal:false,firstSeenAt:row.first_seen_at,lastSeenAt:row.last_seen_at };
  }
  return {
    getAccount(ip) { return isLocalhost(ip) ? toDto(null,true) : toDto(accounts.touch(ip)); },
    listAccounts() { return accounts.listAll().map(row=>toDto(row)); },
    updateAccount(value) { return toDto(accounts.updatePermissions(value)); },
    exists(ip) { return Boolean(accounts.findByIp(ip)); },
    allowed(account, permission) { return account.isLocal || account.isAdmin || Boolean(account[permission]); }
  };
}
