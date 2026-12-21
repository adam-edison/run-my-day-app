export interface StepGroupIdentity {
  id: string;
  name: string;
}

export interface PlacedGroup {
  id: string;
  position: number;
}

export interface StepWithGroup {
  groupId?: string | null;
}
