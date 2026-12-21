import { describe, expect, it } from 'vitest';

import { toConnectionState, toOfflineReason } from '../../src/connection/connection';

describe('toOfflineReason', () => {
  it('words the lost network', () => {
    expect(toOfflineReason('networkLost')).toBe('This device lost the network connection.');
  });

  it('words the server that is not answering', () => {
    expect(toOfflineReason('serverNotAnswering')).toBe('The server is not answering.');
  });

  it('words the server problem', () => {
    expect(toOfflineReason('serverProblem')).toBe('The server reported a problem.');
  });
});

describe('toConnectionState', () => {
  it('lists all three causes once each, in a fixed order', () => {
    const state = toConnectionState({
      isNetworkLost: true,
      checkCauses: ['serverProblem', 'networkLost', 'serverNotAnswering'],
      seenCauses: [],
      isMinimumTimeOver: true,
    });

    expect(state).toEqual({
      status: 'offline',
      offlineCauses: ['networkLost', 'serverNotAnswering', 'serverProblem'],
      hasUnseenCause: true,
    });
  });

  it('has no unseen cause when every current cause was seen', () => {
    const state = toConnectionState({
      isNetworkLost: true,
      checkCauses: [],
      seenCauses: ['networkLost', 'serverProblem'],
      isMinimumTimeOver: true,
    });

    expect(state.hasUnseenCause).toBe(false);
  });

  it('is connecting after a passed check before the minimum time is over', () => {
    const state = toConnectionState({
      isNetworkLost: false,
      checkCauses: [],
      seenCauses: [],
      isMinimumTimeOver: false,
    });

    expect(state.status).toBe('connecting');
  });

  it('is connecting after the minimum time before the first check answers', () => {
    const state = toConnectionState({
      isNetworkLost: false,
      checkCauses: null,
      seenCauses: [],
      isMinimumTimeOver: true,
    });

    expect(state.status).toBe('connecting');
  });
});
