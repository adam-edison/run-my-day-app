import { assertEvent, assign, createActor, enqueueActions, fromPromise, setup } from 'xstate';

import { type CreateTaskRequest, type Task, taskTitleSchema } from '../task/task.domain';
import {
  type CreateTaskResult,
  initialTaskScreenContents,
  type TaskScreenActors,
  type TaskScreenMachineTypes,
  type TaskScreenState,
  type TaskScreenStore,
} from './task-screen.domain';

const taskScreenMachine = setup({
  types: {} as TaskScreenMachineTypes,
  actors: {
    loadTasks: fromPromise<Task[]>(missingImplementation),
    createTask: fromPromise<CreateTaskResult, CreateTaskRequest>(missingImplementation),
  },
}).createMachine({
  context: initialTaskScreenContents,
  initial: 'loading',
  states: {
    loading: {
      invoke: {
        src: 'loadTasks',
        onDone: {
          target: 'ready',
          actions: assign({ tasks: ({ event }) => event.output }),
        },
        onError: 'loadFailed',
      },
    },
    loadFailed: { on: { refreshed: 'loading' } },
    ready: {
      on: {
        titleChanged: {
          actions: assign({
            title: ({ event }) => event.title,
            titleError: null,
            saveRejection: null,
          }),
        },
        submitted: {
          actions: enqueueActions(({ context, enqueue }) => {
            const title = taskTitleSchema.safeParse(context.title);
            if (title.success) {
              enqueue.raise({ type: 'titleValidated', request: { title: title.data } });
              return;
            }
            enqueue.assign({
              titleError: title.error.issues[0]?.message ?? 'Enter a valid title.',
            });
          }),
        },
        titleValidated: { target: 'saving', actions: assign({ saveRejection: null }) },
      },
    },
    saving: {
      invoke: {
        src: 'createTask',
        input: ({ event }) => {
          assertEvent(event, 'titleValidated');
          return event.request;
        },
        onDone: {
          target: 'ready',
          actions: assign(({ context, event }) => {
            const result = event.output;
            if ('rejection' in result) {
              return { saveRejection: result.rejection };
            }
            return { title: '', titleError: null, tasks: mergeTask(context.tasks, result.task) };
          }),
        },
        onError: 'saveUnconfirmed',
      },
    },
    saveUnconfirmed: { on: { refreshed: 'loading' } },
  },
});

export function createTaskScreenStore(actors: TaskScreenActors): TaskScreenStore {
  const machine = taskScreenMachine.provide({
    actors: {
      loadTasks: fromPromise(({ signal }) => actors.loadTasks(signal)),
      createTask: fromPromise(({ input, signal }) => actors.createTask(input, signal)),
    },
  });
  const listeners = new Set<() => void>();
  let actor = createActor(machine);
  const initialSnapshot: TaskScreenState = { phase: 'loading', ...initialTaskScreenContents };
  let snapshot = initialSnapshot;

  return {
    send(event) {
      actor.send(event);
    },
    getSnapshot() {
      return snapshot;
    },
    subscribe(listener) {
      function notify(): void {
        listener();
      }

      listeners.add(notify);
      if (listeners.size === 1) {
        actor.subscribe(({ value, context }) => {
          snapshot = { phase: value, ...context };
          listeners.forEach(notify => notify());
        });
        actor.start();
      }
      return () => {
        if (listeners.delete(notify) && listeners.size === 0) {
          actor.stop();
          actor = createActor(machine);
          snapshot = initialSnapshot;
        }
      };
    },
  };
}

function missingImplementation(): never {
  throw new Error('Provide the task screen actors before starting the machine.');
}

function mergeTask(tasks: Task[], savedTask: Task): Task[] {
  if (tasks.some(task => task.id === savedTask.id)) {
    return tasks.map(task => (task.id === savedTask.id ? savedTask : task));
  }

  return [...tasks, savedTask];
}
