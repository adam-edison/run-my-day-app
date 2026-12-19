import type { SaveStatus } from '@run-my-day/core/task-editor';
import { useContext, useEffect } from 'react';

import { ScreenSlotsContext } from '../screen-slots.context';

export function useScreenSaveStatus(status: SaveStatus): void {
  const slots = useContext(ScreenSlotsContext);

  useEffect(() => {
    slots?.setSaveStatus(status);
  }, [slots, status]);

  useEffect(() => () => slots?.setSaveStatus(null), [slots]);
}
