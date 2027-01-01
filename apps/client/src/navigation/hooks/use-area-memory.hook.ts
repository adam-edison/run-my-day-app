import { type AreaMemory, type PageStack, rememberPages } from '@run-my-day/core/area-pages';
import { useEffect, useState } from 'react';

import { useAppClients } from '../../app.context';
import { useSignedInState } from '../../authentication/hooks/use-signed-in-state.hook';
import { useSignedInUserId } from '../../device-data/hooks/use-signed-in-user-id.hook';

export function useAreaMemory(stack: PageStack): AreaMemory {
  const { areaMemory, sessionState } = useAppClients();
  const { isSignedOut } = useSignedInState(sessionState);
  const signedInUserId = useSignedInUserId() ?? '';
  const userId = isSignedOut ? '' : signedInUserId;
  const [kept, setKept] = useState(() => ({ userId, memory: areaMemory.read(userId) }));
  const isSameUser = kept.userId === userId;
  const savedMemory = isSameUser ? kept.memory : areaMemory.read(userId);
  const memory = rememberPages(savedMemory, stack);

  if (!isSameUser || memory !== kept.memory) {
    setKept({ userId, memory });
  }

  useEffect(() => {
    if (isSignedOut) {
      areaMemory.forget();
    } else if (userId !== '') {
      areaMemory.save(userId, memory);
    }
  }, [areaMemory, isSignedOut, userId, memory]);

  return memory;
}
