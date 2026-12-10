import { assign, createActor, fromPromise, setup } from 'xstate';

import { type Task, taskTitleSchema } from '../contract/task.domain';
import {
  initialTaskScreenContents,
  type SaveTaskInput,
  type TaskScreenActor,
  type TaskScreenActorInput,
  type TaskApiInterface,
  type TaskScreenMachineTypes,
  type TaskScreenState,
} from './task-screen.domain';

export type { TaskScreenActor, TaskApiInterface, TaskScreenState } from './task-screen.domain';

export const initialTaskScreen: TaskScreenState = {
  phase: 'loading',
  ...initialTaskScreenContents,
};

const taskScreenMachine = setup({
  types: {} as TaskScreenMachineTypes,
  actors: {
    loadTasks: fromPromise<Task[], TaskApiInterface>(({ input, signal }) =>
      input.listTasks(signal)
    ),
    saveTask: fromPromise<Task, SaveTaskInput>(({ input, signal }) =>
      input.taskApi.createTask(input.request, signal)
    ),
  },
}).createMachine({
  context: ({ input }) => ({ ...initialTaskScreenContents, taskApi: input }),
  initial: 'loading',
  states: {
    loading: {
      invoke: {
        src: 'loadTasks',
        input: ({ context }) => context.taskApi,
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
          }),
        },
        submitted: [
          {
            guard: ({ context }) => taskTitleSchema.safeParse(context.title).success,
            target: 'saving',
          },
          {
            actions: assign({
              titleError: ({ context }) =>
                taskTitleSchema.safeParse(context.title).error?.issues[0]?.message ?? null,
            }),
          },
        ],
      },
    },
    saving: {
      invoke: {
        src: 'saveTask',
        input: ({ context }) => ({
          taskApi: context.taskApi,
          request: { title: taskTitleSchema.parse(context.title) },
        }),
        onDone: { target: 'loading', actions: assign({ title: '' }) },
        onError: 'saveUnconfirmed',
      },
    },
    saveUnconfirmed: { on: { refreshed: 'loading' } },
  },
});

export function createTaskScreenActor({
  taskApi,
  onChange,
}: TaskScreenActorInput): TaskScreenActor {
  const actor = createActor(taskScreenMachine, { input: taskApi });
  actor.subscribe(({ context, value }) => {
    const { tasks, title, titleError } = context;
    onChange({ phase: value, tasks, title, titleError });
  });
  actor.start();

  return { send: event => actor.send(event), stop: () => actor.stop() };
}
