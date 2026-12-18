import { describe, expect, it } from 'vitest';

import { readTrail, toCrumbs, toTrailParams } from '../../src/navigation/trail';

const routinesRoot = { name: 'Routines', path: '/routines' } as const;

describe('breadcrumb trail', () => {
  it('reads the routine ids of the trail from the address, and writes them back', () => {
    expect(readTrail('house,cleaning')).toEqual(['house', 'cleaning']);
    expect(readTrail(undefined)).toEqual([]);
    expect(readTrail('')).toEqual([]);
    expect(toTrailParams(['house', 'cleaning'])).toEqual({ trail: 'house,cleaning' });
    expect(toTrailParams([])).toEqual({});
  });

  it('starts with the root and gives each routine crumb the trail before it', () => {
    const names = new Map([
      ['house', 'House reset'],
      ['cleaning', 'Cleaning routine'],
    ]);

    expect(toCrumbs(routinesRoot, ['house', 'cleaning'], names)).toEqual([
      { key: '/routines', name: 'Routines', href: '/routines' },
      {
        key: 'house',
        name: 'House reset',
        href: { pathname: '/routines/[id]', params: { id: 'house' } },
      },
      {
        key: 'cleaning',
        name: 'Cleaning routine',
        href: { pathname: '/routines/[id]', params: { id: 'cleaning', trail: 'house' } },
      },
    ]);
  });

  it('leaves out a routine whose name is unknown', () => {
    const names = new Map([['cleaning', 'Cleaning routine']]);

    const crumbs = toCrumbs(routinesRoot, ['gone', 'cleaning'], names);

    expect(crumbs.map(crumb => crumb.name)).toEqual(['Routines', 'Cleaning routine']);
  });
});
