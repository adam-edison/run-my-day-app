import { vi } from 'vitest';
import { createActor } from 'xstate';

import { createLabelManageMachine } from '../../../src/label-screen/label-screen';

type LabelRequest = 'createLabel' | 'updateLabel' | 'moveLabel' | 'deleteLabel';

export function createLabelChangeApi(answers: Partial<Record<LabelRequest, object>>) {
  return {
    createLabel: vi.fn().mockResolvedValue(answers.createLabel),
    updateLabel: vi.fn().mockResolvedValue(answers.updateLabel),
    moveLabel: vi.fn().mockResolvedValue(answers.moveLabel),
    deleteLabel: vi.fn().mockResolvedValue(answers.deleteLabel),
  };
}

export function startManage(
  api: ReturnType<typeof createLabelChangeApi>,
  { finishSave = vi.fn(), finishRefusedMove = vi.fn() } = {}
) {
  return createActor(createLabelManageMachine(api, { finishSave, finishRefusedMove })).start();
}
