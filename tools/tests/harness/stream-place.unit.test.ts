import { describe, expect, it } from 'vitest';

import { parseStreamNumbers, placeStreams } from '../../harness/stream-place.domain';

describe('reading the stream numbers of a start', () => {
  it('reads the Mac mini first, and then the MacBook Pro', () => {
    expect(parseStreamNumbers('4,2')).toEqual({ macMini: 4, macBookPro: 2 });
  });

  it('accepts 8 streams together', () => {
    expect(parseStreamNumbers('0,8')).toEqual({ macMini: 0, macBookPro: 8 });
  });

  it.each(['-1,4', '1.5,2', '4', '4,2,1', 'four,two', ''])(
    'refuses "%s", which is not two whole numbers',
    text => {
      expect(() => parseStreamNumbers(text)).toThrow(
        `Cannot read the stream numbers "${text}". ` +
          'Give the streams of the Mac mini, then of the MacBook Pro, such as 4,2.'
      );
    }
  );

  it('refuses zero on both computers', () => {
    expect(() => parseStreamNumbers('0,0')).toThrow(
      `The harness needs at least 1 stream. ` +
        'Give the streams of the Mac mini, then of the MacBook Pro, such as 4,2.'
    );
  });

  it('refuses more than 8 streams together', () => {
    expect(() => parseStreamNumbers('5,4')).toThrow(
      `The harness runs at most 8 streams, not 9. ` +
        'Give the streams of the Mac mini, then of the MacBook Pro, such as 4,2.'
    );
  });
});

describe('placing the streams', () => {
  it('puts the first streams on the Mac mini, and the rest on the MacBook Pro', () => {
    expect(placeStreams({ macMini: 2, macBookPro: 1 })).toEqual([
      { stream: 1, computer: 'macMini' },
      { stream: 2, computer: 'macMini' },
      { stream: 3, computer: 'macBookPro' },
    ]);
  });
});
