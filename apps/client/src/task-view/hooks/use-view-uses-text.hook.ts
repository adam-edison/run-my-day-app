import { type BlockApiInterface, toBlocksWithView } from '@run-my-day/core/block';
import type { Routine } from '@run-my-day/core/routine';
import type { RoutineApiInterface } from '@run-my-day/core/routine-screen';
import { useEffect, useState } from 'react';

import { useAppClients } from '../../app.context';
import { toViewUsesText, USES_NOT_READ_MESSAGE } from '../task-view.messages';
import type { ViewUsesText } from '../view-uses.domain';

export function useViewUsesText(viewId: string | null): string | null {
  const { blockApi, routineApi } = useAppClients();
  const [read, setRead] = useState<ViewUsesText | null>(null);

  useEffect(() => {
    if (viewId === null) {
      return undefined;
    }

    const controller = new AbortController();
    const { signal } = controller;
    void readUsesText({ blockApi, routineApi }, viewId, signal).then(text => {
      if (!signal.aborted) {
        setRead({ viewId, text });
      }
    });

    return () => controller.abort();
  }, [blockApi, routineApi, viewId]);

  return read !== null && read.viewId === viewId ? read.text : null;
}

async function readUsesText(
  apis: {
    blockApi: Pick<BlockApiInterface, 'listBlocks'>;
    routineApi: Pick<RoutineApiInterface, 'listRoutines'>;
  },
  viewId: string,
  signal: AbortSignal
): Promise<string> {
  try {
    const [routines, blocks] = await Promise.all([
      apis.routineApi.listRoutines(signal),
      apis.blockApi.listBlocks(signal),
    ]);
    const holders = routines.filter(routine => hasView(routine, viewId));
    const routineNames = holders.map(({ name }) => name);
    const blockNames = toBlocksWithView(blocks, viewId).map(({ name }) => name);
    return toViewUsesText({ routineNames, blockNames });
  } catch {
    return USES_NOT_READ_MESSAGE;
  }
}

function hasView({ entries }: Routine, viewId: string): boolean {
  return entries.some(entry => 'view' in entry && entry.view.id === viewId);
}
