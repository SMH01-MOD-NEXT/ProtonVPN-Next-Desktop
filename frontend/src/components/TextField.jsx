import { useId, useState } from 'react';
import './TextField.css';

// Ports of SmoothOutlinedTextField and SmoothTextField (SmoothTextField.kt). Both wrap the M3
// OutlinedTextField / TextField and only keep the caret stable while the external value is synced,
// which a controlled DOM input already does. Shared M3 behaviour ported here:
// - min height 56dp, 16dp horizontal padding, bodyLarge input text, cursor in the primary colour;
// - the label animates its position and colour over TextFieldAnimationDuration (150ms, FastOutSlowIn);
// - the placeholder is only shown while the field is empty and the label is floating (or absent).

function fieldClasses(base, focused, floating, labelled, className) {
  const classes = [base];
  if (focused) classes.push(base + '--focused');
  if (floating) classes.push(base + '--floating');
  if (labelled) classes.push(base + '--labelled');
  if (className) classes.push(className);
  return classes.join(' ');
}

/**
 * M3 OutlinedTextField. The resting label (bodyLarge) floats onto the outline as bodySmall and the
 * outline opens a notch with 4dp padding around it. Outline: 1dp unfocused, 2dp focused.
 * Defaults follow OutlinedTextFieldDefaults with the ProtonNextTheme colour scheme
 * (primary and outline = brandNorm, onSurface and onSurfaceVariant = textNorm).
 */
export function OutlinedTextField({
  value,
  onValueChange,
  label,
  placeholder,
  radius = 4,
  focusedBorderColor = 'var(--pn-brand-norm)',
  unfocusedBorderColor = 'var(--pn-brand-norm)',
  focusedLabelColor = 'var(--pn-brand-norm)',
  unfocusedLabelColor = 'var(--pn-text-norm)',
  textColor = 'var(--pn-text-norm)',
  placeholderColor = 'var(--pn-text-norm)',
  cursorColor = 'var(--pn-brand-norm)',
  inputMode,
  type = 'text',
  autoFocus = false,
  disabled = false,
  leadingIcon,
  trailingIcon,
  onDone,
  disabledBorderColor = 'rgba(var(--pn-text-norm-rgb), 0.12)',
  disabledTextColor = 'rgba(var(--pn-text-norm-rgb), 0.38)',
  className = '',
  style,
}) {
  const id = useId();
  const [focused, setFocused] = useState(false);
  const empty = !value;
  const floating = focused || !empty;
  let borderColor = focused ? focusedBorderColor : unfocusedBorderColor;
  if (disabled) borderColor = disabledBorderColor;
  const vars = {
    '--pn-field-radius': radius + 'px',
    '--pn-field-border': borderColor,
    '--pn-field-label': focused ? focusedLabelColor : unfocusedLabelColor,
    '--pn-field-text': disabled ? disabledTextColor : textColor,
    '--pn-field-placeholder': placeholderColor,
    '--pn-field-cursor': cursorColor,
    ...style,
  };
  return (
    <div
      className={fieldClasses('pn-outlined-field', focused, floating, Boolean(label), className)
        + (leadingIcon ? ' pn-outlined-field--leading' : '')
        + (trailingIcon ? ' pn-outlined-field--trailing' : '')}
      style={vars}
    >
      {leadingIcon && <span className="pn-outlined-field__leading">{leadingIcon}</span>}
      <input
        id={id}
        type={type}
        className="pn-body-large pn-outlined-field__input"
        value={value ?? ''}
        onChange={(event) => onValueChange(event.target.value)}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        placeholder={placeholder && (floating || !label) ? placeholder : undefined}
        inputMode={inputMode}
        autoFocus={autoFocus}
        disabled={disabled}
        onKeyDown={onDone ? (event) => {
          if (event.key === 'Enter') {
            event.preventDefault();
            onDone();
          }
        } : undefined}
        spellCheck={false}
        autoComplete="off"
      />
      {trailingIcon && <span className="pn-outlined-field__trailing">{trailingIcon}</span>}
      {label && <label htmlFor={id} className="pn-body-large pn-outlined-field__label">{label}</label>}
      <fieldset aria-hidden="true" className="pn-outlined-field__outline">
        <legend className="pn-outlined-field__notch">{label && <span>{label}</span>}</legend>
      </fieldset>
    </div>
  );
}

