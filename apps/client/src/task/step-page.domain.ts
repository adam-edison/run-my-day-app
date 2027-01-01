import type { StepMusic } from '@run-my-day/core/run-music';
import type { TaskEditorState } from '@run-my-day/core/task-editor';

export interface StepMusicChoiceScreenProps {
  itemKey: string;
  onBack: () => void;
}

export interface StepPageInput {
  state: TaskEditorState;
  textAbove: string;
  backLabel: string;
  isErrorShown?: boolean;
  onBack: () => void;
}

export interface StepEditorScreenProps extends StepMusicChoiceScreenProps {
  onOpenSounds: () => void;
  onOpenMusic: () => void;
  onOpenTask: () => void;
}

export interface StepMusicRowProps {
  music: StepMusic | undefined;
  canEdit: boolean;
  onPress: () => void;
}
