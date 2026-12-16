import type { SaveStatus } from '@run-my-day/core/task-editor';

export const SAVE_STATUS_TEXTS: Record<SaveStatus, string> = {
  saved: 'All changes saved',
  saving: 'Saving…',
  invalid: 'Not saved. Fix the errors below to save.',
  retrying: 'Not saved yet. The app keeps trying to reach the server.',
  refused: 'Not saved.',
};

export const UNSAVED_REASONS: Record<SaveStatus, string> = {
  saved: '',
  saving: '',
  invalid: 'A field has an error, so your changes are not saved.',
  retrying: 'The app could not reach the server, so your changes are not saved.',
  refused: 'The server refused your changes, so they are not saved.',
};
