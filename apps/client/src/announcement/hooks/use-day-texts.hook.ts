import { toDayTexts } from '@run-my-day/core/announcement';
import { useSelector } from '@xstate/react';
import { useMemo } from 'react';

import { useAppClients } from '../../app.context';
import { useRunListActor } from '../../routine-run/hooks/use-routine-run.hook';
import { useAnnouncementSettings } from './use-announcement-settings.hook';

export function useDayTexts(isShown: boolean): string[] {
  const { clock } = useAppClients();
  const settings = useAnnouncementSettings();
  const actor = useRunListActor();
  const blockLists = useSelector(actor, ({ context }) => context.blockLists);
  const dayOutlook = useSelector(actor, ({ context }) => context.dayOutlook);
  const eventMemory = useSelector(actor, ({ context }) => context.eventMemory);
  const background = useSelector(actor, ({ context }) => context.background);
  const deviceTimeZone = useSelector(actor, ({ context }) => context.deviceTimeZone);

  return useMemo(() => {
    if (!isShown || settings === null) {
      return [];
    }

    const sources = { blockLists, dayOutlook, eventMemory, background, deviceTimeZone };
    const now = clock.now().getTime();
    return toDayTexts(sources, { now, announcesFreeTime: settings.announcesFreeTime });
  }, [isShown, settings, blockLists, dayOutlook, eventMemory, background, deviceTimeZone, clock]);
}
