import { describe, expect, it } from 'vitest';

import { signUpAgent } from '../_fixtures/authentication/authentication-app';
import { createDatabaseAppContainer } from '../_fixtures/test-app.container';

describe('repeated routine creates with PostgreSQL', () => {
  it('keeps one routine with the operation ID as its ID when a create is sent twice', async () => {
    const app = createDatabaseAppContainer().cradle.appRouter.createApp();
    const client = await signUpAgent(app, '203.0.113.210');
    const operationId = '6f5e4d3c-2b1a-4098-8f7e-6d5c4b3a2190';

    const first = await client.post('/api/routines').send({ name: 'Morning routine', operationId });
    const second = await client
      .post('/api/routines')
      .send({ name: 'Morning routine', operationId });
    const list = await client.get('/api/routines');

    expect([first.status, second.status]).toEqual([200, 200]);
    expect(second.body).toEqual(first.body);
    expect(list.body).toEqual([
      {
        id: operationId,
        createdAt: first.body.createdAt,
        name: 'Morning routine',
        announcesStart: true,
        announcesEnd: true,
        announcementMusic: 'lower',
        loweredMusicPercent: 40,
        rewindsMusic: false,
        isArchived: false,
        lastRunAt: null,
        entries: [],
      },
    ]);
  });

  it('gives each user their own routine when two users send the same operation ID', async () => {
    const app = createDatabaseAppContainer().cradle.appRouter.createApp();
    const alice = await signUpAgent(app, '203.0.113.211');
    const bob = await signUpAgent(app, '203.0.113.212');
    const operationId = '7a6b5c4d-3e2f-4a1b-9c8d-7e6f5a4b3c21';

    const aliceCreate = await alice.post('/api/routines').send({ name: 'Morning', operationId });
    const bobCreate = await bob.post('/api/routines').send({ name: 'Evening', operationId });
    const aliceList = await alice.get('/api/routines');
    const bobList = await bob.get('/api/routines');

    expect([aliceCreate.status, bobCreate.status]).toEqual([200, 200]);
    expect(aliceList.body).toEqual([{ ...aliceCreate.body, name: 'Morning' }]);
    expect(bobList.body).toEqual([{ ...bobCreate.body, name: 'Evening' }]);
  });
});
