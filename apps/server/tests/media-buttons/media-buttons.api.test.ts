import request from 'supertest';
import { describe, expect, it } from 'vitest';

import { openTaskApi } from '../_fixtures/task/task-api';
import { createTestApp } from '../_fixtures/test-app.container';

const userId = '5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11';

describe('media button settings API', () => {
  it('gives a device the first actions, and the saved ones after a save', async () => {
    const client = openTaskApi(userId).set('X-CSRF-Token', 'orpc');
    const before = await client.post('/rpc/deviceSync/readCopy').send({ json: {} });

    const save = await client
      .post('/rpc/mediaButtons/save')
      .send({ json: { button: 'rewind', action: { type: 'addTime', lengthSeconds: 90 } } });
    const after = await client.post('/rpc/deviceSync/readCopy').send({ json: {} });

    expect(before.body.json.mediaButtons).toEqual({
      playPause: { type: 'pauseOrResume' },
      nextTrack: { type: 'markStepDone' },
      previousTrack: { type: 'addTime', lengthSeconds: 60 },
      fastForward: { type: 'skipStep' },
      rewind: { type: 'doNothing' },
    });
    expect(save.body.json).toEqual({
      playPause: { type: 'pauseOrResume' },
      nextTrack: { type: 'markStepDone' },
      previousTrack: { type: 'addTime', lengthSeconds: 60 },
      fastForward: { type: 'skipStep' },
      rewind: { type: 'addTime', lengthSeconds: 90 },
    });
    expect(after.body.json.mediaButtons).toEqual(save.body.json);
  });

  it.each([
    { reason: 'a length of 0', action: { type: 'addTime', lengthSeconds: 0 } },
    { reason: 'a missing length', action: { type: 'pauseForSetTime' } },
    { reason: 'an unknown action', action: { type: 'playMusic' } },
  ])('refuses $reason', async ({ action }) => {
    const client = openTaskApi(userId).set('X-CSRF-Token', 'orpc');

    const save = await client
      .post('/rpc/mediaButtons/save')
      .send({ json: { button: 'rewind', action } });

    expect(save.status).toBe(400);
  });

  it('refuses a save without a session', async () => {
    const client = request.agent(createTestApp()).set('X-CSRF-Token', 'orpc');

    const save = await client
      .post('/rpc/mediaButtons/save')
      .send({ json: { button: 'rewind', action: { type: 'skipStep' } } });

    expect(save.status).toBe(401);
  });
});
