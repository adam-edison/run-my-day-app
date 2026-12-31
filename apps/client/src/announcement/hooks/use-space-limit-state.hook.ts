import { toHighestSpaceLimit } from '@run-my-day/core/speech-preparation';
import { useEffect, useMemo, useState } from 'react';

import { useAppClients } from '../../app.context';
import type { SpaceLimitState } from '../announcement.domain';

export function useSpaceLimitState(): SpaceLimitState {
  const { spaceLimit: client } = useAppClients();
  const [chosenLimit, setChosenLimit] = useState(() => client.read());
  const [highestSpaceLimit, setHighestSpaceLimit] = useState(Number.POSITIVE_INFINITY);

  useEffect(() => {
    let isLeft = false;
    void client.readAllowedBytes().then(allowedBytes => {
      if (allowedBytes !== null && !isLeft) {
        const highest = toHighestSpaceLimit(allowedBytes);
        setHighestSpaceLimit(highest);
      }
    });

    return () => {
      isLeft = true;
    };
  }, [client]);

  return useMemo(
    () => ({
      spaceLimit: Math.min(chosenLimit, highestSpaceLimit),
      highestSpaceLimit,
      chooseSpaceLimit(megabytes: number): void {
        client.save(megabytes);
        setChosenLimit(megabytes);
      },
    }),
    [client, chosenLimit, highestSpaceLimit]
  );
}
