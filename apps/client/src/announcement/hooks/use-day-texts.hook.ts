import { type DayTextPart, listDayTexts } from '@run-my-day/core/announcement';
import type { RunListActor } from '@run-my-day/core/routine-run';
import { useSelector } from '@xstate/react';
import { useEffect, useState } from 'react';

import { useAppClients } from '../../app.context';
import { useAnnouncementSettings } from './use-announcement-settings.hook';

const LONGEST_LISTS_WAIT_MILLISECONDS = 2000;

export function useDayTexts(actor: RunListActor): string[] | null {
  const { clock } = useAppClients();
  const settings = useAnnouncementSettings();
  const announcesFreeTime = settings?.announcesFreeTime ?? null;
  const blockLists = useSelector(actor, ({ context }) => context.blockLists);
  const dayOutlook = useSelector(actor, ({ context }) => context.dayOutlook);
  const eventMemory = useSelector(actor, ({ context }) => context.eventMemory);
  const background = useSelector(actor, ({ context }) => context.background);
  const deviceTimeZone = useSelector(actor, ({ context }) => context.deviceTimeZone);
  const [texts, setTexts] = useState<string[] | null>(null);

  useEffect(() => {
    if (blockLists === null || dayOutlook === null || announcesFreeTime === null) {
      const deadline = setTimeout(
        () => setTexts(current => current ?? []),
        LONGEST_LISTS_WAIT_MILLISECONDS
      );
      return () => clearTimeout(deadline);
    }

    const controller = new AbortController();
    const sources = { blockLists, dayOutlook, eventMemory, background, deviceTimeZone };
    const now = clock.now().getTime();
    const parts = listDayTexts(sources, { now, announcesFreeTime });
    void readInTurns(parts, controller.signal).then(dayTexts => {
      if (!controller.signal.aborted) {
        setTexts(dayTexts);
      }
    });

    return () => controller.abort();
  }, [announcesFreeTime, blockLists, dayOutlook, eventMemory, background, deviceTimeZone, clock]);

  return texts;
}

async function readInTurns(parts: DayTextPart[], signal: AbortSignal): Promise<string[]> {
  const texts = new Set<string>();

  for (const part of parts) {
    if (Array.isArray(part)) {
      part.forEach(text => texts.add(text));
      continue;
    }

    await new Promise(resolve => setTimeout(resolve, 0));

    if (signal.aborted) {
      return [];
    }

    part().forEach(text => texts.add(text));
  }

  return [...texts];
}
