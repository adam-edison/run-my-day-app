import { vi } from 'vitest';
import { createActor } from 'xstate';

import {
  createImageUploadMachine,
  type TaskImageApiInterface,
  type UploadImageResult,
} from '../../../src/task-image/task-image';

export function startUpload(taskId: string, answer: () => Promise<UploadImageResult>) {
  const uploadImage = vi.fn<TaskImageApiInterface['uploadImage']>(answer);
  const insertImage = vi.fn<(markdown: string) => void>();
  const machine = createImageUploadMachine({ uploadImage }, { insertImage });
  const actor = createActor(machine, { input: { taskId } });
  actor.start();
  return { actor, uploadImage, insertImage };
}
