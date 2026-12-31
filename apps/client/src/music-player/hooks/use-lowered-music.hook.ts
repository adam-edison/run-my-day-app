import { toVoiceMoment } from '@run-my-day/core/announcement';
import { useContext, useEffect, useState } from 'react';

import { FollowedSoundsContext } from '../../announcement/announcement.context';
import { useAppClients } from '../../app.context';

export function useLoweredMusic(): void {
  const { clock, musicSound } = useAppClients();
  const followed = useContext(FollowedSoundsContext);
  const [changedAt, setChangedAt] = useState(0);

  useEffect(() => {
    const now = clock.now().getTime();
    const queues = followed?.queues ?? new Map();
    const reachedAt = Math.max(now, changedAt);
    const { isSpeaking, changesAt } = toVoiceMoment(queues, reachedAt);
    musicSound.setLowered(isSpeaking);

    if (changesAt === null) {
      return;
    }

    const timer = setTimeout(() => setChangedAt(changesAt), changesAt - now);
    return () => clearTimeout(timer);
  }, [followed, changedAt, clock, musicSound]);
}
