export interface MigratedRoutine {
  userId: string;
  name: string;
}

export interface MigratedRoutineEntry {
  userId: string;
  routineId: string;
  innerRoutineId: string;
}

export interface MigratedLoopCount extends Record<string, unknown> {
  loopCount: number;
}
