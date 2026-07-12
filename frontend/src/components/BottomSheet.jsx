import { createPortal } from 'react-dom';
import { X } from 'lucide-react';
import { useEffect } from 'react';

export default function BottomSheet({ isOpen, onClose, title, children }) {
  useEffect(() => {
    if (isOpen && window.setNavVisible) {
      window.setNavVisible(false);
    }
    return () => {
      if (window.setNavVisible) window.setNavVisible(true);
    };
  }, [isOpen]);

  if (!isOpen) return null;

  return createPortal(
    <div style={{
      position: 'fixed',
      top: 0,
      left: 0,
      width: '100vw',
      height: '100vh',
      backgroundColor: 'rgba(0,0,0,0.6)',
      zIndex: 9999, // Ensure it's above everything including NavigationBar
      display: 'flex',
      flexDirection: 'column',
      justifyContent: 'flex-end',
      animation: 'fadeIn 0.2s ease-out'
    }}>
      <div 
        style={{ flex: 1 }} 
        onClick={onClose}
      />
      <div style={{
        width: '100%',
        maxHeight: '80vh',
        backgroundColor: 'var(--bg-surface)',
        borderTopLeftRadius: '24px',
        borderTopRightRadius: '24px',
        padding: '24px',
        display: 'flex',
        flexDirection: 'column',
        animation: 'slideUp 0.3s cubic-bezier(0.2, 0.8, 0.2, 1)',
        boxShadow: '0 -4px 32px rgba(0,0,0,0.3)',
      }}>
        <div style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          marginBottom: '20px'
        }}>
          <h2 style={{ margin: 0, fontSize: '20px', fontWeight: 'bold' }}>{title}</h2>
          <button
            onClick={onClose}
            style={{
              cursor: 'pointer', padding: '8px',
              background: 'rgba(255,255,255,0.05)', borderRadius: '50%',
              border: 'none', display: 'flex', alignItems: 'center'
            }}
          >
            <X size={24} color="var(--text-weak)" />
          </button>
        </div>
        <div style={{ overflowY: 'auto', flex: 1, paddingRight: '4px' }}>
          {children}
        </div>
      </div>
      <style>{`
        @keyframes slideUp {
          from { transform: translateY(100%); }
          to { transform: translateY(0); }
        }
        @keyframes fadeIn {
          from { opacity: 0; }
          to { opacity: 1; }
        }
      `}</style>
    </div>,
    document.body
  );
}
