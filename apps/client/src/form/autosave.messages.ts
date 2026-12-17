import type { SaveStatus } from '@run-my-day/core/task-editor';

export const SAVE_STATUS_TEXTS: Record<SaveStatus, string> = {
  saved: 'All changes saved',
  saving: 'Saving…',
  invalid: 'Not saved. Fix the errors below to save.',
  retrying: 'Not saved yet. The app keeps trying to reach the server.',
  refused: 'Not saved.',
};

const SAVED_ON_DEVICE = 'Saved on this device.';

export const SAVED_ON_DEVICE_TEXT = `${SAVED_ON_DEVICE} Your changes will be sent when the app is back online.`;
