import type { SaveStatus } from '@run-my-day/core/task-editor';
import { useContext, useEffect } from 'react';

import { ScreenSlotsContext } from '../screen-slots.context';

export function useScreenSaveStatus(status: SaveStatus, savedText: string | null = null): void {
  const slots = useContext(ScreenSlotsContext);

  useEffect(() => {
    slots?.setSaveStatus({ status, savedText });
  }, [slots, status, savedText]);

  useEffect(() => () => slots?.setSaveStatus(null), [slots]);
}
