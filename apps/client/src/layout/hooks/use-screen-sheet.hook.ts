import { type ReactNode, useContext, useEffect } from 'react';

import { ScreenSlotsContext } from '../screen-slots.context';

export function useScreenSheet(sheet: ReactNode): void {
  const slots = useContext(ScreenSlotsContext);

  useEffect(() => {
    slots?.setSheet(sheet);
  });

  useEffect(() => () => slots?.setSheet(null), [slots]);
}
