import { useLayoutEffect, useRef, useState } from 'react';
import './Slider.css';

// Port of the Material3 1.5 Slider (horizontal, LTR): a 16dp track with 8dp outer and 2dp inside corners,
// a 4x44dp bar handle that halves its width while pressed or dragged, a 6dp gap on both sides of the handle,
// a 4dp stop indicator at the end of the track and 4dp tick dots when steps > 0. With steps the handle of an
// inner step is inset by the track corner radius, exactly like SliderImpl's layout. Default colours follow
// ProtonNextTheme's colour scheme (primary = brandNorm, secondaryContainer = backgroundSecondary).

const THUMB_WIDTH = 4;
const CORNER = 8;
const GAP = 6;
const TICK = 4;

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

export default function Slider({
  value,
  min = 0,
  max = 1,
  steps = 0,
  onValueChange,
  onValueChangeFinished,
  label,
  enabled = true,
  thumbColor = 'var(--pn-brand-norm)',
  activeTrackColor = 'var(--pn-brand-norm)',
  inactiveTrackColor = 'var(--pn-background-secondary)',
  activeTickColor = 'var(--pn-background-secondary)',
  inactiveTickColor = 'var(--pn-brand-norm)',
  className = '',
}) {
  const ref = useRef(null);
  const dragging = useRef(false);
  const lastValue = useRef(null);
  const [width, setWidth] = useState(0);
  const [pressed, setPressed] = useState(false);

  useLayoutEffect(() => {
    const node = ref.current;
    if (!node) return undefined;
    const update = () => setWidth(node.getBoundingClientRect().width);
    update();
    const observer = new ResizeObserver(update);
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  const range = max - min;
  const fraction = range > 0 ? clamp((value - min) / range, 0, 1) : 0;
  const trackWidth = Math.max(0, width - THUMB_WIDTH);
  const onEdgeStep = fraction === 0 || fraction === 1;
  const valueEnd = steps > 0 && !onEdgeStep
    ? Math.round((trackWidth - CORNER * 2) * fraction) + CORNER
    : Math.round(trackWidth * fraction);
  // SliderDefaults.Thumb: thumbSize.copy(width = thumbSize.width / 2) while interactions are active.
  const thumbWidth = pressed ? THUMB_WIDTH / 2 : THUMB_WIDTH;
  const endGap = thumbWidth / 2 + GAP;
  const activeEnd = valueEnd - endGap;
  const inactiveStart = valueEnd + endGap;
  const stopX = trackWidth - CORNER;

  const ticks = [];
  const tickCount = steps > 0 ? steps + 2 : 0;
  // The last tick is skipped because the stop indicator is drawn there.
  for (let index = 0; index < tickCount - 1; index++) {
    const center = CORNER + (trackWidth - CORNER * 2) * (index / (tickCount - 1));
    if (center >= activeEnd && center <= inactiveStart) continue;
    ticks.push(
      <span
        key={index}
        className="pn-slider__dot"
        style={{ left: center - TICK / 2, background: center < valueEnd ? activeTickColor : inactiveTickColor }}
      />
    );
  }

  const valueFromX = (clientX) => {
    const box = ref.current.getBoundingClientRect();
    const raw = clamp((clientX - box.left - THUMB_WIDTH / 2) / Math.max(1, box.width - THUMB_WIDTH), 0, 1);
    const snapped = steps > 0 ? Math.round(raw * (steps + 1)) / (steps + 1) : raw;
    return min + snapped * range;
  };

  const emit = (next) => {
    lastValue.current = next;
    if (next !== value) onValueChange?.(next);
  };

  const onPointerDown = (event) => {
    if (!enabled || event.button !== 0) return;
    event.preventDefault();
    ref.current.setPointerCapture?.(event.pointerId);
    ref.current.focus({ preventScroll: true });
    dragging.current = true;
    setPressed(true);
    emit(valueFromX(event.clientX));
  };

  const onPointerMove = (event) => {
    if (dragging.current) emit(valueFromX(event.clientX));
  };

  const finish = () => {
    if (!dragging.current) return;
    dragging.current = false;
    setPressed(false);
    onValueChangeFinished?.(lastValue.current ?? value);
  };

  const onKeyDown = (event) => {
    if (!enabled) return;
    const stepSize = steps > 0 ? range / (steps + 1) : range / 100;
    let next = null;
    if (event.key === 'ArrowRight' || event.key === 'ArrowUp') next = value + stepSize;
    else if (event.key === 'ArrowLeft' || event.key === 'ArrowDown') next = value - stepSize;
    else if (event.key === 'Home') next = min;
    else if (event.key === 'End') next = max;
    if (next === null) return;
    event.preventDefault();
    next = clamp(next, min, max);
    if (next !== value) {
      onValueChange?.(next);
      onValueChangeFinished?.(next);
    }
  };

  return (
    <div
      ref={ref}
      role="slider"
      tabIndex={enabled ? 0 : -1}
      aria-label={label}
      aria-valuemin={min}
      aria-valuemax={max}
      aria-valuenow={value}
      aria-disabled={enabled ? undefined : true}
      className={'pn-slider' + (pressed ? ' pn-slider--pressed' : '') + (className ? ' ' + className : '')}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={finish}
      onPointerCancel={finish}
      onLostPointerCapture={finish}
      onKeyDown={onKeyDown}
    >
      {width > 0 && (
        <>
          <span className="pn-slider__track">
            {activeEnd > 0 && (
              <span
                className="pn-slider__segment pn-slider__segment--active"
                style={{ left: 0, width: activeEnd, background: activeTrackColor }}
              />
            )}
            {inactiveStart < trackWidth && (
              <span
                className="pn-slider__segment pn-slider__segment--inactive"
                style={{ left: inactiveStart, width: trackWidth - inactiveStart, background: inactiveTrackColor }}
              />
            )}
            {ticks}
            {stopX > inactiveStart && (
              <span className="pn-slider__dot pn-slider__stop" style={{ left: stopX - TICK / 2, background: activeTrackColor }} />
            )}
          </span>
          <span
            className="pn-slider__thumb"
            style={{ left: THUMB_WIDTH / 2 + valueEnd - thumbWidth / 2, width: thumbWidth, background: thumbColor }}
          />
        </>
      )}
    </div>
  );
}
