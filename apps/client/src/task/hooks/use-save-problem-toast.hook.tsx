import { useState } from 'react';

import { Toast } from '../../layout/components/Toast.component';
import { useScreenToast } from '../../layout/hooks/use-screen-toast.hook';

export function useSaveProblemToast(problem: string | null, isSaving: boolean): void {
  const [lastProblem, setLastProblem] = useState<string | null>(null);
  const shownProblem = problem ?? (isSaving ? lastProblem : null);

  if (shownProblem !== lastProblem) {
    setLastProblem(shownProblem);
  }

  useScreenToast({ edge: 'top', contents: <Toast message={shownProblem} /> });
}
