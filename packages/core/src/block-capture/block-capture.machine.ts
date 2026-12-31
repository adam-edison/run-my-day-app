import type { BlockApiInterface, BlockRejection, CreateBlockResult } from '../block/block.domain';
import { toNameTakenMessage } from '../block/block-name.helpers';
import type {
  NameCaptureRejection,
  NameCaptureRequest,
  NameCaptureResult,
} from '../name-capture/name-capture.domain';
import { createNameCaptureMachine } from '../name-capture/name-capture.machine';
import type { BlockCaptureEffects } from './block-capture.domain';

export function createBlockCaptureMachine(
  blockApi: Pick<BlockApiInterface, 'createBlock'>,
  effects: BlockCaptureEffects
) {
  return createNameCaptureMachine(
    async (request: NameCaptureRequest, signal: AbortSignal) => {
      const result = await blockApi.createBlock(request, signal);
      return toCaptureResult(request.name, result);
    },
    {
      finishCapture: block => effects.finishCapture(block),
      refreshItems: () => effects.refreshBlocks(),
    }
  );
}

function toCaptureResult(name: string, result: CreateBlockResult): NameCaptureResult {
  if (result.type === 'created') {
    return { type: 'created', id: result.block.id };
  }

  if (result.rejection === 'nameTaken') {
    return { type: 'nameRefused', message: toNameTakenMessage(result.takenName ?? name) };
  }

  return { type: 'rejected', rejection: toCaptureRejection(result.rejection) };
}

function toCaptureRejection(rejection: BlockRejection): NameCaptureRejection {
  return rejection === 'unauthorized' || rejection === 'forbidden' ? rejection : 'invalidName';
}
