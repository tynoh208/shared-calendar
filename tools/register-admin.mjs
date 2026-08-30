import { DatabaseSync } from 'node:sqlite';
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createInterface } from 'node:readline/promises';
import { argv, stdin, stdout } from 'node:process';

const root=fileURLToPath(new URL('..',import.meta.url));
const databaseFile=join(root,'data','calendar.db');
if(!existsSync(databaseFile)){console.error('data\\calendar.db 파일을 찾을 수 없습니다. 서버를 한 번 실행한 뒤 다시 시도하세요.');process.exit(1);}

console.log('\n=== TEAM WORK 시스템 관리자 등록 ===');
console.log('IP 관리 화면의 승인 대기 화면에 표시된 IP를 입력하세요.\n');
let ip=String(argv[2]||'').trim(),displayName=String(argv.slice(3).join(' ')||'').trim();
if(!ip){const terminal=createInterface({input:stdin,output:stdout});ip=(await terminal.question('관리자로 등록할 IP: ')).trim();displayName=(await terminal.question('표시 이름: ')).trim()||ip;terminal.close();}
if(!displayName)displayName=ip;

if(!ip||ip.length>64||!/^[0-9a-fA-F:.]+$/.test(ip)){console.error('올바른 IPv4 또는 IPv6 주소를 입력하세요.');process.exit(1);}
const db=new DatabaseSync(databaseFile);
try{
  const now=new Date().toISOString();
  db.prepare(`INSERT INTO ip_accounts(ip,display_name,can_view,can_create,can_edit,is_admin,first_seen_at,last_seen_at)
    VALUES(?,?,0,0,0,1,?,?)
    ON CONFLICT(ip) DO UPDATE SET display_name=excluded.display_name,is_admin=1,last_seen_at=excluded.last_seen_at`)
    .run(ip,displayName,now,now);
  console.log(`\n등록 완료: ${displayName} (${ip}) → 시스템 관리자`);
  console.log('서버를 다시 실행하고 해당 PC의 브라우저를 새로고침하세요.');
} finally { db.close(); }
