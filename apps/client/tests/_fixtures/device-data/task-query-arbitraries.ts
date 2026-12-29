import type { Repeat, Task } from '@run-my-day/core/task';
import type { TaskListQuery } from '@run-my-day/core/task-screen';
import type {
  TaskView,
  TaskViewCondition,
  TaskViewGroup,
  TaskViewLimit,
  TaskViewProperty,
  TaskViewSort,
} from '@run-my-day/core/task-view';
import { taskViewFieldSet } from '@run-my-day/core/task-view-builder';
import type { ListOperatorChoice, ListValueKind } from '@run-my-day/core/list-query';
import fc from 'fast-check';

import { categoryIds, tagIds } from './label-arbitraries';

const taskIds = Array.from(
  { length: 12 },
  (_, index) => `5d8c6b0e-8d3a-4a43-8d2e-${String(index).padStart(12, '0')}`
);

const words = fc.constantFrom(
  'École',
  'école',
  'ecole',
  'Straße',
  'İzmir',
  'zebra',
  'Zebra',
  '10 plants',
  '9 plants',
  '100%',
  'a_b',
  '-dash',
  '"quoted"',
  'Pay rent',
  'pay'
);

const titles = fc.array(words, { minLength: 1, maxLength: 2 }).map(parts => parts.join(' '));

const dates = fc.integer({ min: 10, max: 28 }).map(day => `2026-12-${day}`);

const dues = fc.record({
  date: dates,
  time: fc.constantFrom(null, '02:30', '09:00', '23:30'),
  isOptional: fc.boolean(),
});

const repeats: fc.Arbitrary<Repeat | null> = fc.constantFrom(null, {
  type: 'dueDates',
  rule: { frequency: 'daily', interval: 2, skipWeekends: false },
  ifMissed: 'oweAll',
  ends: { type: 'onDate', date: '2026-12-17' },
});

const steps = fc.record({
  id: fc.uuid(),
  title: titles,
  estimateSeconds: fc.constantFrom(60, 300, 900),
  loopCount: fc.constantFrom(1, 2),
  waitForDone: fc.constant(false),
  groupId: fc.constant(null),
  status: fc.constant('ready' as const),
  timeSpentSeconds: fc.constant(null),
  finishedRounds: fc.constant(0),
  finishedLoops: fc.constant(0),
});

const statuses: fc.Arbitrary<Task['status']> = fc.constantFrom(
  'ready',
  'started',
  'done',
  'canceled',
  'archived'
);

const priorities: fc.Arbitrary<Task['priority']> = fc.constantFrom(
  'none',
  'low',
  'medium',
  'high',
  'urgent'
);

const createdMoments = fc.constantFrom(
  '2026-12-09T08:59:59.999Z',
  '2026-12-09T09:00:00.000Z',
  '2026-12-10T03:00:00.000Z',
  '2026-12-12T18:00:00.000Z'
);

const taskFields = fc.record({
  createdAt: createdMoments,
  lastCompletedAt: fc.constant(null),
  completionCount: fc.constant(0),
  status: statuses,
  priority: priorities,
  categoryId: fc.option(categoryIds),
  tagIds: fc.uniqueArray(tagIds, { maxLength: 2 }),
  notes: fc.constant(''),
  title: titles,
  due: fc.option(dues),
  repeat: repeats,
  groups: fc.constant<Task['groups']>([]),
  steps: fc.array(steps, { minLength: 1, maxLength: 3 }),
});

export const taskLists: fc.Arbitrary<Task[]> = fc
  .array(taskFields, { minLength: 1, maxLength: taskIds.length })
  .map(fields => fields.map((task, index) => ({ ...task, id: taskIds[index] ?? '' })));

const idLists = fc.uniqueArray(fc.constantFrom(...taskIds), { minLength: 1, maxLength: 5 });

const relativeDates = fc.integer({ min: -9, max: 9 }).map(daysFromToday => ({ daysFromToday }));

const properties: fc.Arbitrary<TaskViewProperty> = fc.constantFrom(
  'title',
  'status',
  'priority',
  'category',
  'tags',
  'due',
  'repeat',
  'estimate',
  'steps',
  'createdAt',
  'id',
  'routine'
);

const conditions: fc.Arbitrary<TaskViewCondition> = properties.chain(property => {
  const { operators, options } = taskViewFieldSet.fields[property];
  const choices = fc.constantFrom(...operators);
  return choices.chain(choice => toCondition(property, choice, options));
});

const thirdGroups = toGroups(conditions);

const secondGroups = toGroups(fc.oneof(conditions, thirdGroups));

const filters = toGroups(fc.oneof(conditions, secondGroups));

const sortProperties: fc.Arbitrary<TaskViewSort['property']> = fc.constantFrom(
  'title',
  'status',
  'priority',
  'due',
  'repeat',
  'estimate',
  'steps',
  'createdAt',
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

const limits: fc.Arbitrary<TaskViewLimit | null> = fc.option(
  fc.record({
    unit: fc.constantFrom('tasks' as const, 'steps' as const, 'minutes' as const),
    count: fc.integer({ min: 1, max: 20 }),
  })
);

export const manualViews: fc.Arbitrary<TaskView> = fc.record({
  id: fc.constant('7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f'),
  createdAt: fc.constant('2026-12-01T15:00:00.000Z'),
  name: fc.constant('My order'),
  filter: filters,
  sorts: fc.constant<TaskViewSort[]>([{ property: 'manual', direction: 'ascending' }]),
  manualOrder: manualOrders,
  limit: limits,
});

export const listQueries: fc.Arbitrary<TaskListQuery> = fc.record({
  view: fc.option(fc.record({ filter: filters, sorts, manualOrder: manualOrders, limit: limits })),
  search: fc.constantFrom('', '', '  ', 'ÉCOLE', 'pay', '%', '_', ' zebra ', 'nothing'),
  areDoneAndCanceledShown: fc.boolean(),
  countedViews: fc
    .array(fc.record({ filter: filters, sorts, manualOrder: manualOrders, limit: limits }), {
      maxLength: 2,
    })
    .map(views => views.map((view, index) => ({ id: `view-${index}`, ...view }))),
});

function toGroups(items: fc.Arbitrary<TaskViewGroup['conditions'][number]>) {
  return fc.record({
    type: fc.constant('group' as const),
    match: fc.constantFrom('all' as const, 'any' as const),
    conditions: fc.array(items, { maxLength: 3 }),
  });
}

function toCondition(
  property: TaskViewProperty,
  { operator, valueKind }: ListOperatorChoice,
  options: readonly string[]
): fc.Arbitrary<TaskViewCondition> {
  const condition = { type: 'condition' as const, property, operator };

  if (valueKind === 'none' || valueKind === 'numberRange') {
    return fc.constant(condition);
  }

  const option = fc.constantFrom(...(options.length === 0 ? [''] : options));
  const values: Record<
    Exclude<ListValueKind, 'none' | 'numberRange'>,
    fc.Arbitrary<TaskViewCondition['value']>
  > = {
    text: fc.oneof(words, fc.constantFrom('', 'E', 'ZEBRA', 'plants', '%', '_')),
    number: fc.constantFrom(0, 1, 2, 60, 300, 600, 1200),
    date: fc.oneof(dates, relativeDates),
    option,
    options: fc.uniqueArray(option, { minLength: 1, maxLength: 3 }),
    boolean: fc.boolean(),
    ids: idLists,
    values: fc.uniqueArray(property === 'category' ? categoryIds : tagIds, { minLength: 1 }),
  };
  return values[valueKind].map(value => ({ ...condition, value }));
}
