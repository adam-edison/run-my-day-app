import type { SaveStatus } from '@run-my-day/core/task-editor';
import { useContext } from 'react';

import { ConnectionContext } from '../../connection/connection.context';
import { SAVE_STATUS_TEXTS, SAVED_ON_DEVICE_TEXT } from '../autosave.messages';

export function useSaveStatusText(saveStatus: SaveStatus): string {
  const { status } = useContext(ConnectionContext);
  const isOffline = status === 'offline';
  return saveStatus === 'saved' && isOffline ? SAVED_ON_DEVICE_TEXT : SAVE_STATUS_TEXTS[saveStatus];
}
