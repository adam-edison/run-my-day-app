import { describe, expect, it } from 'vitest';

import { openTaskApi } from '../_fixtures/task/task-api';

const eventMemory = { blocks: [], toldEventIds: [] };

const userId = '5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11';

describe('the copy of a user’s data for a device', () => {
  it('reads the tasks, routines, task views, playlists, plays, blocks, tags, sounds, settings, default sound, and the running device in one request', async () => {
    const client = openTaskApi(userId).set('X-CSRF-Token', 'orpc');
    await client.post('/rpc/tasks/create').send({ json: { title: 'Pay rent' } });
    await client.post('/rpc/routines/create').send({ json: { name: 'Morning routine' } });
    await client.post('/rpc/playlists/create').send({ json: { name: 'Kitchen' } });
    await client.post('/rpc/blocks/create').send({ json: { name: 'Morning' } });
    const track = {
      title: 'Second Cup',
      artist: 'Lumen Trio',
      album: 'Daylight',
      lengthInSeconds: 206,
      fileName: 'second-cup.mp3',
    };
    const playedAt = '2026-12-10T09:00:00.000Z';
    const play = { id: 'c1b2c3d4-0000-4000-8000-000000000001', playedAt, track };
    await client.post('/rpc/trackPlays/record').send({ json: play });
    const tag = { kind: 'tag', name: 'Calls', color: 'red' };
    const operationId = 'b1b2c3d4-0000-4000-8000-000000000001';
    await client.post('/rpc/labels/create').send({ json: { ...tag, operationId } });
    const soundId = 'e1b2c3d4-0000-4000-8000-000000000001';
    const sound = { name: 'Whistle', operationId: soundId };
    await client.post('/rpc/ownSounds/create').send({ json: sound });
    await client.post('/rpc/dayAndTime/save').send({
      json: {
        dayStartsAt: '05:00',
        timeZoneMode: 'fixed',
        timeZone: 'UTC',
        firstDayOfWeek: 'monday',
      },
    });

    await client.post('/rpc/defaultSound/save').send({ json: { sound: 'magic' } });
    const quiet = { announcesFreeTime: false };
    await client.post('/rpc/announcementSettings/save').send({ json: quiet });

    const phoneRuns = {
      deviceId: 'd1b2c3d4-0000-4000-8000-000000000001',
      takenAt: Date.parse('2026-12-16T07:00:00.000Z'),
      savedAt: Date.parse('2026-12-16T07:00:30.000Z'),
      runs: [],
      background: [],
      earlyStepEnds: [],
      eventMemory,
    };
    await client.post('/rpc/runningDevice/save').send({ json: phoneRuns });

    const copy = await client.post('/rpc/deviceSync/readCopy').send({ json: {} });
    const taskViews = await client.post('/rpc/taskViews/list').send({ json: {} });

    expect(copy.body.json).toEqual({
      tasks: [expect.objectContaining({ title: 'Pay rent' })],
      routines: [expect.objectContaining({ name: 'Morning routine' })],
      taskViews: taskViews.body.json,
      playlists: [expect.objectContaining({ name: 'Kitchen', entries: [] })],
      blocks: [expect.objectContaining({ name: 'Morning', entries: [] })],
      playedTracks: [{ track, playCount: 1, lastPlayedAt: playedAt }],
      labels: [expect.objectContaining({ ...tag, id: operationId, parentId: null })],
      ownSounds: [expect.objectContaining({ id: soundId, name: 'Whistle' })],
      lastTaskRuns: [],
      history: [expect.objectContaining({ timeZone: 'UTC' })],
      announcementSettings: { announcesFreeTime: false },
      defaultSound: { sound: 'magic' },
      runningDevice: phoneRuns,
    });
  });
});
