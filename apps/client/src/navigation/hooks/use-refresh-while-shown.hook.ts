import { useFocusEffect } from 'expo-router';
import { useCallback } from 'react';

import { useAppClients } from '../../app.context';

export function useRefreshWhileShown(refresh: () => void): void {
  const { deviceData } = useAppClients();
  const followChanges = useCallback(
    () =>
      deviceData.subscribe(event => {
        if (event === 'changeQueued') {
          refresh();
        }
      }),
    [deviceData, refresh]
  );
  useFocusEffect(followChanges);
}
