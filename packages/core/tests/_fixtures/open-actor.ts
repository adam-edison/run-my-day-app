import { expect, onTestFinished, vi } from 'vitest';
import { type AnyMachineSnapshot, type AnyStateMachine, createActor } from 'xstate';

export async function startOpenActor<Machine extends AnyStateMachine>(machine: Machine) {
  const actor = createActor(machine);
  actor.start();
  onTestFinished(() => {
    actor.stop();
  });
  await vi.waitFor(() => {
    const snapshot: AnyMachineSnapshot = actor.getSnapshot();
    expect(snapshot.matches('open')).toBe(true);
  });
  return actor;
}
