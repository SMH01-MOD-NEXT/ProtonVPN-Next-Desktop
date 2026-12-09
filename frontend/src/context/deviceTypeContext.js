import { createContext, useContext } from 'react';

// 1:1 with AdaptiveUtils.kt: WindowWidthSizeClass.Expanded (width >= 840dp) => Tablet, otherwise Phone.
export const TABLET_MIN_WIDTH = 840;

export const DeviceType = Object.freeze({ Phone: 'Phone', Tablet: 'Tablet' });

export const DeviceTypeContext = createContext(DeviceType.Phone);

export function useDeviceType() {
  return useContext(DeviceTypeContext);
}

/** Equivalent of the Compose `isTablet()` helper. */
export function useIsTablet() {
  return useContext(DeviceTypeContext) === DeviceType.Tablet;
}
