import { useState } from 'react';

import type { KeptDigits } from '../step-dialog.domain';

export function useKeptDigits(onClose: () => void) {
  const [digitsByEntry, setDigitsByEntry] = useState<Record<string, string | null>>({});

  return (entry: string): KeptDigits => ({
    keptDigits: digitsByEntry[entry] ?? null,
    onClose(): void {
      setDigitsByEntry(kept => ({ ...kept, [entry]: null }));
      onClose();
    },
    onLeave(digits: string | null): void {
      setDigitsByEntry(kept => ({ ...kept, [entry]: digits }));
      onClose();
    },
  });
}
