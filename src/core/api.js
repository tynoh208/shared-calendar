export async function request(url, options = {}) {
  const response = await fetch(url, { ...options, headers: { 'Content-Type': 'application/json', ...(options.headers || {}) } });
  if (!response.ok) { const error = await response.json().catch(() => ({})); throw new Error(error.message || '요청을 처리하지 못했습니다.'); }
  return response.status === 204 ? null : response.json();
}
