export interface LeaveRequest {
  onLeave: () => void;
  onStay?: (() => void) | undefined;
}

export type AskToLeave = (request: LeaveRequest) => void;

export interface LeaveGuard {
  pageKey: string;
  ask: AskToLeave;
}

export type AddLeaveGuard = (pageKey: string, ask: AskToLeave) => () => void;
