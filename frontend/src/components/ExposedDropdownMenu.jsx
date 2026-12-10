import { useEffect, useRef } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import Ripple from './Ripple';
import './ExposedDropdownMenu.css';

// Port of ExposedDropdownMenuBox with a read-only OutlinedTextField anchor (PrimaryNotEditable) and
// ExposedDropdownMenu: the menu matches the anchor width, opens below it with the M3 menu motion
// (scale 0.8 -> 1 + fade, 120ms in / 75ms out), 8dp vertical padding, 4dp corners, 3dp elevation and
// 48dp DropdownMenuItems with ItemContentPadding (16dp horizontal). Escape and outside clicks dismiss.
const MENU_ENTER = { duration: 0.12, ease: [0, 0, 0.2, 1] };
const MENU_EXIT = { duration: 0.075, ease: [0, 0, 0.2, 1] };

export default function ExposedDropdownMenu({
  value,
  expanded,
  onExpandedChange,
  options,
  onSelect,
  radius = 16,
  focusedBorderColor = 'var(--pn-brand-norm)',
  unfocusedBorderColor = 'var(--pn-shade20)',
  containerColor = 'rgba(var(--pn-background-secondary-rgb), 0.5)',
  menuColor = 'var(--pn-background-secondary)',
  // MenuDefaults.containerColor = surfaceContainer (backgroundSecondary); menuColor is the caller's
  // Modifier.background drawn on top of it, so translucent theme colours stack like on Android.
  surfaceColor = 'var(--pn-background-secondary)',
  label,
}) {
  const rootRef = useRef(null);

  useEffect(() => {
    if (!expanded) return undefined;
    const onPointerDown = (event) => {
      if (!rootRef.current?.contains(event.target)) onExpandedChange(false);
    };
    const onKeyDown = (event) => {
      if (event.key === 'Escape') onExpandedChange(false);
    };
    window.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [expanded, onExpandedChange]);

  return (
    <div ref={rootRef} className="pn-exposed-dropdown">
      <button
        type="button"
        aria-haspopup="listbox"
        aria-expanded={expanded}
        aria-label={label}
        className={'pn-button-reset pn-body-large pn-exposed-dropdown__anchor' + (expanded ? ' pn-exposed-dropdown__anchor--focused' : '')}
        style={{
          borderRadius: radius,
          backgroundColor: containerColor,
          borderColor: expanded ? focusedBorderColor : unfocusedBorderColor,
        }}
        onClick={() => onExpandedChange(!expanded)}
      >
        <span className="pn-exposed-dropdown__value">{value}</span>
        <svg className="pn-exposed-dropdown__icon" viewBox="0 0 24 24" aria-hidden="true">
          <path d="M7 10l5 5 5-5z" fill="currentColor" />
        </svg>
      </button>
      <AnimatePresence>
        {expanded && (
          <motion.div
            role="listbox"
            className="pn-exposed-dropdown__menu"
            style={{ background: 'linear-gradient(' + menuColor + ', ' + menuColor + '), ' + surfaceColor }}
            initial={{ opacity: 0, scaleY: 0.8 }}
            animate={{ opacity: 1, scaleY: 1, transition: MENU_ENTER }}
            exit={{ opacity: 0, scaleY: 0.8, transition: MENU_EXIT }}
          >
            {options.map((option) => (
              <button
                key={option.id}
                type="button"
                role="option"
                aria-selected={option.selected || undefined}
                className="pn-button-reset pn-clickable pn-label-large pn-exposed-dropdown__item"
                onClick={() => onSelect(option.id)}
              >
                <span className="pn-exposed-dropdown__item-text">{option.label}</span>
                <Ripple />
              </button>
            ))}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
