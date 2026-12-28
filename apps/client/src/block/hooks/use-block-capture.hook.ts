import { createBlockCaptureMachine } from '@run-my-day/core/block-capture';

import { useAppClients } from '../../app.context';
import { useKeptInput } from '../../authentication/hooks/use-kept-input.hook';
import { useNameCapture } from '../../form/hooks/use-name-capture.hook';
import type { NameCaptureCallbacks } from '../../form/name-capture.domain';
import { BLOCK_UNCONFIRMED_MESSAGE, toBlockSaveError } from '../block.messages';

const CAPTURE_NAME_KEY = 'capture-block-name';

export function useBlockCapture({ onCaptured, onUnconfirmed }: NameCaptureCallbacks) {
  const { blockApi } = useAppClients();
  const keptName = useKeptInput<string>(CAPTURE_NAME_KEY);

  return useNameCapture({
    keptName,
    keptNameKey: CAPTURE_NAME_KEY,
    unconfirmedMessage: BLOCK_UNCONFIRMED_MESSAGE,
    createMachine: ({ finishCapture, refreshItems }) =>
      createBlockCaptureMachine(blockApi, { finishCapture, refreshBlocks: refreshItems }),
    toSaveError: toBlockSaveError,
    onCaptured,
    onUnconfirmed,
  });
}
