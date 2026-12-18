import { screen, userEvent, within } from '@testing-library/react-native';

import { createRoutineClients, toRoutine, toTask } from '../routine/routine-editor';

export function toTabata() {
  const [first] = toTask('tabata', 'Tabata', [15]).steps;
  const work = { ...first!, id: 'work', title: 'Work', estimateSeconds: 300, loopCount: 3 };
  const rest = { ...first!, id: 'rest', title: 'Rest', estimateSeconds: 300 };
  return { ...toTask('tabata', 'Tabata', []), steps: [work, rest] };
}

export function createOutlineClients() {
  const tabata = toTabata();
  const stretch = toTask('stretch', 'Stretch', [5]);
  const circuit = toRoutine('circuit', 'Circuit', [tabata]);
  const morning = toRoutine('morning', 'Morning routine', [circuit, stretch]);
  return createRoutineClients([morning, circuit], [tabata, stretch]).clients;
}

export function getDialog() {
  return screen.getAllByLabelText('Outline').find(node => node.props.role === 'dialog')!;
}

export function toLineNames(dialog: ReturnType<typeof getDialog>) {
  return within(dialog)
    .getAllByRole('button')
    .map(button => button.props.accessibilityLabel as string)
    .filter(name => name !== 'Close outline');
}

export function toHereLines(dialog: ReturnType<typeof getDialog>) {
  return within(dialog)
    .getAllByRole('button')
    .filter(button => button.props['aria-current'] === 'location');
}

export function toCrumbNames() {
  return within(screen.getByLabelText('Breadcrumbs'))
    .getAllByRole('link')
    .map(link => within(link).getByText(/./).props.children);
}

export async function toMarkedStepTitles() {
  const titles = await screen.findAllByLabelText(/^Step \d$/);
  return titles
    .filter(title => toStepRow(title)?.props['aria-current'] === 'step')
    .map(title => title.props.value);
}

export async function openOutline(user: ReturnType<typeof userEvent.setup>) {
  await user.press(await screen.findByRole('button', { name: 'Outline' }));
  await screen.findByRole('button', { name: 'Close outline' });
  return getDialog();
}

function toStepRow(node: ReturnType<typeof screen.getByLabelText>) {
  let row: typeof node.parent = node.parent;
  while (row !== null && row.props.role !== 'listitem') {
    row = row.parent;
  }
  return row;
}
