import { useContext, useEffect } from 'react';

import { ScreenSlotsContext } from '../screen-slots.context';

export function useScreenCount(count: number | null): void {
  const slots = useContext(ScreenSlotsContext);

  useEffect(() => {
    slots?.setCount(count);
  }, [slots, count]);

  useEffect(() => () => slots?.setCount(null), [slots]);
}
