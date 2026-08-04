import { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import CloseRounded from '@mui/icons-material/CloseRounded';
import AdminPanelSettingsRounded from '@mui/icons-material/AdminPanelSettingsRounded';
import ExpandMoreRounded from '@mui/icons-material/ExpandMoreRounded';
import { t } from '../i18n.js';

export default function SudoModal({ isOpen, onResolve, onCancel }) {
  const [password, setPassword] = useState('');
  const inputRef = useRef(null);

  useEffect(() => {
    if (isOpen) {
      setPassword('');
      setTimeout(() => inputRef.current?.focus(), 100);
    }
  }, [isOpen]);

  const handleSubmit = (e) => {
    e.preventDefault();
    if (password) {
      onResolve(password);
    }
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            style={{
              position: 'fixed',
              inset: 0,
              background: 'rgba(0,0,0,0.6)',
              backdropFilter: 'blur(10px)',
              zIndex: 9998
            }}
            onClick={onCancel}
          />
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 20 }}
            style={{
              position: 'fixed',
              top: '50%', left: '50%',
              transform: 'translate(-50%, -50%)',
              width: '90%', maxWidth: '440px',
              background: '#1a1a1c',
              borderRadius: '24px',
              border: '1px solid rgba(255,255,255,0.1)',
              boxShadow: '0 20px 40px rgba(0,0,0,0.5)',
              zIndex: 9999,
              maxHeight: '90vh',
              display: 'flex',
              flexDirection: 'column'
            }}
          >
            <div style={{ padding: '24px', overflowY: 'auto' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                  <div style={{
                    width: '40px', height: '40px', borderRadius: '12px',
                    background: 'rgba(109, 74, 255, 0.1)',
                    display: 'flex', justifyContent: 'center', alignItems: 'center'
                  }}>
                    <AdminPanelSettingsRounded style={{ color: 'var(--brand-color)' }} />
                  </div>
                  <h3 style={{ margin: 0, fontSize: '18px', fontWeight: 'bold' }}>{t('sudo_modal_title')}</h3>
                </div>
                <button
                  onClick={onCancel}
                  aria-label={t('close')}
                  style={{ background: 'none', border: 'none', color: 'white', cursor: 'pointer', padding: '4px' }}
                >
                  <CloseRounded />
                </button>
              </div>

              <p style={{ color: 'var(--text-weak)', fontSize: '14px', margin: '0 auto 22px', lineHeight: '1.5', textAlign: 'center', maxWidth: '340px' }}>
                {t('sudo_modal_desc')}
              </p>

              <form
                onSubmit={handleSubmit}
                style={{ width: '100%', maxWidth: '320px', margin: '0 auto', display: 'flex', flexDirection: 'column', alignItems: 'center' }}
              >
                <input
                  ref={inputRef}
                  type="password"
                  placeholder={t('sudo_modal_password_hint')}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  style={{
                    width: '100%', padding: '14px 16px',
                    background: 'rgba(255,255,255,0.05)',
                    border: '1px solid rgba(255,255,255,0.1)',
                    borderRadius: '12px', color: 'white',
                    fontSize: '16px', marginBottom: '16px',
                    textAlign: 'center',
                    outline: 'none', boxSizing: 'border-box'
                  }}
                />

                <motion.button
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  type="submit"
                  disabled={!password}
                  style={{
                    width: '100%', padding: '14px',
                    background: password ? 'var(--brand-color)' : 'rgba(255,255,255,0.1)',
                    color: password ? 'white' : 'var(--text-weak)',
                    border: 'none', borderRadius: '12px',
                    fontSize: '16px', fontWeight: 'bold',
                    cursor: password ? 'pointer' : 'default',
                    marginBottom: '24px'
                  }}
                >
                  {t('sudo_modal_btn')}
                </motion.button>
              </form>

              <details style={{
                background: 'rgba(0,0,0,0.3)', borderRadius: '12px',
                border: '1px solid rgba(255,255,255,0.1)', overflow: 'hidden'
              }}>
                <summary style={{
                  padding: '14px 16px', cursor: 'pointer', listStyle: 'none',
                  display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                  color: 'var(--text-weak)', fontSize: '13px', fontWeight: 700
                }}>
                  {t('sudo_modal_nixos_title')}
                  <ExpandMoreRounded style={{ fontSize: 20 }} />
                </summary>
                <div style={{ padding: '0 16px 16px' }}>
                  <p style={{ fontSize: '12px', color: 'rgba(255,255,255,0.55)', margin: '0 0 12px', lineHeight: '1.5' }}>
                    {t('sudo_modal_nixos_desc')}
                  </p>
                  <pre className="selectable" style={{
                    margin: 0, padding: '12px', overflowX: 'auto',
                    background: '#111', borderRadius: '8px',
                    color: '#7de2c3', fontSize: '11px', lineHeight: '1.5',
                    whiteSpace: 'pre'
                  }}>{`inputs.pvpn-next.url = "gitlab:SMH01/pvpn-next-cli";

services.pvpn-next = {
  enable = true;
  users = [ "your-user" ];
};`}</pre>
                  <p style={{ fontSize: '11px', color: 'rgba(255,255,255,0.45)', margin: '10px 0 0', lineHeight: '1.45' }}>
                    {t('sudo_modal_nixos_apply')}
                  </p>
                </div>
              </details>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}
