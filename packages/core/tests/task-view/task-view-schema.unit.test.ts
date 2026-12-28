import { describe, expect, it } from 'vitest';

import {
  createTaskViewRequestSchema,
  taskViewFilterSchema,
  taskViewSortsSchema,
  updateTaskViewRequestSchema,
} from '../../src/task-view/task-view.domain';

describe('task view filter rules', () => {
  it('accepts a filter that nests 3 group levels deep', () => {
    const filter = {
      type: 'group',
      match: 'all',
      conditions: [
        {
          type: 'group',
          match: 'any',
          conditions: [
            {
              type: 'group',
              match: 'all',
              conditions: [
                { type: 'condition', property: 'status', operator: 'is', value: 'ready' },
              ],
            },
          ],
        },
      ],
    };

    expect(taskViewFilterSchema.safeParse(filter).success).toBe(true);
  });

  it('refuses a filter that nests 4 group levels deep', () => {
    const filter = {
      type: 'group',
      match: 'all',
      conditions: [
        {
          type: 'group',
          match: 'any',
          conditions: [
            {
              type: 'group',
              match: 'all',
              conditions: [{ type: 'group', match: 'any', conditions: [] }],
            },
          ],
        },
      ],
    };

    expect(taskViewFilterSchema.safeParse(filter).success).toBe(false);
  });

  it('refuses an operator that does not fit the property, such as title "is before"', () => {
    const filter = {
      type: 'group',
      match: 'all',
      conditions: [{ type: 'condition', property: 'title', operator: 'isBefore', value: 'a' }],
    };

    expect(taskViewFilterSchema.safeParse(filter).success).toBe(false);
  });

  it.each(['estimate', 'steps'])('refuses a range of %s', property => {
    const value = { lowest: 1, highest: 5 };
    const filter = {
      type: 'group',
      match: 'all',
      conditions: [{ type: 'condition', property, operator: 'isBetween', value }],
    };

    expect(taskViewFilterSchema.safeParse(filter).success).toBe(false);
  });

  it('refuses a status value that is not one of the six statuses', () => {
    const filter = {
      type: 'group',
      match: 'all',
      conditions: [{ type: 'condition', property: 'status', operator: 'is', value: 'waiting' }],
    };

    expect(taskViewFilterSchema.safeParse(filter).success).toBe(false);
  });

  it('refuses an ID list that holds no IDs', () => {
    const filter = {
      type: 'group',
      match: 'all',
      conditions: [{ type: 'condition', property: 'id', operator: 'isAnyOf', value: [] }],
    };

    expect(taskViewFilterSchema.safeParse(filter).success).toBe(false);
  });
});

describe('task view sort rules', () => {
  it('refuses a sort by the same property twice', () => {
    const sorts = [
      { property: 'due', direction: 'ascending' },
      { property: 'due', direction: 'descending' },
    ];

    expect(taskViewSortsSchema.safeParse(sorts).success).toBe(false);
  });

  it('refuses a sort by ID', () => {
    const sorts = [{ property: 'id', direction: 'ascending' }];

    expect(taskViewSortsSchema.safeParse(sorts).success).toBe(false);
  });
});

describe('task view name', () => {
  it('trims the name "  Email  " to "Email"', () => {
    expect(createTaskViewRequestSchema.parse({ name: '  Email  ' }).name).toBe('Email');
  });

  it('refuses a name with only spaces', () => {
    expect(createTaskViewRequestSchema.safeParse({ name: '   ' }).success).toBe(false);
  });

  it('refuses a name in a filter and sort update', () => {
    const request = {
      id: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f',
      name: 'Email',
      filter: { type: 'group', match: 'all', conditions: [] },
      sorts: [],
    };

    expect(updateTaskViewRequestSchema.safeParse(request).success).toBe(false);
  });
});
