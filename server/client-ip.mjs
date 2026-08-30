export function getClientIp(req) {
  let ip = req.socket.remoteAddress || 'unknown';
  if (ip.startsWith('::ffff:')) ip = ip.slice(7);
  return ip === '::1' ? '127.0.0.1' : ip;
}

export function isLocalhost(ip) {
  return ip === '127.0.0.1';
}
