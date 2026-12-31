export interface MigratedAnnouncementSettings extends Record<string, unknown> {
  stepStart: boolean;
  resuming: boolean;
  routineStart: boolean;
  routineEnd: boolean;
}
