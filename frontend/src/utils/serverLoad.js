// Load helpers shared by LoadIndicator and LoadProgressBar (ServerComponents.kt).

/** ServerLoadDisplayMode from the Android settings, stored by the CLI as `server_load_display_mode`. */
export const ServerLoadDisplayMode = Object.freeze({
  ALL: 'ALL',
  PERCENT: 'PERCENT',
  LINE: 'LINE',
  HIDDEN: 'HIDDEN',
});

/** Maps the stored setting ("all" | "line" | "percent" | "hidden") to a display mode; anything else is ALL. */
export function toLoadDisplayMode(value) {
  const key = String(value ?? '').toUpperCase();
  return Object.hasOwn(ServerLoadDisplayMode, key) ? ServerLoadDisplayMode[key] : ServerLoadDisplayMode.ALL;
}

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
