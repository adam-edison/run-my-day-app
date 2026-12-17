import type { SaveStatus } from '@run-my-day/core/task-editor';
import { useContext } from 'react';

import { SyncStateContext } from '../../device-data/sync-state.context';
import { SAVE_STATUS_TEXTS, SAVED_ON_DEVICE_TEXT } from '../autosave.messages';

export function useSaveStatusText(saveStatus: SaveStatus): string {
  const { isOffline } = useContext(SyncStateContext);
  return saveStatus === 'saved' && isOffline ? SAVED_ON_DEVICE_TEXT : SAVE_STATUS_TEXTS[saveStatus];
}
