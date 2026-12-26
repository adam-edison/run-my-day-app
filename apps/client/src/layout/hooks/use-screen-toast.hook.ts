import { useContext, useEffect } from 'react';

import type { ScreenToast } from '../layout.domain';
import { ScreenSlotsContext } from '../screen-slots.context';

export function useScreenToast(toast: ScreenToast | null): void {
  const slots = useContext(ScreenSlotsContext);

  useEffect(() => {
    slots?.setToast(toast);
  });

  useEffect(() => () => slots?.setToast(null), [slots]);
}
