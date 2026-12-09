import ProtonIcon from './icons/ProtonIcon';
import { t } from '../i18n.js';
import { ServerLoadDisplayMode, loadColor, loadPercent } from '../utils/serverLoad';
import './LoadIndicator.css';

// Port of LoadIndicator from ServerComponents.kt: a 16dp Earth icon and the "<load>%" label
// (labelMedium, bold), both tinted by the load level.
export function LoadIndicator({ load, displayMode = ServerLoadDisplayMode.ALL }) {
  if (displayMode === ServerLoadDisplayMode.HIDDEN || displayMode === ServerLoadDisplayMode.LINE) return null;
  const value = loadPercent(load);
  const color = loadColor(value);
  return (
    <span className="pn-load-indicator" style={{ color }}>
      <ProtonIcon name="Earth" size={16} color={color} />
      <span className="pn-label-medium pn-load-indicator__text">{t('location_load', value)}</span>
    </span>
  );
}

// Port of LoadProgressBar: ExpressiveLinearProgressIndicator (LinearWavyProgressIndicator with
// 4dp round strokes) forced to a 4dp height, which leaves no room for the wave, so it draws flat:
// the active pill, the 4dp track gap, the track at 10% alpha and the 4dp stop indicator at the end.
// The Android bar is not animated; progress is read directly.
export function LoadProgressBar({ load, displayMode = ServerLoadDisplayMode.ALL }) {
  if (displayMode === ServerLoadDisplayMode.HIDDEN || displayMode === ServerLoadDisplayMode.PERCENT) return null;
  const value = loadPercent(load);
  const progress = value / 100;
  return (
    <span
      className="pn-load-bar"
      role="progressbar"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={value}
      style={{ color: loadColor(value), '--pn-load-progress': progress }}
    >
      {progress > 0 && <span className="pn-load-bar__active" />}
      {progress < 1 && <span className={'pn-load-bar__track' + (progress > 0 ? ' pn-load-bar__track--gap' : '')} />}
      <span className="pn-load-bar__stop" />
    </span>
  );
}
