export interface MigratedAnnouncementSettings extends Record<string, unknown> {
  stepStart: boolean;
  resuming: boolean;
  routineStart: boolean;
  routineEnd: boolean;
}

export interface MigratedStepSound extends Record<string, unknown> {
  title: string;
  type: string;
  hasIdOfStep: boolean;
  position: number;
}
