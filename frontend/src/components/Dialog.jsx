import { useEffect, useId, useRef } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'framer-motion';
import './Dialog.css';

// Port of androidx.compose.ui.window.Dialog with the default DialogProperties:
// - dismissOnBackPress (Escape) and dismissOnClickOutside;
// - usePlatformDefaultWidth: the platform dialog window keeps side insets, approximated as 24dp
//   on each side and capped at 560dp on wide windows;
// - window dim 0.6 (backgroundDimAmount of the Material themes);
// - the platform dialog window animation: scale 0.9 -> 1 with a fade over 200ms
//   (decelerate on enter, accelerate on exit).
const ENTER_SCALE = { duration: 0.2, ease: [0.23, 1, 0.32, 1] };
const ENTER_FADE = { duration: 0.2, ease: [0.215, 0.61, 0.355, 1] };
const EXIT_SCALE = { duration: 0.2, ease: [0.755, 0.05, 0.855, 0.06] };
const EXIT_FADE = { duration: 0.2, ease: [0.55, 0.055, 0.675, 0.19] };

// Only the top-most dialog reacts to Escape, like the back press on Android.
const openDialogs = [];

export default function Dialog({ isOpen, onDismissRequest, ariaLabel, className = '', children }) {
  const id = useId();
  const windowRef = useRef(null);
  const dismissRef = useRef(onDismissRequest);

  useEffect(() => {
    dismissRef.current = onDismissRequest;
  }, [onDismissRequest]);

  useEffect(() => {
    if (!isOpen) return undefined;
    openDialogs.push(id);
    const onKeyDown = (event) => {
      if (event.key !== 'Escape' || openDialogs[openDialogs.length - 1] !== id) return;
      event.stopPropagation();
      dismissRef.current?.();
    };
    window.addEventListener('keydown', onKeyDown);
    windowRef.current?.focus({ preventScroll: true });
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      const index = openDialogs.lastIndexOf(id);
      if (index >= 0) openDialogs.splice(index, 1);
    };
  }, [isOpen, id]);

  return createPortal(
    <AnimatePresence>
      {isOpen && (
        <motion.div key="pn-dialog" className="pn-dialog-root" initial={false} exit={{ opacity: 1 }}>
          <motion.div
            className="pn-dialog-scrim"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1, transition: ENTER_FADE }}
            exit={{ opacity: 0, transition: EXIT_FADE }}
            onClick={() => dismissRef.current?.()}
          />
          <div className="pn-dialog-frame">
            <motion.div
              ref={windowRef}
              role="dialog"
              aria-modal="true"
              aria-label={ariaLabel}
              tabIndex={-1}
              className={'pn-dialog-window' + (className ? ' ' + className : '')}
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1, transition: { scale: ENTER_SCALE, opacity: ENTER_FADE } }}
              exit={{ opacity: 0, scale: 0.9, transition: { scale: EXIT_SCALE, opacity: EXIT_FADE } }}
            >
              {children}
            </motion.div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body,
  );
}
