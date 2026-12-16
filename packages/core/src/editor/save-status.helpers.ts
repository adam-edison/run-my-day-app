import type { SaveStatus } from '../task-editor/task-editor.domain';
import type { AutosaveState } from './editor.domain';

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
