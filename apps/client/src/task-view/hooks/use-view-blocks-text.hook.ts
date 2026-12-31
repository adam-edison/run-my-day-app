import { type BlockApiInterface, toBlocksWithView } from '@run-my-day/core/block';
import { useEffect, useState } from 'react';

import { useAppClients } from '../../app.context';
import type { ViewBlocksText } from '../task-view.domain';
import { BLOCKS_NOT_READ_MESSAGE, toViewBlocksText } from '../task-view.messages';

export function useViewBlocksText(viewId: string | null): string | null {
  const { blockApi } = useAppClients();
  const [read, setRead] = useState<ViewBlocksText | null>(null);

  useEffect(() => {
    if (viewId === null) {
      return undefined;
    }

    const controller = new AbortController();
    const { signal } = controller;
    void readBlocksText(blockApi, viewId, signal).then(text => {
      if (!signal.aborted) {
        setRead({ viewId, text });
      }
    });

    return () => controller.abort();
  }, [blockApi, viewId]);

  return read !== null && read.viewId === viewId ? read.text : null;
}

async function readBlocksText(
  blockApi: Pick<BlockApiInterface, 'listBlocks'>,
  viewId: string,
  signal: AbortSignal
): Promise<string> {
  try {
    const blocks = await blockApi.listBlocks(signal);
    const names = toBlocksWithView(blocks, viewId).map(({ name }) => name);
    return toViewBlocksText(names);
  } catch {
    return BLOCKS_NOT_READ_MESSAGE;
  }
}
