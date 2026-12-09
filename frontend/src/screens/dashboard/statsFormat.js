// Port of formatStatBytes / formatStatDuration from StatsModels.kt.
// Kotlin's "%.1f" follows the default locale, so the decimal separator is localised the same way.
const BYTE_UNITS = ['KB', 'MB', 'GB', 'TB', 'PB'];

function formatOneDecimal(value) {
  return new Intl.NumberFormat(navigator.language, {
    minimumFractionDigits: 1,
    maximumFractionDigits: 1,
    useGrouping: false,
  }).format(value);
}

export function formatStatBytes(bytes) {
  const value = Math.max(0, Number(bytes) || 0);
  if (value < 1024) return Math.trunc(value) + ' B';
  const exponent = Math.min(Math.floor(Math.log(value) / Math.log(1024)), BYTE_UNITS.length);
  return formatOneDecimal(value / Math.pow(1024, exponent)) + ' ' + BYTE_UNITS[exponent - 1];
}

export function formatStatDuration(totalSeconds) {
  const seconds = Math.max(0, Math.trunc(Number(totalSeconds) || 0));
  if (seconds < 60) return seconds + 's';
  const days = Math.floor(seconds / 86400);
  const hours = Math.floor((seconds % 86400) / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  if (days > 0) return days + 'd ' + hours + 'h';
  if (hours > 0) return hours + 'h ' + minutes + 'm';
  return minutes + 'm';
}

/** String keys of the three stats slides (traffic, analytics, usage), in Android order. */
export const STATS_SLIDE_TITLES = ['stats_title_traffic', 'stats_title_analytics', 'stats_title_usage'];
export const STATS_SLIDE_COUNT = STATS_SLIDE_TITLES.length;
