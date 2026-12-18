import { useState } from 'react';
import type { TextInputKeyPressEvent } from 'react-native';

import type { AddOption, MatchHighlightInput } from '../routine.domain';

const STEPS: Partial<Record<string, number>> = { ArrowDown: 1, ArrowUp: -1 };

export function useMatchHighlight({
  title,
  matches,
  onChooseEntry,
  onSubmitTitle,
}: MatchHighlightInput) {
  const [movedIndex, setMovedIndex] = useState<number | null | undefined>(undefined);
  const createTitle = title.trim();
  const options: AddOption[] = createTitle === '' ? matches : [{ create: createTitle }, ...matches];
  const startIndex = createTitle === '' ? null : 0;
  const highlightedIndex = movedIndex === undefined ? startIndex : movedIndex;
  const highlightedOption = highlightedIndex === null ? undefined : options[highlightedIndex];
  const submittedOption: AddOption | undefined =
    highlightedOption ?? (createTitle === '' ? undefined : { create: createTitle });

  const callbacks = { onChooseEntry, onSubmitTitle };

  return {
    options,
    highlightedOption,
    submittedOption,
    reset: () => setMovedIndex(undefined),
    onKeyPress(event: TextInputKeyPressEvent): void {
      const step = STEPS[event.nativeEvent.key];

      if (step !== undefined && options.length > 0) {
        event.preventDefault();
        const nextIndex = toNextIndex(highlightedIndex, step, options.length);
        setMovedIndex(nextIndex);
      }
    },
    submit(): void {
      chooseOption(highlightedOption, callbacks);
      setMovedIndex(undefined);
    },
    choose(option: AddOption): void {
      chooseOption(option, callbacks);
      setMovedIndex(undefined);
    },
  };
}

function chooseOption(
  option: AddOption | undefined,
  { onChooseEntry, onSubmitTitle }: Pick<MatchHighlightInput, 'onChooseEntry' | 'onSubmitTitle'>
): void {
  if (option === undefined || 'create' in option) {
    onSubmitTitle();
  } else {
    onChooseEntry(option);
  }
}

function toNextIndex(current: number | null, step: number, count: number): number | null {
  if (current === null) {
    return step > 0 ? 0 : count - 1;
  }

  const next = current + step;
  return next < 0 || next >= count ? null : next;
}
