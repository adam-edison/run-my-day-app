import { assertEvent, assign, createActor, enqueueActions, fromPromise, setup } from 'xstate';

import { type CreateTaskRequest, type Task, taskTitleSchema } from '../task/task.domain';
import {
  type CreateTaskResult,
  initialTaskScreenContents,
  type TaskApiInterface,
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

export function createTaskScreenStore(taskApi: TaskApiInterface): TaskScreenStore {
  const machine = taskScreenMachine.provide({
    actors: {
      loadTasks: fromPromise(({ signal }) => taskApi.listTasks(signal)),
      createTask: fromPromise(({ input, signal }) => taskApi.createTask(input, signal)),
    },
  });
  let actor = createActor(machine);
  let subscriberCount = 0;
  let previous = actor.getSnapshot();
  let snapshot: TaskScreenState = { phase: previous.value, ...previous.context };

  return {
    send(event) {
      actor.send(event);
    },
    getSnapshot() {
      const current = actor.getSnapshot();
      if (current !== previous) {
        previous = current;
        snapshot = { phase: current.value, ...current.context };
      }

      return snapshot;
    },
    subscribe(listener) {
      const subscription = actor.subscribe(listener);
      subscriberCount += 1;
      if (subscriberCount === 1) actor.start();

      let subscribed = true;
      return function unsubscribe(): void {
        if (!subscribed) return;
        subscribed = false;
        subscription.unsubscribe();
        subscriberCount -= 1;
        if (subscriberCount === 0) {
          actor.stop();
          actor = createActor(machine);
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
