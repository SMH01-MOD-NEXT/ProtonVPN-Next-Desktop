import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { getDesktopInfo, setDesktopCloseAction } from '../../utils/desktopBridge';
import { CloseActionScreen } from './SelectionScreens';

export default function CloseActionSettingsScreen() {
  const navigate = useNavigate();
  const [info, setInfo] = useState(null);

  useEffect(() => {
    let active = true;
    getDesktopInfo().then((value) => {
      if (active) setInfo(value || { trayAvailable: false, closeAction: 'ask' });
    });
    return () => {
      active = false;
    };
  }, []);

  const select = async (action) => {
    if (await setDesktopCloseAction(action)) setInfo((current) => ({ ...current, closeAction: action }));
  };

  return (
    <CloseActionScreen
      currentAction={info?.closeAction}
      trayAvailable={!!info?.trayAvailable}
      onBack={() => navigate('/settings')}
      onSelect={select}
    />
  );
}
