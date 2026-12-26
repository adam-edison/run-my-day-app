import type { NewTaskValues } from '@run-my-day/core/task-view-picker';
import { useContext, useEffect } from 'react';

import { ViewValuesContext } from '../view-values.context';

export function useShareViewValues(values: NewTaskValues | null): void {
  const shareViewValues = useContext(ViewValuesContext);

  useEffect(() => {
    shareViewValues(values);
  }, [shareViewValues, values]);

  useEffect(() => () => shareViewValues(null), [shareViewValues]);
}
