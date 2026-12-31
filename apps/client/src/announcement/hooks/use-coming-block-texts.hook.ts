import { listComingBlockTexts } from '@run-my-day/core/announcement';
import type { RunListActor } from '@run-my-day/core/routine-run';
import { useSelector } from '@xstate/react';
import { useEffect, useState } from 'react';

const LONGEST_LISTS_WAIT_MILLISECONDS = 2000;

export function useComingBlockTexts(actor: RunListActor): string[] | null {
  const blockLists = useSelector(actor, ({ context }) => context.blockLists);
  const deviceTimeZone = useSelector(actor, ({ context }) => context.deviceTimeZone);
  const eventMemory = useSelector(actor, ({ context }) => context.eventMemory);
  const nextBlock = useSelector(
    actor,
    ({ context }) => context.nextBlock,
    (one, other) => one?.startsAt === other?.startsAt
  );
  const [texts, setTexts] = useState<string[] | null>(null);

  useEffect(() => {
    if (blockLists === null) {
      const deadline = setTimeout(
        () => setTexts(current => current ?? []),
        LONGEST_LISTS_WAIT_MILLISECONDS
      );
      return () => clearTimeout(deadline);
    }

    const controller = new AbortController();
    const reads = listComingBlockTexts({ blockLists, deviceTimeZone, eventMemory, nextBlock });
    void readInTurns(reads, controller.signal).then(blockTexts => {
      if (!controller.signal.aborted) {
        setTexts(blockTexts);
      }
    });

    return () => controller.abort();
  }, [blockLists, deviceTimeZone, eventMemory, nextBlock]);

  return texts;
}

async function readInTurns(reads: (() => string[])[], signal: AbortSignal): Promise<string[]> {
  const texts = new Set<string>();

  for (const readTexts of reads) {
    await new Promise(resolve => setTimeout(resolve, 0));

    if (signal.aborted) {
      return [];
    }

    readTexts().forEach(text => texts.add(text));
  }

  return [...texts];
}
