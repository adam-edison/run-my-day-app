import { useEffect, useState } from 'react';

import { useHighlightedStep } from '../context/highlighted-step.context';

const freshMilliseconds = 5000;

export function useFreshRow() {
  const highlightedStep = useHighlightedStep();
  const [freshKey, setFreshKey] = useState(highlightedStep);

  useEffect(() => setFreshKey(highlightedStep), [highlightedStep]);

  useEffect(() => {
    if (freshKey === null) {
      return;
    }

    const timer = setTimeout(() => setFreshKey(null), freshMilliseconds);
    return () => clearTimeout(timer);
  }, [freshKey]);

  return { freshKey, markFresh: setFreshKey };
}
