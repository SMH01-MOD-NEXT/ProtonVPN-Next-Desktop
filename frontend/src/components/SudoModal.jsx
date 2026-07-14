import { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import CloseRounded from '@mui/icons-material/CloseRounded';
import AdminPanelSettingsRounded from '@mui/icons-material/AdminPanelSettingsRounded';
import ContentCopyRounded from '@mui/icons-material/ContentCopyRounded';
import CheckRounded from '@mui/icons-material/CheckRounded';
import { t } from '../i18n.js';

export default function SudoModal({ isOpen, onResolve, onCancel }) {
  const [password, setPassword] = useState('');
  const [copied, setCopied] = useState(false);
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

  const copyInstructions = () => {
    const text = `echo "$USER ALL=(ALL) NOPASSWD: /opt/ProtonVPN-Next/pvpn-next" | sudo tee /etc/sudoers.d/pvpn-next`;
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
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
              top: 0, left: 0, right: 0, bottom: 0,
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
              width: '90%', maxWidth: '400px',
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
                  style={{ background: 'none', border: 'none', color: 'white', cursor: 'pointer', padding: '4px' }}
                >
                  <CloseRounded />
                </button>
              </div>

              <p style={{ color: 'var(--text-weak)', fontSize: '14px', marginBottom: '20px', lineHeight: '1.5' }}>
                {t('sudo_modal_desc')}
              </p>

              <form onSubmit={handleSubmit}>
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

              <div style={{ 
                background: 'rgba(0,0,0,0.3)', borderRadius: '12px', 
                padding: '16px', border: '1px dashed rgba(255,255,255,0.1)' 
              }}>
                <h4 style={{ margin: '0 0 8px 0', fontSize: '13px', color: 'var(--text-weak)', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                  {t('sudo_modal_passwordless_title')}
                </h4>
                <p style={{ fontSize: '12px', color: 'rgba(255,255,255,0.5)', margin: '0 0 12px 0', lineHeight: '1.4' }}>
                  {t('sudo_modal_passwordless_desc')}
                </p>
                <div style={{ 
                  display: 'flex', alignItems: 'center', gap: '8px',
                  background: '#111', padding: '8px 12px', borderRadius: '8px'
                }}>
                  <code style={{ fontSize: '11px', color: '#00c853', flex: 1, overflowX: 'auto', whiteSpace: 'nowrap' }}>
                    echo "$USER ALL=(ALL) NOPASSWD..."
                  </code>
                  <button 
                    onClick={copyInstructions}
                    style={{ 
                      background: 'none', border: 'none', color: copied ? '#00c853' : 'var(--text-weak)', 
                      cursor: 'pointer', padding: '4px', display: 'flex' 
                    }}
                  >
                    {copied ? <CheckRounded style={{ fontSize: 16 }} /> : <ContentCopyRounded style={{ fontSize: 16 }} />}
                  </button>
                </div>
              </div>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}
