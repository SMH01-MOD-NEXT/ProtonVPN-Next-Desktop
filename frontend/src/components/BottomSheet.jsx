import { createPortal } from 'react-dom';
import { X } from 'lucide-react';
import { useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';

export default function BottomSheet({ isOpen, onClose, title, children }) {
  useEffect(() => {
    if (isOpen && window.setNavVisible) {
      window.setNavVisible(false);
    }
    return () => {
      if (window.setNavVisible) window.setNavVisible(true);
    };
  }, [isOpen]);

  return createPortal(
    <AnimatePresence>
      {isOpen && (
        <div style={{
          position: 'fixed',
          top: 0,
          left: 0,
          width: '100vw',
          height: '100vh',
          zIndex: 9999,
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'flex-end',
          pointerEvents: 'auto' // Reverted to auto to ensure scroll events work
        }}>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            style={{
              position: 'absolute', top: 0, left: 0, right: 0, bottom: 0,
              background: 'rgba(0,0,0,0.65)',
              backdropFilter: 'blur(4px)',
              zIndex: -1
            }}
            onClick={onClose}
          />
          <motion.div
            initial={{ y: '100%' }}
            animate={{ y: 0 }}
            exit={{ y: '100%' }}
            transition={{ type: 'spring', damping: 28, stiffness: 220 }}
            style={{
              width: '100%',
              maxHeight: '88vh',
              backgroundColor: 'rgba(24, 24, 24, 0.98)', // More opaque background
              backdropFilter: 'blur(40px)', // Stronger blur
              WebkitBackdropFilter: 'blur(40px)',
              borderTopLeftRadius: '32px',
              borderTopRightRadius: '32px',
              padding: '24px',
              display: 'flex',
              flexDirection: 'column',
              boxShadow: '0 -12px 64px rgba(0,0,0,0.5)',
              border: '1px solid rgba(255,255,255,0.08)',
              borderBottom: 'none',
              pointerEvents: 'auto'
            }}
          >
            {/* Drag Handle Indicator */}
            <div style={{
                width: '40px', height: '5px', background: 'rgba(255,255,255,0.15)',
                borderRadius: '3px', alignSelf: 'center', marginBottom: '24px'
            }} />

            <div style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              marginBottom: '20px'
            }}>
              <h2 style={{ margin: 0, fontSize: '24px', fontWeight: '800', letterSpacing: '-0.5px' }}>{title}</h2>
              <motion.button
                whileHover={{ scale: 1.1, background: 'rgba(255,255,255,0.1)' }}
                whileTap={{ scale: 0.9 }}
                onClick={onClose}
                style={{
                  cursor: 'pointer', padding: '10px',
                  background: 'rgba(255,255,255,0.05)', borderRadius: '50%',
                  border: 'none', display: 'flex', alignItems: 'center'
                }}
              >
                <X size={24} color="var(--text-color)" />
              </motion.button>
            </div>

            <div
                style={{
                    overflowY: 'auto',
                    flex: 1,
                    paddingRight: '4px',
                    pointerEvents: 'auto', // Explicitly allow interaction
                    WebkitOverflowScrolling: 'touch' // Smooth scroll for touch
                }}
                className="no-scrollbar"
            >
              {children}
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>,
    document.body
  );
}
