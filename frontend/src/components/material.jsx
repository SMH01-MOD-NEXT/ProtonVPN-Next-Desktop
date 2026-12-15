import { AnimatePresence, motion } from 'framer-motion';
import Ripple from './Ripple';
import { animatedContentTransition, crossfadeTransition } from '../theme/motion';
import './material.css';

// Small ports of the Compose Material 3 primitives used across the Android screens.

/** M3 IconButton: circular state layer clipped to its size (40dp unless overridden). */
export function IconButton({ onClick, size = 40, label, disabled = false, className = '', style, children }) {
  return (
    <button
      type="button"
      className={'pn-icon-button pn-clickable pn-button-reset ' + className}
      style={{ width: size, height: size, ...style }}
      onClick={onClick}
      aria-label={label}
      disabled={disabled}
    >
      {children}
      <Ripple disabled={disabled} />
    </button>
  );
}

/** M3 filled Button: labelLarge, 24x8dp content padding, 40dp min height, fully rounded by default. */
export function Button({
  onClick,
  containerColor = 'var(--pn-brand-norm)',
  contentColor = 'var(--pn-on-interaction)',
  radius = 20,
  disabled = false,
  className = '',
  style,
  children,
}) {
  return (
    <button
      type="button"
      className={'pn-filled-button pn-label-large pn-clickable pn-button-reset ' + className}
      style={{ backgroundColor: containerColor, color: contentColor, borderRadius: radius, ...style }}
      onClick={onClick}
      disabled={disabled}
    >
      {children}
      <Ripple disabled={disabled} />
    </button>
  );
}

/** M3 OutlinedButton: transparent container, 1dp border, labelLarge, 24x8dp content padding, 40dp min height. */
export function OutlinedButton({
  onClick,
  borderColor = 'var(--pn-brand-norm)',
  contentColor = 'var(--pn-brand-norm)',
  radius = 20,
  disabled = false,
  className = '',
  style,
  children,
}) {
  return (
    <button
      type="button"
      className={'pn-filled-button pn-outlined-button pn-label-large pn-clickable pn-button-reset ' + className}
      style={{ borderColor, color: contentColor, borderRadius: radius, ...style }}
      onClick={onClick}
      disabled={disabled}
    >
      {children}
      <Ripple disabled={disabled} />
    </button>
  );
}

/** M3 FloatingActionButton: 56dp, 16dp corners, 6dp elevation (8dp while hovered). */
export function FloatingActionButton({
  onClick,
  label,
  containerColor = 'var(--pn-brand-norm)',
  contentColor = 'var(--pn-on-interaction)',
  radius = 16,
  className = '',
  style,
  children,
}) {
  return (
    <button
      type="button"
      aria-label={label}
      className={'pn-fab pn-clickable pn-button-reset ' + className}
      style={{ backgroundColor: containerColor, color: contentColor, borderRadius: radius, ...style }}
      onClick={onClick}
    >
      {children}
      <Ripple />
    </button>
  );
}

/** M3 TextButton: labelLarge text, 12x8dp content padding, 40dp min height, fully rounded. */
export function TextButton({ onClick, color = 'var(--pn-brand-norm)', className = '', style, disabled = false, children }) {
  return (
    <button
      type="button"
      className={'pn-text-button pn-label-large pn-clickable pn-button-reset ' + className}
      style={{ color, ...(disabled ? { opacity: 0.38, pointerEvents: 'none' } : null), ...style }}
      onClick={onClick}
      disabled={disabled}
    >
      {children}
      <Ripple />
    </button>
  );
}

function StackedTransition({ targetState, contentKey, transition, className = '', itemClassName = '', children }) {
  const key = String(contentKey ? contentKey(targetState) : targetState);
  return (
    <div className={'pn-stack ' + className}>
      <AnimatePresence initial={false}>
        <motion.div
          key={key}
          className={'pn-stack__item ' + itemClassName}
          initial={transition.initial}
          animate={transition.animate}
          exit={transition.exit}
        >
          {children(targetState)}
        </motion.div>
      </AnimatePresence>
    </div>
  );
}

/** Compose Crossfade: both states overlap while fading. */
export function Crossfade({ durationMillis = 300, ...props }) {
  return <StackedTransition transition={crossfadeTransition(durationMillis)} {...props} />;
}

/** Compose AnimatedContent with its default fade + scale-in transition. */
export function AnimatedContent(props) {
  return <StackedTransition transition={animatedContentTransition} {...props} />;
}
