import type { SpeechPreparationState } from '@run-my-day/core/speech-preparation';
import { describe, expect, it } from 'vitest';

import { toPreparedText, toUsedSpaceText } from '../../src/announcement/announcement.messages';

describe('the sizes on the page "Announcements"', () => {
  it('shows 5,000 of 5,310 announcements with their size when the space is full', () => {
    const state: SpeechPreparationState = {
      voice: 'ready',
      download: null,
      preparedCount: 5000,
      textCount: 5310,
      isPrepared: true,
      isSpaceFull: true,
      voiceBytes: 349_833_775,
      usedBytes: 599_900_000,
      lengths: new Map(),
    };

    expect([toPreparedText(state), toUsedSpaceText(state)]).toEqual([
      '5,000 of 5,310, 250 MB',
      '600 MB',
    ]);
  });
});