/**
 * M3 (filled) TextField as used by EditParamField: transparent container and a bottom indicator line
 * (1dp unfocused, 2dp focused). The label keeps the caller's explicit style (labelMedium by default),
 * so only its position and colour animate: centred while resting, 8dp from the top when floating.
 */
export function TextField({
  value,
  onValueChange,
  label,
  labelClassName = 'pn-label-medium',
  focusedIndicatorColor = 'var(--pn-brand-norm)',
  unfocusedIndicatorColor = 'var(--pn-shade20)',
  focusedLabelColor = 'var(--pn-brand-norm)',
  unfocusedLabelColor = 'var(--pn-text-weak)',
  textColor = 'var(--pn-text-norm)',
  cursorColor = 'var(--pn-brand-norm)',
  inputMode,
  type = 'text',
  className = '',
  style,
}) {
  const id = useId();
  const [focused, setFocused] = useState(false);
  const floating = focused || Boolean(value) || value === 0;
  const vars = {
    '--pn-field-indicator': focused ? focusedIndicatorColor : unfocusedIndicatorColor,
    '--pn-field-label': focused ? focusedLabelColor : unfocusedLabelColor,
    '--pn-field-text': textColor,
    '--pn-field-cursor': cursorColor,
    ...style,
  };
  return (
    <div className={fieldClasses('pn-filled-field', focused, floating, Boolean(label), className)} style={vars}>
      <input
        id={id}
        type={type}
        className="pn-body-large pn-filled-field__input"
        value={value ?? ''}
        onChange={(event) => onValueChange(event.target.value)}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        inputMode={inputMode}
        spellCheck={false}
        autoComplete="off"
      />
      {label && <label htmlFor={id} className={labelClassName + ' pn-filled-field__label'}>{label}</label>}
    </div>
  );
}

/**
 * M3 TextField as used with a placeholder and hidden indicators (the split tunneling search and input rows):
 * 56dp, filled container clipped to the caller's corner radius, 16dp padding, an optional 24dp leading icon
 * (text then starts at 52dp) and Enter mapped to ImeAction.Done.
 */
export function FilledTextField({
  value,
  onValueChange,
  placeholder,
  leadingIcon,
  onDone,
  label,
  containerColor = 'rgba(var(--pn-background-secondary-rgb), 0.5)',
  textColor = 'var(--pn-text-norm)',
  placeholderColor = 'var(--pn-text-weak)',
  cursorColor = 'var(--pn-brand-norm)',
  radius = 12,
  inputMode,
  className = '',
}) {
  const vars = {
    '--pn-field-text': textColor,
    '--pn-field-placeholder': placeholderColor,
    '--pn-field-cursor': cursorColor,
    borderRadius: radius,
    backgroundColor: containerColor,
  };
  return (
    <div className={'pn-contained-field' + (leadingIcon ? ' pn-contained-field--leading' : '') + (className ? ' ' + className : '')} style={vars}>
      {leadingIcon && <span className="pn-contained-field__leading">{leadingIcon}</span>}
      <input
        type="text"
        className="pn-body-large pn-contained-field__input"
        value={value ?? ''}
        onChange={(event) => onValueChange(event.target.value)}
        onKeyDown={(event) => {
          if (event.key === 'Enter' && onDone) {
            event.preventDefault();
            onDone();
          }
        }}
        placeholder={placeholder}
        aria-label={label ?? placeholder}
        inputMode={inputMode}
        spellCheck={false}
        autoComplete="off"
      />
    </div>
  );
}
