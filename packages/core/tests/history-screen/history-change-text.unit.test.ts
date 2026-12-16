import { describe, expect, it } from 'vitest';

import { toUnbrokenChangeText } from '../../src/history-screen/history-screen';

describe('History change text', () => {
  it('joins the words inside each change with no-break spaces and keeps a plain space after each dot', () => {
    const change = 'Renamed from Push-ups · Length 5 min → 2 min · Loops 1 → 3';

    expect(toUnbrokenChangeText(change)).toBe(
      'Renamed from Push-ups · Length 5 min → 2 min · Loops 1 → 3'
    );
  });

  it('joins the words of a single change with no-break spaces', () => {
    expect(toUnbrokenChangeText('Status changed to Done')).toBe('Status changed to Done');
  });

  it('leaves a one-word change as it is', () => {
    expect(toUnbrokenChangeText('Added')).toBe('Added');
  });
});
