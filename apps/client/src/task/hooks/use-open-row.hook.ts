import { useEffect, useState } from 'react';

import { useHighlightedStep } from '../context/highlighted-step.context';
import type { StepRowsContext } from '../step-list-row.domain';

export function useOpenRow(mode: StepRowsContext['mode']) {
  const highlightedStep = useHighlightedStep();
  const [openKey, setOpenKey] = useState<string | null>(null);
  const [newKey, setNewKey] = useState<string | null>(null);

  useEffect(() => {
    if (highlightedStep !== null) {
      setOpenKey(highlightedStep);
    }
  }, [highlightedStep]);

  useEffect(() => {
    if (mode !== 'editing') {
      setOpenKey(null);
      setNewKey(null);
    }
  }, [mode]);

  return {
    openKey,
    newKey,
    openRow: setOpenKey,
    openNewRow(key: string): void {
      setOpenKey(key);
      setNewKey(key);
    },
    toggleRow(key: string): void {
      setOpenKey(current => (current === key ? null : key));
    },
  };
}
