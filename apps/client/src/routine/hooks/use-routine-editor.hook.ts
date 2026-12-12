import type { Routine } from '@run-my-day/core/routine';
import {
  addEntryDraft,
  changeEntryLoopCountDraft,
  createRoutineEditorMachine,
  type EntryContent,
  type EntryDraft,
  hasRoutineChanges,
  moveEntryDraft,
  removeEntryDraft,
  type RoutineEditorState,
  toEntryDrafts,
} from '@run-my-day/core/routine-editor';
import type { Task } from '@run-my-day/core/task';
import { useMachine } from '@xstate/react';
import { useEffect, useRef, useState } from 'react';

import { useAppClients } from '../../app.context';

export function useRoutineEditor(id: string, onDone: () => void) {
  const [name, setName] = useState('');
  const [entries, setEntries] = useState<EntryDraft[]>([]);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [routines, setRoutines] = useState<Routine[]>([]);
  const [savedRoutine, setSavedRoutine] = useState<Routine | null>(null);
  const addedEntryCount = useRef(0);

  const { routineApi, taskApi } = useAppClients();
  const [machine] = useState(() =>
    createRoutineEditorMachine(
      { routineApi, taskApi },
      {
        fillRoutine: (routine: Routine, loadedTasks: Task[], loadedRoutines: Routine[]) => {
          setSavedRoutine(routine);
          setName(routine.name);
          const drafts = toEntryDrafts(routine.entries);
          setEntries(drafts);
          setTasks(loadedTasks);
          setRoutines(loadedRoutines);
        },
      },
      { id }
    )
  );
  const [snapshot, send, actor] = useMachine(machine);
  const phase = snapshot.value;
  const { nameError, entriesError, rejection, isSaveUnconfirmed } = snapshot.context;
  const state: RoutineEditorState = {
    phase,
    name,
    entries,
    tasks,
    routines,
    nameError,
    entriesError,
    rejection,
    isSaveUnconfirmed,
  };

  useEffect(() => {
    if (phase === 'done') {
      onDone();
    }
  }, [phase, onDone]);

  const hasChanges = savedRoutine !== null && hasRoutineChanges(savedRoutine, { name, entries });

  return {
    state,
    hasChanges,
    retryLoad(): void {
      send({ type: 'retried' });
    },
    changeName(value: string): void {
      const current = actor.getSnapshot();

      if (current.value === 'ready') {
        setName(value);
        send({ type: 'nameChanged' });
      }
    },
    addEntry(content: EntryContent): void {
      const current = actor.getSnapshot();

      if (current.value === 'ready') {
        addedEntryCount.current += 1;
        const added = addEntryDraft(entries, content, `new-${addedEntryCount.current}`);
        setEntries(added);
        send({ type: 'entriesChanged' });
      }
    },
    moveEntry(key: string, toIndex: number): void {
      const current = actor.getSnapshot();

      if (current.value === 'ready') {
        const moved = moveEntryDraft(entries, key, toIndex);
        setEntries(moved);
        send({ type: 'entriesChanged' });
      }
    },
    changeEntryLoopCount(key: string, loopCount: number): void {
      const current = actor.getSnapshot();

      if (current.value === 'ready') {
        const looped = changeEntryLoopCountDraft(entries, key, loopCount);
        setEntries(looped);
        send({ type: 'entriesChanged' });
      }
    },
    removeEntry(key: string): void {
      const current = actor.getSnapshot();

      if (current.value === 'ready') {
        const remaining = removeEntryDraft(entries, key);
        setEntries(remaining);
        send({ type: 'entriesChanged' });
      }
    },
    saveRoutine(): void {
      send({ type: 'submitted', name, entries });
    },
    requestLeave(): void {
      send({ type: 'leaveRequested', hasChanges });
    },
    cancelLeave(): void {
      send({ type: 'leaveCanceled' });
    },
    discardChanges(): void {
      send({ type: 'changesDiscarded' });
    },
  };
}
