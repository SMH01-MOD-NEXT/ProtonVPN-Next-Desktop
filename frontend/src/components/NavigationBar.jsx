import { useLocation, useNavigate } from 'react-router-dom';
import { Home, Globe, User, Settings } from 'lucide-react';

export default function NavigationBar() {
  const location = useLocation();
  const navigate = useNavigate();

  const navItems = [
    { path: '/dashboard', icon: Home, label: 'Dashboard' },
    { path: '/countries', icon: Globe, label: 'Countries' },
    { path: '/profiles', icon: User, label: 'Profiles' },
    { path: '/settings', icon: Settings, label: 'Settings' }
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
      pointerEvents: 'none', // Allow clicks to pass through the container
    }}>
      <div style={{
        display: 'flex',
        justifyContent: 'space-around',
        alignItems: 'center',
        background: 'rgba(26, 26, 26, 0.6)',
        backdropFilter: 'blur(20px)',
        WebkitBackdropFilter: 'blur(20px)',
        padding: '12px 24px',
        borderRadius: '32px',
        border: '1px solid rgba(255, 255, 255, 0.05)',
        boxShadow: '0 8px 32px rgba(0, 0, 0, 0.3)',
        gap: '16px',
        pointerEvents: 'auto', // Re-enable clicks for the actual bar
      }}>
        {navItems.map(item => {
          const isActive = location.pathname === item.path;
          const Icon = item.icon;
          return (
            <div 
              key={item.path}
              onClick={() => navigate(item.path)}
              style={{
                display: 'flex',
                justifyContent: 'center',
                alignItems: 'center',
                cursor: 'pointer',
                color: isActive ? 'var(--brand-color)' : 'var(--text-weak)',
                transition: 'color 0.2s',
                background: isActive ? 'rgba(109, 74, 255, 0.15)' : 'transparent',
                padding: '12px',
                borderRadius: '50%',
              }}
              title={item.label}
            >
              <Icon size={24} />
            </div>
          );
        })}
      </div>
    </div>
  );
}
