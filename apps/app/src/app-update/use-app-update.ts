import { useEffect, useState } from 'react';

import { startAppUpdateChecks } from './app-update';

interface AppUpdate {
  isReady: boolean;
}

export function useAppUpdate(): AppUpdate {
  const [isReady, setIsReady] = useState(false);

  useEffect(() => {
    startAppUpdateChecks(() => setIsReady(true));
  }, []);

  return { isReady };
}
