import { useContext, useEffect } from 'react';

import type { ScreenTitleNote } from '../screen.domain';
import { ScreenSlotsContext } from '../screen-slots.context';

export function useScreenTitleNote({ text, place }: ScreenTitleNote): void {
  const slots = useContext(ScreenSlotsContext);

  useEffect(() => {
    slots?.setTitleNote({ text, place });
    return () => slots?.setTitleNote(null);
  }, [slots, text, place]);
}
