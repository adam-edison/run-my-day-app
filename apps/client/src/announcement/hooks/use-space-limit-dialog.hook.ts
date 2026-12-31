import {
  isSpaceLimit,
  toHigherSpaceLimit,
  toLowerSpaceLimit,
  toMegabytes,
  toSizeAmount,
} from '@run-my-day/core/speech-preparation';
import { useContext, useState } from 'react';

import { SpaceLimitContext } from '../announcement.context';
import { toAllowedSpaceText, toSpaceLimitError } from '../announcement.messages';

export function useSpaceLimitDialog() {
  const state = useContext(SpaceLimitContext);

  if (state === null) {
    throw new Error('SpaceLimitContext provider is missing');
  }

  const { spaceLimit, highestSpaceLimit: highest, chooseSpaceLimit } = state;
  const [isOpen, setIsOpen] = useState(false);
  const [draft, setDraft] = useState(() => toDraft(spaceLimit));
  const { typed, isRefused } = draft;

  return {
    spaceLimit,
    open(): void {
      const current = toDraft(spaceLimit);
      setDraft(current);
      setIsOpen(true);
    },
    dialogProps: {
      isOpen,
      text: typed.text,
      unit: typed.unit,
      errorMessage: isRefused ? toSpaceLimitError(highest) : null,
      note: toAllowedSpaceText(highest),
      stepButtons: {
        lessLabel: '100 MB less',
        moreLabel: '100 MB more',
        onLess(): void {
          const lower = toLowerSpaceLimit(typed, highest);
          const next = toDraft(lower);
          setDraft(next);
        },
        onMore(): void {
          const higher = toHigherSpaceLimit(typed, highest);
          const next = toDraft(higher);
          setDraft(next);
        },
      },
      onChange: (text: string) => setDraft({ typed: { ...typed, text }, isRefused: false }),
      onClose: () => setIsOpen(false),
      onSave(): void {
        const megabytes = toMegabytes(typed);

        if (!isSpaceLimit(megabytes, highest)) {
          setDraft({ typed, isRefused: true });
          return;
        }

        chooseSpaceLimit(megabytes);
        setIsOpen(false);
      },
    },
  };
}

function toDraft(megabytes: number) {
  return { typed: toSizeAmount(megabytes), isRefused: false };
}
