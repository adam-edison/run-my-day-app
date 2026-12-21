import type { NewActivityEvent } from './activity-log.domain';

export type GroupChangeEvent = Extract<
  NewActivityEvent,
  { itemType: 'group'; eventType: 'added' | 'deleted' | 'edited' }
>;

export type GroupState = { type: 'missing' } | PresentGroupState;

export type PresentGroupState = { type: 'present'; name: string; loopCount: number };

export interface GroupChange {
  groupId: string;
  before: GroupState;
  after: GroupState;
}

export interface GroupEventFields {
  itemId: string;
  occurredAt: string;
}
