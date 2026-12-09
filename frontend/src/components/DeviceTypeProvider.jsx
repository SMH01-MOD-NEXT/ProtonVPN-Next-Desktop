import { useSyncExternalStore } from 'react';
import { DeviceType, DeviceTypeContext, TABLET_MIN_WIDTH } from '../context/deviceTypeContext';

const TABLET_QUERY = `(min-width: ${TABLET_MIN_WIDTH}px)`;

function subscribe(onChange) {
  const media = window.matchMedia(TABLET_QUERY);
  media.addEventListener('change', onChange);
  return () => media.removeEventListener('change', onChange);
}

function getSnapshot() {
  return window.matchMedia(TABLET_QUERY).matches ? DeviceType.Tablet : DeviceType.Phone;
}

/** Port of ProvideDeviceType(): re-evaluated live whenever the window is resized. */
export function DeviceTypeProvider({ children }) {
  const deviceType = useSyncExternalStore(subscribe, getSnapshot);
  return <DeviceTypeContext.Provider value={deviceType}>{children}</DeviceTypeContext.Provider>;
}
