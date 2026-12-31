import { sql } from 'drizzle-orm';
import { describe, expect, it } from 'vitest';

import {
  createDeviceDatabase,
  migrateDeviceDatabase,
} from '../../_fixtures/device-data/device-database';
import { toDeviceTask } from '../../_fixtures/device-data/device-entries';
import { createOpenDeviceData } from '../../_fixtures/device-data/open-device-data';

const migrationCountWithInbox = 13;
const dentistId = '5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11';
const milkId = '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f';
const viewId = 'a1b2c3d4-0000-4000-8000-000000000001';

describe('device data of an older version of the app that has the Inbox status', () => {
  it('opens an Inbox task, and a task completed from Inbox, as Ready', async () => {
    const database = createDeviceDatabase();
    await migrateDeviceDatabase(database, migrationCountWithInbox);
    const dentist = { ...toDeviceTask(dentistId, 'inbox'), status: 'inbox' };
    const milk = {
      ...toDeviceTask(milkId, 'Buy milk'),
      status: 'done',
      statusBeforeDone: 'inbox',
    };
    database.run(sql`
      insert into task (id, position, task)
      values
        (${dentistId}, 0, ${JSON.stringify(dentist)}),
        (${milkId}, 1, ${JSON.stringify(milk)})
    `);

    await migrateDeviceDatabase(database);
    const rows = database.all<{ task: string }>(sql`select task from task order by position`);

    expect(rows.map(row => JSON.parse(row.task))).toEqual([
      { ...dentist, status: 'ready' },
      { ...milk, statusBeforeDone: 'ready' },
    ]);
  });

  it('sends the changes that still wait with Ready in place of Inbox', async () => {
    const database = createDeviceDatabase();
    await migrateDeviceDatabase(database, migrationCountWithInbox);
    const added = { type: 'createTask', request: { title: 'inbox', status: 'inbox' } };
    const saved = { type: 'updateTask', request: { id: dentistId, status: 'inbox' } };
    const undone = {
      type: 'restoreProgress',
      request: { id: milkId, status: 'done', statusBeforeDone: 'inbox', steps: [] },
    };
    const renamed = { type: 'updateTask', request: { id: milkId, title: 'Buy oat milk' } };
    database.run(sql`
      insert into outbox_entry (id, change)
      values
        ('added', ${JSON.stringify(added)}),
        ('saved', ${JSON.stringify(saved)}),
        ('undone', ${JSON.stringify(undone)}),
        ('renamed', ${JSON.stringify(renamed)})
    `);

    await migrateDeviceDatabase(database);
    const { outbox } = await createOpenDeviceData(database).whenOpen();
    const entries = await outbox.readQueuedEntries();

    expect(entries.map(entry => entry.change)).toEqual([
      { type: 'createTask', request: { title: 'inbox', status: 'ready' } },
      { type: 'updateTask', request: { id: dentistId, status: 'ready' } },
      {
        type: 'restoreProgress',
        request: { id: milkId, status: 'done', statusBeforeDone: 'ready', steps: [] },
      },
      renamed,
    ]);
  });

  it('names Ready in a view that matches Inbox and in its waiting change, and removes the conditions that leave out Inbox', async () => {
    const database = createDeviceDatabase();
    await migrateDeviceDatabase(database, migrationCountWithInbox);
    const status = { type: 'condition', property: 'status' };
    const title = { type: 'condition', property: 'title', operator: 'is', value: 'inbox' };
    const emptyGroup = { type: 'group', match: 'any', conditions: [] };
    const filter = {
      type: 'group',
      match: 'all',
      conditions: [
        { ...status, operator: 'is', value: 'inbox' },
        { ...status, operator: 'isNot', value: 'inbox' },
        title,
        { ...status, operator: 'isAnyOf', value: ['inbox', 'started', 'ready'] },
        {
          type: 'group',
          match: 'any',
          conditions: [
            { ...status, operator: 'isNoneOf', value: ['inbox', 'done'] },
            {
              type: 'group',
              match: 'all',
              conditions: [{ ...status, operator: 'isNoneOf', value: ['inbox'] }],
            },
          ],
        },
        emptyGroup,
      ],
    };
    const view = {
      id: viewId,
      createdAt: '2026-12-10T10:00:00.000Z',
      name: 'inbox',
      filter,
      sorts: [],
      manualOrder: [],
      limit: null,
    };
    const openFilter = {
      type: 'group',
      match: 'all',
      conditions: [{ ...status, operator: 'isNot', value: 'inbox' }],
    };
    const changed = {
      type: 'updateTaskView',
      request: { id: viewId, filter: openFilter, sorts: [] },
    };
    database.run(sql`
      insert into task_view (id, position, task_view) values (${viewId}, 0, ${JSON.stringify(view)})
    `);
    database.run(sql`
      insert into outbox_entry (id, change) values ('changed', ${JSON.stringify(changed)})
    `);

    await migrateDeviceDatabase(database);
    const { store, outbox } = await createOpenDeviceData(database).whenOpen();
    const entries = await outbox.readQueuedEntries();

    expect(store.readTaskViews()).toEqual([
      {
        ...view,
        filter: {
          type: 'group',
          match: 'all',
          conditions: [
            { ...status, operator: 'is', value: 'ready' },
            title,
            { ...status, operator: 'isAnyOf', value: ['ready', 'started'] },
            {
              type: 'group',
              match: 'any',
              conditions: [{ ...status, operator: 'isNoneOf', value: ['done'] }],
            },
            emptyGroup,
          ],
        },
      },
    ]);
    expect(entries.map(entry => entry.change)).toEqual([
      {
        type: 'updateTaskView',
        request: { id: viewId, filter: { type: 'group', match: 'all', conditions: [] }, sorts: [] },
      },
    ]);
  });
});
