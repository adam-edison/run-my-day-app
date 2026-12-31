import { toBlockUpdate } from '../block/block-update.helpers';
import {
  type Block,
  type UpdateBlockRequest,
  updateBlockRequestSchema,
} from '../block/block.domain';
import type { DeviceBlockChange } from './device-changes.domain';

export function applyBlockSave(request: UpdateBlockRequest, blocks: Block[]): DeviceBlockChange {
  const parsed = updateBlockRequestSchema.safeParse(request);

  if (!parsed.success) {
    return { type: 'rejected', refusal: { rejection: 'invalidBlock' } };
  }

  const saved = blocks.find(block => block.id === request.id);
  const result = toBlockUpdate(parsed.data, blocks);

  if (result.type === 'refused' || saved === undefined) {
    const notFound = { rejection: 'notFound' as const };
    return { type: 'rejected', refusal: result.type === 'refused' ? result.refusal : notFound };
  }

  return { type: 'changed', block: { ...saved, ...result.update } };
}
