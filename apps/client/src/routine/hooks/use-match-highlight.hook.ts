import { useState } from 'react';
import type { TextInputKeyPressEvent } from 'react-native';

import type { MatchHighlightInput } from '../routine.domain';

const STEPS: Partial<Record<string, number>> = { ArrowDown: 1, ArrowUp: -1 };

export function useMatchHighlight({
  matchingTasks,
  onChooseTask,
  onSubmitTitle,
}: MatchHighlightInput) {
  const [highlightedIndex, setHighlightedIndex] = useState<number | null>(null);
  const [isClosed, setClosed] = useState(false);
  const shownTasks = isClosed ? [] : matchingTasks;
  const highlightedTask = highlightedIndex === null ? undefined : shownTasks[highlightedIndex];

  return {
    shownTasks,
    highlightedTask,
    reset(): void {
      setHighlightedIndex(null);
      setClosed(false);
    },
    onKeyPress(event: TextInputKeyPressEvent): void {
      const { key } = event.nativeEvent;
      const step = STEPS[key];

      if (key === 'Escape') {
        setHighlightedIndex(null);
        setClosed(true);
      } else if (step !== undefined && shownTasks.length > 0) {
        event.preventDefault();
        const nextIndex = toNextIndex(highlightedIndex, step, shownTasks.length);
        setHighlightedIndex(nextIndex);
      }
    },
    submit(): void {
      if (highlightedTask === undefined) {
        onSubmitTitle();
      } else {
        onChooseTask(highlightedTask);
      }
      setHighlightedIndex(null);
    },
  };
}

function toNextIndex(current: number | null, step: number, count: number): number | null {
  if (current === null) {
    return step > 0 ? 0 : count - 1;
  }

  const next = current + step;
  return next < 0 || next >= count ? null : next;
}
