import { type ReactNode, useContext, useEffect } from 'react';

import { ScreenSlotsContext } from '../screen-slots.context';

export function useScreenTools(tools: ReactNode): void {
  const slots = useContext(ScreenSlotsContext);

  useEffect(() => {
    slots?.setTools(tools);
  });

  useEffect(() => () => slots?.setTools(null), [slots]);
}
