import { describe, expect, it, onTestFinished, vi } from 'vitest';

import { RememberedSessionStateClient } from '../../../src/authentication/api/remembered-session-state.client';
import { createSessionFake } from '../../_fixtures/authentication/session.fake';

describe('remembered session state client', () => {
  it('persists confirmed changes before notifying subscribers', () => {
    const session = createSessionFake('unconfirmed');
    const rememberedSignIn = {
      isSaved: vi.fn().mockReturnValue(false),
      save: vi.fn(),
      remove: vi.fn(),
    };
    const client = new RememberedSessionStateClient(session, rememberedSignIn);
    const onChange = vi.fn(() => {
      if (client.getSnapshot() === 'signed-in') {
        expect(rememberedSignIn.save).toHaveBeenCalledTimes(1);
      }
      if (client.getSnapshot() === 'signed-out') {
        expect(rememberedSignIn.remove).toHaveBeenCalledTimes(1);
      }
    });
    const unsubscribe = client.subscribe(onChange);
    onTestFinished(unsubscribe);

    expect(rememberedSignIn.save).not.toHaveBeenCalled();
    expect(rememberedSignIn.remove).not.toHaveBeenCalled();

    session.publish('signed-in');
    session.publish('signed-in');
    session.publish('unconfirmed');

    expect(rememberedSignIn.save).toHaveBeenCalledTimes(1);
    expect(rememberedSignIn.remove).not.toHaveBeenCalled();

    session.publish('signed-out');

    expect(rememberedSignIn.remove).toHaveBeenCalledTimes(1);
    expect(onChange).toHaveBeenCalledTimes(4);
  });
});
