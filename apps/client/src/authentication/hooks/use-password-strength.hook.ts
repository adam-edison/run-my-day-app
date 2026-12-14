import { useEffect, useState } from 'react';

import { useAppClients } from '../../app.context';
import type { PasswordEstimator, PasswordScore } from '../authentication.domain';

export function usePasswordStrength(password: string, userInputs: string[]): PasswordScore | null {
  const { passwordStrength } = useAppClients();
  const [estimator, setEstimator] = useState<PasswordEstimator | null>(null);

  useEffect(() => {
    let isCurrent = true;
    passwordStrength.loadEstimator().then(
      loaded => {
        if (isCurrent) {
          setEstimator(loaded);
        }
      },
      () => undefined
    );

    return () => {
      isCurrent = false;
    };
  }, [passwordStrength]);

  if (estimator === null || password === '') {
    return null;
  }

  return estimator.score(password, userInputs);
}
