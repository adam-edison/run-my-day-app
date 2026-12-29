import { type ReactNode, useContext, useEffect } from 'react';

import { ScreenSlotsContext } from '../screen-slots.context';

export function useScreenToast(toast: ReactNode): void {
  const slots = useContext(ScreenSlotsContext);

  useEffect(() => {
    slots?.setToast(toast);
  });

  useEffect(() => () => slots?.setToast(null), [slots]);
}
