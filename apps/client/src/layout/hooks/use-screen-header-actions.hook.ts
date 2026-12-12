import { useContext, useEffect } from 'react';

import type { ScreenHeaderActions } from '../layout.domain';
import { ScreenSlotsContext } from '../screen-slots.context';

export function useScreenHeaderActions(actions: ScreenHeaderActions): void {
  const slots = useContext(ScreenSlotsContext);

  useEffect(() => {
    slots?.setHeaderActions(actions);
  });

  useEffect(() => () => slots?.setHeaderActions(null), [slots]);
}
