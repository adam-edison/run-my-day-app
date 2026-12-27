import { act, userEvent, within } from '@testing-library/react-native';
import { screen } from 'expo-router/testing-library';

import { AuthenticationFake } from '../../_fakes/authentication/authentication.fake';
import { SessionFake } from '../../_fakes/authentication/session.fake';
import { openSignedInScreens } from '../../_fixtures/authentication/app-routes';
import { toCrumbNames } from '../../_fixtures/outline/outline-screen';
import { createRoutineClients, toRoutine, toTask } from '../../_fixtures/routine/routine-editor';
import { openTasks } from '../../_fixtures/task/task-routes';

describe('breadcrumbs', () => {
  it('shows the path to a task in a nested routine, and goes back to a pressed crumb', async () => {
    const wipe = toTask('wipe', 'Wipe counters', [5]);
    const kitchen = toRoutine('kitchen', 'Kitchen routine', [wipe]);
    const house = toRoutine('house', 'House reset', [kitchen]);
    const { clients } = createRoutineClients([kitchen, house], [wipe]);
    await openTasks(clients, '/routines/house');
    const user = userEvent.setup();

    await user.press(await screen.findByRole('link', { name: /^Kitchen routine, Included/ }));
    await user.press(await screen.findByRole('link', { name: 'Wipe counters, 5 min' }));
    await screen.findByDisplayValue('Wipe counters');
    expect(toCrumbNames()).toEqual(['Routines', 'House reset', 'Kitchen routine']);

    const trail = within(screen.getByLabelText('Breadcrumbs'));
    await user.press(trail.getByRole('link', { name: 'Kitchen routine' }));
    await screen.findByDisplayValue('Kitchen routine');
    expect(toCrumbNames()).toEqual(['Routines', 'House reset']);

    await user.press(screen.getByRole('button', { name: 'Back to House reset' }));
    await screen.findByDisplayValue('House reset');
    expect(toCrumbNames()).toEqual(['Routines']);

    await user.press(screen.getByRole('link', { name: 'Routines' }));
    expect(await screen.findByLabelText('All routines, 2 routines')).toBeOnTheScreen();
    expect(screen).toHavePathname('/routines');
  });

  it('reads the trail from the address, and leaves out a routine that no longer exists', async () => {
    const kitchen = toRoutine('kitchen', 'Kitchen routine', []);
    const house = toRoutine('house', 'House reset', [kitchen]);
    const { clients } = createRoutineClients([kitchen, house], []);
    await openTasks(clients, '/routines/kitchen?trail=gone-routine,house');
    const user = userEvent.setup();

    const houseCrumb = await screen.findByRole('link', { name: 'House reset' });
    expect(toCrumbNames()).toEqual(['Routines', 'House reset']);
    await user.press(houseCrumb);

    expect(await screen.findByDisplayValue('House reset')).toBeOnTheScreen();
    expect(toCrumbNames()).toEqual(['Routines']);
  });

  it('starts at Tasks for a task from the task list, and asks before a crumb leaves an empty title', async () => {
    const wipe = toTask('wipe', 'Wipe counters', [5]);
    const { clients, taskApi } = createRoutineClients([], [wipe]);
    await openTasks(clients, '/tasks');
    const user = userEvent.setup();
    await user.press(await screen.findByRole('link', { name: 'Wipe counters' }));
    const title = await screen.findByDisplayValue('Wipe counters');
    expect(toCrumbNames()).toEqual(['Tasks']);

    await user.clear(title);
    await user.press(screen.getByRole('link', { name: 'Tasks' }));
    expect(screen.getByText('Leave without your unsaved changes?')).toBeOnTheScreen();
    await user.press(screen.getByRole('button', { name: 'Leave without them' }));

    expect(await screen.findByRole('link', { name: 'Wipe counters' })).toBeOnTheScreen();
    expect(screen).toHavePathname('/tasks');
    expect(taskApi.savedRequests).toEqual([]);
  });

  it('brings back the trail after signing in again', async () => {
    const credentials = { email: 'ada@example.com', password: 'a-long-test-password' };
    const session = new SessionFake('signed-in');
    const authentication = new AuthenticationFake([credentials]);
    const kitchen = toRoutine('kitchen', 'Kitchen routine', []);
    const house = toRoutine('house', 'House reset', [kitchen]);
    const { clients } = createRoutineClients([kitchen, house], [], { authentication, session });
    const user = userEvent.setup();
    await openSignedInScreens(clients, '/routines/kitchen?trail=house');
    await screen.findByRole('link', { name: 'House reset' });

    await act(async () => session.publish('signed-out'));
    await user.type(await screen.findByLabelText('Email'), credentials.email);
    await user.type(screen.getByLabelText('Password'), credentials.password);
    await user.press(screen.getByRole('button', { name: 'Sign in' }));
    await act(async () => session.publish('signed-in'));

    expect(await screen.findByRole('link', { name: 'House reset' })).toBeOnTheScreen();
    expect(toCrumbNames()).toEqual(['Routines', 'House reset']);
    expect(screen).toHavePathnameWithParams('/routines/kitchen?trail=house');
  });
});
