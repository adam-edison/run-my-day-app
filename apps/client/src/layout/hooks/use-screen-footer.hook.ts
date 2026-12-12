import { type ReactNode, useContext, useEffect } from 'react';

import { ScreenSlotsContext } from '../screen-slots.context';

export function useScreenFooter(footer: ReactNode): void {
  const slots = useContext(ScreenSlotsContext);

  useEffect(() => {
    slots?.setFooter(footer);
  });

  useEffect(() => () => slots?.setFooter(null), [slots]);
}
