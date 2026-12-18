export function toGymTask(packStatus: 'ready' | 'done') {
  return {
    id: 'a',
    createdAt: '2026-12-10T10:00:00.000Z',
    lastCompletedAt: null,
    status: 'ready' as const,
    priority: 'none' as const,
    notes: '',
    due: null,
    repeat: null,
    title: 'Get ready for the gym',
    groups: [],
    steps: [
      {
        id: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f',
        title: 'Pack gym bag',
        estimateSeconds: 300,
        loopCount: 1,
        waitForDone: false,
        groupId: null,
        status: packStatus,
        timeSpentSeconds: packStatus === 'done' ? 300 : null,
      },
      {
        id: '6e8a0c2d-4f6b-4d8e-a0b1-c2d3e4f5a6b7',
        title: 'Put on shoes',
        estimateSeconds: 60,
        loopCount: 1,
        waitForDone: false,
        groupId: null,
        status: 'ready' as const,
        timeSpentSeconds: null,
      },
    ],
  };
}
