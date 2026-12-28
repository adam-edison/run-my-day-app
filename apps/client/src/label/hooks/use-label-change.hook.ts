import type { Label } from '@run-my-day/core/label';
import { useEffect, useRef } from 'react';

import type { LoadedLabels } from '../label.domain';

export function useLabelChange({ phase, labels }: LoadedLabels, onChange: () => void): void {
  const knownLabels = useRef<Label[] | null>(null);
  const isLoaded = phase === 'ready' || phase === 'refreshing';

  useEffect(() => {
    if (!isLoaded) {
      return;
    }

    const isChanged = knownLabels.current !== null && knownLabels.current !== labels;
    knownLabels.current = labels;

    if (isChanged) {
      onChange();
    }
  }, [isLoaded, labels, onChange]);
}
