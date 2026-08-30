import { $ } from '../../core/dom.js';
import { isSystemAdmin, setCurrentAccount } from '../../core/session.js';

export function applyAccount(account){setCurrentAccount(account);$('#user-name').textContent=account.displayName;$('#user-ip').textContent=account.ip;$('#admin-nav').hidden=!isSystemAdmin();}
