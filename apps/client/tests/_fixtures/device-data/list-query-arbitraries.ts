import type { TaskListQuery } from '@run-my-day/core/task-screen';
import type { TaskView, TaskViewLimit, TaskViewSort } from '@run-my-day/core/task-view';
import fc from 'fast-check';

import { filters, taskIds } from './task-query-arbitraries';

const sortProperties: fc.Arbitrary<TaskViewSort['property']> = fc.constantFrom(
  'title',
  'status',
  'priority',
  'due',
  'repeat',
  'estimate',
  'steps',
  'createdAt',
  'skippedAt',
  'routine'
);

const directions = fc.constantFrom('ascending' as const, 'descending' as const);

const fieldSorts: fc.Arbitrary<TaskViewSort[]> = fc.uniqueArray(
  fc.record({ property: sortProperties, direction: directions }),
  { maxLength: 3, selector: sort => sort.property }
);

const sorts: fc.Arbitrary<TaskViewSort[]> = fc.oneof(
  fieldSorts,
  fc.constant<TaskViewSort[]>([{ property: 'manual', direction: 'ascending' }])
);

const manualOrders = fc.uniqueArray(fc.constantFrom(...taskIds), { maxLength: 8 });

const limits: fc.Arbitrary<TaskViewLimit> = fc.record({
  unit: fc.constantFrom('tasks' as const, 'minutes' as const),
  count: fc.integer({ min: 1, max: 20 }),
});

export const manualViews: fc.Arbitrary<TaskView> = fc.record({
  id: fc.constant('7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f'),
  createdAt: fc.constant('2026-12-01T15:00:00.000Z'),
  name: fc.constant('My order'),
  filter: filters,
  sorts: fc.constant<TaskViewSort[]>([{ property: 'manual', direction: 'ascending' }]),
  manualOrder: manualOrders,
  limit: fc.option(limits),
});

const unlimitedViews = toViews(fc.constant(null));
const limitedViews = toViews(limits);

export const unlimitedQueries = toListQueries(fc.option(unlimitedViews), unlimitedViews);

export const limitedQueries = toListQueries(limitedViews, limitedViews);

function toViews(limit: fc.Arbitrary<TaskViewLimit | null>) {
  return fc.record({ filter: filters, sorts, manualOrder: manualOrders, limit });
}

function toListQueries(
  view: fc.Arbitrary<TaskListQuery['view']>,
  countedView: ReturnType<typeof toViews>
): fc.Arbitrary<TaskListQuery> {
  return fc.record({
    view,
    search: fc.constantFrom('', '', '  ', 'ÉCOLE', 'pay', '%', '_', ' zebra ', 'nothing'),
    areDoneAndCanceledShown: fc.boolean(),
    countedViews: fc
      .array(countedView, { maxLength: 2 })
      .map(views => views.map((item, index) => ({ id: `view-${index}`, ...item }))),
  });
}
