export interface StepGroupIdentity {
  id: string;
  name: string;
}

export interface StepGrouping {
  groups: NestedGroup[];
  steps: StepWithGroup[];
}

export interface GroupedStep {
  groupId?: string | null | undefined;
  groups: NestedGroup[];
}

export interface NestedGroup {
  id: string;
  parentGroupId?: string | null | undefined;
}

export interface PlacedGroup extends NestedGroup {
  position: number;
}

export interface StepWithGroup {
  groupId?: string | null | undefined;
}

export type StepTreeEntry<Group, Step> =
  { type: 'step'; step: Step } | { type: 'group'; group: Group };

export type StepTreeItem<Group, Step> =
  | { type: 'step'; step: Step }
  | { type: 'group'; group: Group; items: StepTreeItem<Group, Step>[] };
