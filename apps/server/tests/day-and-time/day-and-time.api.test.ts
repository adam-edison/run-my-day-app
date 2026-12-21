import request from 'supertest';
import { describe, expect, it } from 'vitest';

import { ClockClientFake } from '../_fakes/clock/clock-client.fake';
import { openDayAndTimeApi } from '../_fixtures/day-and-time/day-and-time-api';
import { createTestApp } from '../_fixtures/test-app.container';

describe('day and time settings API', () => {
  it('keeps each saved version with the time it took effect', async () => {
    const clockClient = new ClockClientFake(new Date('2026-12-15T09:00:00.000Z'));
    const client = openDayAndTimeApi('5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11', clockClient);
    const first = await client.post('/rpc/dayAndTime/save').send({
      json: {
        dayStartsAt: '04:00',
        timeZoneMode: 'fixed',
        timeZone: 'America/New_York',
        firstDayOfWeek: 'monday',
      },
    });
    clockClient.currentTime = new Date('2026-12-15T19:00:00.000Z');
    const second = await client.post('/rpc/dayAndTime/save').send({
      json: {
        dayStartsAt: '06:00',
        timeZoneMode: 'fixed',
        timeZone: 'America/New_York',
        firstDayOfWeek: 'monday',
      },
    });
    const history = await client.post('/rpc/dayAndTime/history').send({ json: {} });

    expect([first.status, second.status, history.status]).toEqual([200, 200, 200]);
    expect(history.body.json).toEqual([
      {
        effectiveFrom: '2026-12-15T09:00:00.000Z',
        dayStartsAt: '04:00',
        timeZoneMode: 'fixed',
        timeZone: 'America/New_York',
        firstDayOfWeek: 'monday',
      },
      {
        effectiveFrom: '2026-12-15T19:00:00.000Z',
        dayStartsAt: '06:00',
        timeZoneMode: 'fixed',
        timeZone: 'America/New_York',
        firstDayOfWeek: 'monday',
      },
    ]);
  });

  it('stores the alias Asia/Calcutta as Asia/Kolkata', async () => {
    const clockClient = new ClockClientFake(new Date('2026-12-15T09:00:00.000Z'));
    const client = openDayAndTimeApi('5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11', clockClient);
    const save = await client.post('/rpc/dayAndTime/save').send({
      json: {
        dayStartsAt: '04:00',
        timeZoneMode: 'fixed',
        timeZone: 'Asia/Calcutta',
        firstDayOfWeek: 'sunday',
      },
    });

    expect(save.status).toBe(200);
    expect(save.body.json).toEqual({
      effectiveFrom: '2026-12-15T09:00:00.000Z',
      dayStartsAt: '04:00',
      timeZoneMode: 'fixed',
      timeZone: 'Asia/Kolkata',
      firstDayOfWeek: 'sunday',
    });
  });

  it('stores Etc/UTC as UTC', async () => {
    const clockClient = new ClockClientFake(new Date('2026-12-15T09:00:00.000Z'));
    const client = openDayAndTimeApi('5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11', clockClient);
    const save = await client.post('/rpc/dayAndTime/save').send({
      json: {
        dayStartsAt: '04:00',
        timeZoneMode: 'automatic',
        timeZone: 'Etc/UTC',
        firstDayOfWeek: 'monday',
      },
    });

    expect(save.status).toBe(200);
    expect(save.body.json).toEqual({
      effectiveFrom: '2026-12-15T09:00:00.000Z',
      dayStartsAt: '04:00',
      timeZoneMode: 'automatic',
      timeZone: 'UTC',
      firstDayOfWeek: 'monday',
    });
  });

  it('refuses a time zone that is not in the list and keeps the history empty', async () => {
    const clockClient = new ClockClientFake(new Date('2026-12-15T09:00:00.000Z'));
    const client = openDayAndTimeApi('5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11', clockClient);
    const save = await client.post('/rpc/dayAndTime/save').send({
      json: {
        dayStartsAt: '04:00',
        timeZoneMode: 'fixed',
        timeZone: 'Mars/Olympus_Mons',
        firstDayOfWeek: 'monday',
      },
    });
    const history = await client.post('/rpc/dayAndTime/history').send({ json: {} });

    expect([save.status, history.status]).toEqual([400, 200]);
    expect(history.body.json).toEqual([]);
  });

  it('refuses to save the settings without a session', async () => {
    const client = request.agent(createTestApp()).set('X-CSRF-Token', 'orpc');
    const save = await client.post('/rpc/dayAndTime/save').send({
      json: {
        dayStartsAt: '04:00',
        timeZoneMode: 'fixed',
        timeZone: 'America/New_York',
        firstDayOfWeek: 'monday',
      },
    });

    expect(save.status).toBe(401);
  });
});
