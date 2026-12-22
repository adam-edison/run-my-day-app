import { useContext, useEffect } from 'react';

import { ScreenSlotsContext } from '../screen-slots.context';

export function useScreenTitle(title: string, isHidden = false): void {
  const slots = useContext(ScreenSlotsContext);

  useEffect(() => {
    slots?.setTitle(title.trim() || null);
    return () => slots?.setTitle(null);
  }, [slots, title]);

  useEffect(() => {
    slots?.setTitleHidden(isHidden);
    return () => slots?.setTitleHidden(false);
  }, [slots, isHidden]);
}
