import { vi } from 'vitest';
import { createActor } from 'xstate';

import type { DayAndTimeVersion } from '../../../src/day-and-time/day-and-time';
import { createDueDialogMachine } from '../../../src/due-dialog/due-dialog';

export function startDueDialog(dayAndTimeHistory: DayAndTimeVersion[] = []) {
  const effects = { setDue: vi.fn(), returnFocus: vi.fn() };
  const dayAndTimeApi = { listDayAndTimeHistory: vi.fn().mockResolvedValue(dayAndTimeHistory) };
  const actor = createActor(createDueDialogMachine(effects, dayAndTimeApi)).start();
  return { actor, effects };
}
