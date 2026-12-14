import { vi } from 'vitest';
import { createActor } from 'xstate';

import { createDueDialogMachine } from '../../../src/due-dialog/due-dialog';

export function startDueDialog() {
  const effects = { setDue: vi.fn(), returnFocus: vi.fn() };
  const actor = createActor(createDueDialogMachine(effects)).start();
  return { actor, effects };
}
