import { useContext, useEffect } from 'react';

import { ScreenSlotsContext } from '../screen-slots.context';

export function useScreenTitle(title: string): void {
  const slots = useContext(ScreenSlotsContext);

  useEffect(() => {
    slots?.setTitle(title.trim() || null);
  }, [slots, title]);

  useEffect(() => () => slots?.setTitle(null), [slots]);
}
