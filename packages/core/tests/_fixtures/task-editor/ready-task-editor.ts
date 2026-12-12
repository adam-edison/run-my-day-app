import { expect, onTestFinished, vi } from 'vitest';
import { createActor } from 'xstate';

import { createTaskEditorMachine } from '../../../src/task-editor/task-editor';

const task = {
  id: 'a',
  createdAt: '2026-12-10T10:00:00.000Z',
  title: 'Clean kitchen',
  steps: [
    { id: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f', title: 'Dishes', estimateSeconds: 600 },
    { id: '8a2d3e4f-5c6b-4d7e-9fa0-1b2c3d4e5f60', title: 'Counters', estimateSeconds: 300 },
  ],
};

export async function startReadyEditor(copySteps = vi.fn()) {
  const taskApi = {
    getTask: vi.fn().mockResolvedValue({ type: 'loaded', task }),
    saveTask: vi.fn(),
    deleteTask: vi.fn(),
  };
  const machine = createTaskEditorMachine(taskApi, { fillTask: vi.fn(), copySteps }, { id: 'a' });
  const actor = createActor(machine);
  actor.start();
  onTestFinished(() => {
    actor.stop();
  });
  await vi.waitFor(() => expect(actor.getSnapshot().matches({ ready: 'editing' })).toBe(true));
  return actor;
}
