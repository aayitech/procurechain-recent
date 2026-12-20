// Keep the campaign query intact, but only navigate to paths on this site.
export function authReturnPath(value: string | null) {
  if (!value?.startsWith('/') || value.startsWith('//') || /[\\\r\n\t]/.test(value)) return '';
  const url = new URL(value, window.location.origin);
  if (url.origin !== window.location.origin || url.pathname.startsWith('//')) return '';
  return url.pathname + url.search + url.hash;
}

export function isHealthCheck(path: string) {
  return /^\/health-check\/?(?:[?#]|$)/.test(path);
}
