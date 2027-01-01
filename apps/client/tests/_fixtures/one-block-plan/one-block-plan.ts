import { screen } from '@testing-library/react-native';

import { toBlock } from '../block/block-pages';
import { timed } from '../day-timeline/day-pages';
import { openSchedule } from '../plan-view/schedule-page';
import { toRoutine, toTask } from '../routine/routine-editor';
import { toTaskView } from '../task-view/task-view';

export const morningId = '0b6a5c1e-2f3d-4e5a-8b7c-9d0e1f2a3b4c';

export const morningPlan = `/blocks/${morningId}/plan`;

export const stretchId = '3f0a9e52-7f43-4a53-9d0e-1c5b8a6d2e01';

export const dishesId = '9c4e2d71-5b6a-4f08-8e3d-2a7b1c9f0d42';

const callFilter = {
  type: 'condition' as const,
  property: 'title' as const,
  operator: 'contains' as const,
  value: 'Call',
};

const callsId = '7d2bb3d7-0f1c-4b4c-9d8d-1d7f7a0c2f11';

export function toMorning() {
  const stretch = toTask('stretch', 'Stretch', [20]);
  const bank = {
    ...toTask('bank', 'Call the bank', [25]),
    due: { date: '2026-12-28', time: null, isOptional: false },
  };
  const dishes = toTask('dishes', 'Dishes', [15]);
  const entries = [
    { id: 'stretching', routineId: stretchId },
    { id: 'calls', taskViewId: callsId },
    { id: 'washing', routineId: dishesId },
  ];
  const calls = toTaskView(callsId, 'Calls');
  return {
    blocks: [toBlock('Morning', { id: morningId, entries })],
    routines: [
      toRoutine(stretchId, 'Stretch routine', [stretch]),
      toRoutine(dishesId, 'Dishes routine', [dishes]),
    ],
    taskViews: [{ ...calls, filter: { ...calls.filter, conditions: [callFilter] } }],
    tasks: [stretch, bank, dishes],
    events: [
      timed('Morning', '2026-12-28T07:00', '2026-12-28T07:30'),
      timed('Morning', '2026-12-30T07:00', '2026-12-30T08:00'),
    ],
  };
}

export async function openMorningPlan(
  items: Parameters<typeof openSchedule>[0] = {},
  address = morningPlan
) {
  return openSchedule({ daysAhead: 14, ...toMorning(), ...items }, address);
}

export function readPlan(): string[] {
  const list = screen.getByLabelText('Planned work');
  return list
    .queryAll(({ props }) => ['heading', 'link'].includes(String(props.role)))
    .map(({ props }) => String(props['aria-label'] ?? props.accessibilityLabel));
}
