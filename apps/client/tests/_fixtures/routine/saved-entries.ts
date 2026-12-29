import {
  type Routine,
  type RoutineView,
  type SavedEntries,
  toSavedEntries,
} from '@run-my-day/core/routine';
import type { Task } from '@run-my-day/core/task';

import { toSavedRoutine } from '../../../src/device-data/device-copy-rows.helpers';

export function toStoredEntries(
  tasks: Task[],
  routines: Routine[],
  views: RoutineView[]
): SavedEntries {
  return toSavedEntries({ tasks, routines: routines.map(toSavedRoutine), views });
}
