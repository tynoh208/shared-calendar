import { existsSync, readFileSync } from 'node:fs';
import { extname, join, normalize } from 'node:path';
import { mimeTypes, publicDir } from './config.mjs';

export function sendJson(res, status, value) {
  res.writeHead(status, { 'Content-Type': mimeTypes['.json'], 'Cache-Control': 'no-store' });
  res.end(JSON.stringify(value));
}

export async function readJson(req) {
  let raw = '';
  for await (const chunk of req) {
    raw += chunk;
    if (raw.length > 1_000_000) throw new Error('요청이 너무 큽니다.');
  }
  try { return JSON.parse(raw || '{}'); }
  catch { throw new Error('잘못된 JSON 요청입니다.'); }
}

export function serveStatic(res, pathname) {
  const requested = pathname === '/' ? '/index.html' : decodeURIComponent(pathname);
  const file = normalize(join(publicDir, requested));
  if (!file.startsWith(publicDir) || !existsSync(file)) {
    sendJson(res, 404, { message: '페이지를 찾을 수 없습니다.' });
    return;
  }
  const extension = extname(file);
  res.writeHead(200, {
    'Content-Type': mimeTypes[extension] || 'application/octet-stream',
    'Cache-Control': ['.html','.js','.css'].includes(extension) ? 'no-cache' : 'public, max-age=86400'
  });
  res.end(readFileSync(file));
}
