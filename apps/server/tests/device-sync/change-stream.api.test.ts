import { afterEach, describe, expect, it, vi } from 'vitest';

import { HeldDatabaseClientFake } from '../_fakes/database/held-database-client.fake';
import { openDevice, startListeningServer } from '../_fixtures/device-sync/listening-server';

const userId = '5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11';

afterEach(() => {
  vi.useRealTimers();
});

describe('the stream of changes from other devices', () => {
  it('tells the phone about a rename on the laptop, and does not tell the laptop', async () => {
    const origin = await startListeningServer();
    const laptop = openDevice(origin, { userId, clientId: 'laptop' });
    const phone = openDevice(origin, { userId, clientId: 'phone' });
    const { id } = await laptop.createTask('Pay rent');
    const phoneSignals = await phone.watchChanges();
    const laptopSignals = await laptop.watchChanges();

    await laptop.send('tasks/update', { id, title: 'Pay March rent' });
    await vi.waitFor(() => expect(phoneSignals).toHaveLength(2));
    await phone.send('tasks/update', { id, title: 'Pay April rent' });
    await vi.waitFor(() => expect(laptopSignals).toHaveLength(2));

    expect(phoneSignals).toEqual([{ type: 'alive' }, { type: 'changed', area: 'copy' }]);
    expect(laptopSignals).toEqual([{ type: 'alive' }, { type: 'changed', area: 'copy' }]);
  });

  it('tells every device about a change from an older app, which sends no device ID', async () => {
    const origin = await startListeningServer();
    const phone = openDevice(origin, { userId, clientId: 'phone' });
    const olderApp = openDevice(origin, { userId, clientId: '' });
    const signals = await phone.watchChanges();

    await olderApp.createTask('Pay rent');

    await vi.waitFor(() =>
      expect(signals).toEqual([{ type: 'alive' }, { type: 'changed', area: 'copy' }])
    );
  });

  it('tells the phone about a new comment as a change of the comments', async () => {
    const origin = await startListeningServer();
    const laptop = openDevice(origin, { userId, clientId: 'laptop' });
    const phone = openDevice(origin, { userId, clientId: 'phone' });
    const { id } = await laptop.createTask('Fix sink');
    const signals = await phone.watchChanges();

    await laptop.send('taskComments/add', {
      taskId: id,
      text: 'Bought the tube',
      operationId: '0b1c2d3e-4f5a-4b6c-8d7e-9f0a1b2c3d4e',
      editEventId: null,
    });

    await vi.waitFor(() =>
      expect(signals).toEqual([{ type: 'alive' }, { type: 'changed', area: 'comments' }])
    );
  });

  it('tells the phone about a play on the laptop', async () => {
    const origin = await startListeningServer();
    const laptop = openDevice(origin, { userId, clientId: 'laptop' });
    const phone = openDevice(origin, { userId, clientId: 'phone' });
    const signals = await phone.watchChanges();

    await laptop.send('trackPlays/record', {
      id: 'c1b2c3d4-0000-4000-8000-000000000002',
      playedAt: '2026-12-10T09:00:00.000Z',
      track: {
        title: 'Second Cup',
        artist: 'Lumen Trio',
        album: 'Daylight',
        lengthInSeconds: 206,
        fileName: 'second-cup.mp3',
      },
    });

    await vi.waitFor(() =>
      expect(signals).toEqual([{ type: 'alive' }, { type: 'changed', area: 'copy' }])
    );
  });

  it('sends no signal for a refused save, a read, or a change of another user', async () => {
    const origin = await startListeningServer();
    const laptop = openDevice(origin, { userId, clientId: 'laptop' });
    const phone = openDevice(origin, { userId, clientId: 'phone' });
    const { id } = await laptop.createTask('Pay rent');
    const signals = await phone.watchChanges();
    const stranger = openDevice(origin, {
      userId: '6e9d7c1f-9e4b-4b54-9e3f-1b2a5a8b0d22',
      clientId: 'tablet',
    });

    const refused = await laptop.send('tasks/update', { id, title: '   ' });
    await laptop.send('tasks/list', {});
    await stranger.createTask('Water plants');
    const signalsBefore = [...signals];
    await laptop.send('taskComments/add', {
      taskId: id,
      text: 'Paid',
      operationId: '1c2d3e4f-5a6b-4c7d-8e9f-0a1b2c3d4e5f',
      editEventId: null,
    });
    await vi.waitFor(() => expect(signals.length).toBeGreaterThan(1));

    expect(refused.status).toBe(400);
    expect(signalsBefore).toEqual([{ type: 'alive' }]);
    expect(signals).toEqual([{ type: 'alive' }, { type: 'changed', area: 'comments' }]);
  });

  it('sends the signal only after the save is finished', async () => {
    const databaseClient = new HeldDatabaseClientFake();
    const origin = await startListeningServer({ databaseClient });
    const laptop = openDevice(origin, { userId, clientId: 'laptop' });
    const phone = openDevice(origin, { userId, clientId: 'phone' });
    const { id } = await laptop.createTask('Pay rent');
    const signals = await phone.watchChanges();
    databaseClient.holdCommits();

    const save = laptop.send('tasks/update', { id, title: 'Pay March rent' });
    await vi.waitFor(() => expect(databaseClient.heldCommitCount).toBe(1));
    const signalsBeforeCommit = [...signals];
    databaseClient.commitHeld();
    await save;

    expect(signalsBeforeCommit).toEqual([{ type: 'alive' }]);
    await vi.waitFor(() =>
      expect(signals).toEqual([{ type: 'alive' }, { type: 'changed', area: 'copy' }])
    );
  });

  it.each([
    ['routines/create', { name: 'Morning routine' }],
    ['taskViews/create', { name: 'Errands' }],
    [
      'dayAndTime/save',
      {
        dayStartsAt: '04:00',
        timeZoneMode: 'fixed',
        timeZone: 'Europe/Paris',
        firstDayOfWeek: 'monday',
      },
    ],
    [
      'activityLog/recordRunStart',
      {
        runId: '9d1e2f3a-4b5c-4d6e-8f7a-0b1c2d3e4f5a',
        routineId: '2a3b4c5d-6e7f-4a8b-9c0d-1e2f3a4b5c6d',
        routineName: 'Morning routine',
        startedAt: '2026-12-10T07:00:00.000Z',
      },
    ],
  ])('sends one signal to the phone after %s on the laptop', async (procedure, change) => {
    const origin = await startListeningServer();
    const laptop = openDevice(origin, { userId, clientId: 'laptop' });
    const phone = openDevice(origin, { userId, clientId: 'phone' });
    const signals = await phone.watchChanges();

    const response = await laptop.send(procedure, change);

    expect(response.status).toBe(200);
    await vi.waitFor(() =>
      expect(signals).toEqual([{ type: 'alive' }, { type: 'changed', area: 'copy' }])
    );
  });

  it('opens a stream without a database transaction', async () => {
    const databaseClient = new HeldDatabaseClientFake();
    const origin = await startListeningServer({ databaseClient });
    const phone = openDevice(origin, { userId, clientId: 'phone' });
    databaseClient.holdCommits();

    const signals = await phone.watchChanges();

    expect(signals).toEqual([{ type: 'alive' }]);
    expect(databaseClient.heldCommitCount).toBe(0);
  });

  it('sends a sign of life every 15 seconds', async () => {
    vi.useFakeTimers({ toFake: ['setInterval', 'clearInterval'] });
    const origin = await startListeningServer();
    const phone = openDevice(origin, { userId, clientId: 'phone' });
    const signals = await phone.watchChanges();

    vi.advanceTimersByTime(14_999);
    const signalsBefore = [...signals];
    vi.advanceTimersByTime(1);

    expect(signalsBefore).toEqual([{ type: 'alive' }]);
    await vi.waitFor(() => expect(signals).toEqual([{ type: 'alive' }, { type: 'alive' }]));
  });

  it('stops the timers of a stream when its device disconnects', async () => {
    vi.useFakeTimers({ toFake: ['setInterval', 'clearInterval'] });
    const origin = await startListeningServer();
    const phone = openDevice(origin, { userId, clientId: 'phone' });
    const timersBefore = vi.getTimerCount();
    await phone.watchChanges();
    const timersWhileOpen = vi.getTimerCount();

    phone.disconnect();

    expect(timersWhileOpen).toBeGreaterThan(timersBefore);
    await vi.waitFor(() => expect(vi.getTimerCount()).toBe(timersBefore));
  });

  it('refuses the stream without a session', async () => {
    const origin = await startListeningServer();
    const signedOut = openDevice(origin, { userId: '', clientId: 'phone' });

    const response = await signedOut.send('deviceSync/watchChanges', {});

    expect(response.status).toBe(401);
  });
});
