import { useEffect } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion, useDragControls } from 'framer-motion';
import { tween } from '../theme/motion';
import './ModalBottomSheet.css';

// Port of Material 3 ModalBottomSheet as configured by the Android app: ExtraLarge top corners
// (28dp), 640dp max width, BottomSheetDefaults.DragHandle (32x4dp with 22dp vertical padding).
// Sheet and scrim animate with tween(300) FastOutSlowIn. Dragging the handle further than the 56dp
// positional threshold, or flinging faster than 125dp/s, dismisses the sheet like SheetState does.
// The sheet is a popup above the whole window, so the navigation bar stays underneath the scrim.
const SHEET_ANIMATION = tween(300);
const POSITIONAL_THRESHOLD = 56;
const VELOCITY_THRESHOLD = 125;

export default function ModalBottomSheet({
  isOpen,
  onDismissRequest,
  containerColor = 'var(--pn-background-secondary)',
  scrimColor = 'rgba(0, 0, 0, 0.32)',
  dragHandleColor = 'var(--pn-icon-weak)',
  ariaLabel,
  children,
}) {
  const dragControls = useDragControls();

  useEffect(() => {
    if (!isOpen) return undefined;
    const onKeyDown = (event) => {
      if (event.key === 'Escape') onDismissRequest();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onDismissRequest]);

  return createPortal(
    <AnimatePresence>
      {isOpen && (
        <motion.div key="pn-sheet" className="pn-sheet-root" initial={false} exit={{ opacity: 1 }}>
          <motion.div
            className="pn-sheet-scrim"
            style={{ background: scrimColor }}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={SHEET_ANIMATION}
            onClick={onDismissRequest}
          />
          <motion.div
            className="pn-sheet"
            role="dialog"
            aria-modal="true"
            aria-label={ariaLabel}
            style={{ background: containerColor }}
            initial={{ y: '100%' }}
            animate={{ y: 0 }}
            exit={{ y: '100%' }}
            transition={SHEET_ANIMATION}
            drag="y"
            dragListener={false}
            dragControls={dragControls}
            dragConstraints={{ top: 0, bottom: 0 }}
            dragElastic={{ top: 0, bottom: 1 }}
            dragMomentum={false}
            onDragEnd={(_, info) => {
              if (info.offset.y > POSITIONAL_THRESHOLD || info.velocity.y > VELOCITY_THRESHOLD) onDismissRequest();
            }}
          >
            <div className="pn-sheet__handle-area" onPointerDown={(event) => dragControls.start(event)}>
              <span className="pn-sheet__handle" style={{ background: dragHandleColor }} />
            </div>
            <div className="pn-sheet__content">{children}</div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body,
  );
}
