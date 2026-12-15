import type { AutosaveState, SaveStatus } from './task-editor.domain';

const saveStatuses: [AutosaveState, SaveStatus][] = [
  ['waiting', 'saving'],
  ['saving', 'saving'],
  ['resuming', 'saving'],
  ['invalid', 'invalid'],
  ['retrying', 'retrying'],
  ['refused', 'refused'],
];

export function findSaveStatus(isInState: (state: AutosaveState) => boolean): SaveStatus {
  const match = saveStatuses.find(([state]) => isInState(state));
  return match?.[1] ?? 'saved';
}
