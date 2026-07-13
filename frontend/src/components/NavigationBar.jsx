import { useLocation, useNavigate } from 'react-router-dom';
import HomeRounded from '@mui/icons-material/HomeRounded';
import PublicRounded from '@mui/icons-material/PublicRounded';
import TerminalRounded from '@mui/icons-material/TerminalRounded';
import SettingsRounded from '@mui/icons-material/SettingsRounded';
import { motion, AnimatePresence } from 'framer-motion';

export default function NavigationBar({ visible: globalVisible }) {
  const location = useLocation();
  const navigate = useNavigate();

  const isTabRoute = ['/dashboard', '/countries', '/profiles', '/settings'].includes(location.pathname);
  const isVisible = globalVisible && isTabRoute;

  const navItems = [
    { path: '/dashboard', icon: HomeRounded, label: 'Dashboard' },
    { path: '/countries', icon: PublicRounded, label: 'Countries' },
    { path: '/profiles', icon: TerminalRounded, label: 'Profiles' },
    { path: '/settings', icon: SettingsRounded, label: 'Settings' }
  ];

  return (
    <div style={{
      position: 'absolute',
      bottom: '32px',
      left: 0,
      width: '100%',
      display: 'flex',
      justifyContent: 'center',
      zIndex: 100,
      pointerEvents: 'none',
    }}>
      <motion.div
        animate={{
          y: isVisible ? 0 : 150,
          opacity: isVisible ? 1 : 0
        }}
        transition={{ type: 'spring', damping: 25, stiffness: 200 }}
        style={{
          display: 'flex',
          justifyContent: 'space-around',
          alignItems: 'center',
          background: 'rgba(26, 26, 26, 0.6)',
          backdropFilter: 'blur(20px)',
          WebkitBackdropFilter: 'blur(20px)',
          padding: '8px 16px',
          borderRadius: '40px',
          border: '1px solid rgba(255, 255, 255, 0.05)',
          boxShadow: '0 8px 32px rgba(0, 0, 0, 0.3)',
          gap: '8px',
          pointerEvents: 'auto',
        }}
      >
        {navItems.map(item => {
          const isActive = location.pathname === item.path;
          const Icon = item.icon;
          return (
            <motion.div
              key={item.path}
              onClick={() => navigate(item.path)}
              style={{
                position: 'relative',
                display: 'flex',
                justifyContent: 'center',
                alignItems: 'center',
                cursor: 'pointer',
                padding: '16px',
                borderRadius: '50%',
                zIndex: 1
              }}
              title={item.label}
              whileHover={{ scale: 1.1 }}
              whileTap={{ scale: 0.9 }}
            >
              {isActive && (
                <motion.div
                  layoutId="nav-pill"
                  transition={{ type: 'spring', damping: 20, stiffness: 300 }}
                  style={{
                    position: 'absolute',
                    top: 0, left: 0, right: 0, bottom: 0,
                    background: 'rgba(109, 74, 255, 0.15)',
                    borderRadius: '50%',
                    zIndex: -1
                  }}
                />
              )}
              <Icon
                style={{
                  fontSize: 24,
                  color: isActive ? 'var(--brand-color)' : 'var(--text-weak)',
                  transition: 'color 0.3s ease'
                }}
              />
            </motion.div>
          );
        })}
      </motion.div>
    </div>
  );
}
