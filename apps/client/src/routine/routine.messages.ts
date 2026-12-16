import type { RoutineRejection } from '@run-my-day/core/routine';

import type { AddFormTexts } from '../form/form.domain';

const ROUTINE_SAVE_ERRORS: Record<RoutineRejection, string> = {
  invalidName: 'The server rejected this name. Edit it and try again.',
  unauthorized: 'Your session has expired. Sign out and sign in again to add this routine.',
  forbidden: 'You do not have permission to add routines.',
};

export function toRoutineSaveError(rejection: RoutineRejection | null): string | null {
  return rejection === null ? null : ROUTINE_SAVE_ERRORS[rejection];
}

const UNCONFIRMED_ROUTINE = 'The server did not confirm the routine.';

export const ROUTINES_REFRESH_UNCONFIRMED_MESSAGE = `${UNCONFIRMED_ROUTINE} Refresh to check whether it was added.`;

export const ADD_ROUTINE_TEXTS: AddFormTexts = {
  formLabel: 'Add a routine',
  fieldLabel: 'Routine name',
  placeholder: 'Add a routine, press Enter',
  savingMessage: 'Adding routine…',
};
