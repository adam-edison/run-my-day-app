import type { StepMusic } from '../run-music/music-setting.domain';
import type { StartSoundSettings } from '../task/start-sound.domain';
import type { StepTreeItem } from '../task/step-group.domain';
import type { StepProgress } from '../task/step-loops.domain';

export interface StepDraft extends StepProgress, StartSoundSettings {
  key: string;
  title: string;
  estimateSeconds: number;
  loopCount: number;
  waitForDone: boolean;
  announcesStart?: boolean | undefined;
  music?: StepMusic | undefined;
  runsInBackground?: boolean;
  groupId: string | null;
}

export interface StepGroupDraft {
  key: string;
  name: string;
  loopCount: number;
  position: number;
  parentGroupId?: string | null | undefined;
}

export type StepItem = StepTreeItem<StepGroupDraft, StepDraft>;

export type StepGroupItem = Extract<StepItem, { type: 'group' }>;

export type NewStepItem =
  | { type: 'step'; key: string; title: string; estimateSeconds: number; loopCount: number }
  | { type: 'group'; key: string; name: string; loopCount: number };

export interface StepPlace {
  groupKey: string | null;
  index: number;
}

export interface StepLanding {
  groupKey: string | null;
  aboveKeys: string[];
  isLast: boolean;
}

export interface StepMove {
  key: string;
  openGroupKeys: string[];
}

export interface DurationParts {
  hours: number;
  minutes: number;
  seconds: number;
}

export type StepPastePosition =
  { type: 'before'; key: string } | { type: 'after'; key: string } | { type: 'end' };

export interface StepPasteInput {
  position: StepPastePosition;
  copiedItems: StepItem[];
  toKey: () => string;
}

export interface StepMovePlaces {
  up: StepPlace | null;
  down: StepPlace | null;
}
