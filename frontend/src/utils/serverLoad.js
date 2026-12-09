// Load helpers shared by LoadIndicator and LoadProgressBar (ServerComponents.kt).

/** ServerLoadDisplayMode from the Android settings. The desktop backend has no such setting, so ALL is used. */
export const ServerLoadDisplayMode = Object.freeze({
  ALL: 'ALL',
  PERCENT: 'PERCENT',
  LINE: 'LINE',
  HIDDEN: 'HIDDEN',
});

/** Load colour thresholds from LoadIndicator: < 40 success, < 70 warning, otherwise error. */
export function loadColor(load) {
  if (load < 40) return 'var(--pn-notification-success)';
  if (load < 70) return 'var(--pn-notification-warning)';
  return 'var(--pn-notification-error)';
}

/** Server load as the integer percentage the Android models carry. */
export function loadPercent(load) {
  const value = Math.round(Number(load) || 0);
  return Math.min(Math.max(value, 0), 100);
}

/** Integer average load of a server list, like List<Int>.average().toInt(). */
export function averageLoad(servers) {
  if (!servers || servers.length === 0) return 0;
  const sum = servers.reduce((total, server) => total + loadPercent(server.load), 0);
  return Math.trunc(sum / servers.length);
}

/** Server with the lowest load (minByOrNull { it.averageLoad }), or null for an empty list. */
export function fastestServer(servers) {
  if (!servers || servers.length === 0) return null;
  return servers.reduce((best, server) => (loadPercent(server.load) < loadPercent(best.load) ? server : best));
}
