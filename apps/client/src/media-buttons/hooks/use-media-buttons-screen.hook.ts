import type { SaveMediaButtonRequest } from '@run-my-day/core/media-buttons';
import {
  createMediaButtonsScreenMachine,
  toMediaButtonsScreenState,
} from '@run-my-day/core/media-buttons-screen';
import { useMachine } from '@xstate/react';
import { useCallback, useState } from 'react';

import { useAppClients } from '../../app.context';
import { useRefreshOnReturn } from '../../navigation/hooks/use-refresh-on-return.hook';

export function useMediaButtonsScreen() {
  const { mediaButtonsApi } = useAppClients();
  const [machine] = useState(() => createMediaButtonsScreenMachine(mediaButtonsApi));
  const [snapshot, send] = useMachine(machine);
  const refresh = useCallback(() => send({ type: 'refreshed' }), [send]);
  useRefreshOnReturn(refresh);

  return {
    state: toMediaButtonsScreenState(snapshot),
    retryLoad(): void {
      send({ type: 'retried' });
    },
    choose(request: SaveMediaButtonRequest): void {
      send({ type: 'chosen', ...request });
    },
  };
}
