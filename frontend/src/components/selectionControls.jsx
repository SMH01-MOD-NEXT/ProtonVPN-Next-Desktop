import { useEffect, useRef } from 'react';
import Ripple from './Ripple';
import './selectionControls.css';

// Ports of the Material 3 Switch and RadioButton.
// Both enforce minimumInteractiveComponentSize (48dp) and draw an unbounded 20dp-radius ripple
// (40dp state layer) around the thumb / radio circle.

// The controls consume their own press in Compose, so a clickable parent row must not ripple.
function useConsumePointer(ref) {
  useEffect(() => {
    const node = ref.current;
    if (!node) return undefined;
    const stop = (event) => event.stopPropagation();
    node.addEventListener('pointerdown', stop);
    return () => node.removeEventListener('pointerdown', stop);
  }, [ref]);
}

/**
 * M3 Switch: 52x32 track (fully rounded) with a 2dp border while unchecked. Thumb 16dp unchecked,
 * 24dp checked and 28dp pressed; size and offset animate with TweenSpec(100ms), colours switch
 * immediately like SwitchColors. Defaults use the colours passed by the Android screens and the
 * ProtonNextTheme outline (brandNorm) for the unchecked border.
 */
export function Switch({
  checked,
  onCheckedChange,
  label,
  checkedThumbColor = '#FFFFFF',
  checkedTrackColor = 'var(--pn-brand-norm)',
  uncheckedThumbColor = 'var(--pn-shade60)',
  uncheckedTrackColor = 'var(--pn-shade20)',
  uncheckedBorderColor = 'var(--pn-brand-norm)',
  rippleColor = 'var(--pn-text-norm)',
  className = '',
}) {
  const ref = useRef(null);
  useConsumePointer(ref);
  const vars = {
    '--pn-switch-track': checked ? checkedTrackColor : uncheckedTrackColor,
    '--pn-switch-thumb': checked ? checkedThumbColor : uncheckedThumbColor,
    '--pn-switch-border': checked ? 'transparent' : uncheckedBorderColor,
  };
  return (
    <button
      ref={ref}
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      className={'pn-button-reset pn-switch' + (checked ? ' pn-switch--checked' : '') + (className ? ' ' + className : '')}
      style={vars}
      onClick={(event) => {
        event.stopPropagation();
        onCheckedChange(!checked);
      }}
    >
      <span className="pn-switch__track">
        <span className="pn-switch__anchor">
          <span className="pn-clickable pn-switch__state" style={{ color: rippleColor }}>
            <Ripple />
          </span>
          <span className="pn-switch__thumb" />
        </span>
      </span>
    </button>
  );
}

/**
 * M3 RadioButton: 20dp circle with a 2dp stroke and a 12dp dot when selected
 * (RadioAnimationDuration 100ms). selectedColor defaults to primary, unselectedColor to
 * onSurfaceVariant (textNorm in ProtonNextTheme).
 */
export function RadioButton({
  selected,
  onClick,
  label,
  selectedColor = 'var(--pn-brand-norm)',
  unselectedColor = 'var(--pn-text-norm)',
  className = '',
}) {
  const ref = useRef(null);
  useConsumePointer(ref);
  const color = selected ? selectedColor : unselectedColor;
  if (!onClick) {
    // RadioButton(onClick = null): no minimum touch target and no ripple, the parent row handles input.
    return (
      <span
        role="radio"
        aria-checked={selected}
        aria-label={label}
        className={'pn-radio pn-radio--static' + (selected ? ' pn-radio--selected' : '') + (className ? ' ' + className : '')}
        style={{ color }}
      >
        <span className="pn-radio__ring">
          <span className="pn-radio__dot" />
        </span>
      </span>
    );
  }
  return (
    <button
      ref={ref}
      type="button"
      role="radio"
      aria-checked={selected}
      aria-label={label}
      className={'pn-button-reset pn-radio' + (selected ? ' pn-radio--selected' : '') + (className ? ' ' + className : '')}
      style={{ color }}
      onClick={(event) => {
        event.stopPropagation();
        onClick?.();
      }}
    >
      <span className="pn-clickable pn-radio__state">
        <Ripple />
      </span>
      <span className="pn-radio__ring">
        <span className="pn-radio__dot" />
      </span>
    </button>
  );
}

/**
 * M3 Checkbox with onCheckedChange = null: the parent row handles input, so there is no minimum
 * touch target and no ripple. 18dp box with a 2dp stroke and 2dp corners inside the 2dp default
 * padding; the checked box is filled with checkedColor and carries a checkmark in checkmarkColor.
 * Colour changes animate over 100ms like CheckboxColors.
 */
export function Checkbox({
  checked,
  label,
  checkedColor = 'var(--pn-brand-norm)',
  uncheckedColor = 'var(--pn-text-weak)',
  checkmarkColor = 'var(--pn-text-inverted)',
  className = '',
}) {
  return (
    <span
      role="checkbox"
      aria-checked={checked}
      aria-label={label}
      className={'pn-checkbox' + (checked ? ' pn-checkbox--checked' : '') + (className ? ' ' + className : '')}
      style={{
        '--pn-checkbox-color': checked ? checkedColor : uncheckedColor,
        '--pn-checkbox-mark': checkmarkColor,
      }}
    >
      <span className="pn-checkbox__box">
        <svg className="pn-checkbox__mark" viewBox="0 0 18 18" aria-hidden="true">
          <path d="M3.6 9.4 7.2 13 14.4 5.8" />
        </svg>
      </span>
    </span>
  );
}
