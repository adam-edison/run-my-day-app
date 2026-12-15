import type { RefObject } from 'react';
import type { TextInputInstance } from 'react-native';

import type { StepRowProps } from './task.domain';

export interface StepRowLeadProps extends Pick<
  StepRowProps,
  'step' | 'canMarkDone' | 'isSelected' | 'onToggleSelected' | 'onOpenTimeSpent'
> {
  name: string;
  height: number;
}

export interface StepDoneCheckboxProps {
  name: string;
  isDone: boolean;
  canMarkDone: boolean;
  height: number;
  onPress: () => void;
}

export interface StepTimeSpentDialogProps {
  stepTitle: string;
  estimateSeconds: number;
  onChoose: (timeSpentSeconds: number | null) => void;
  onClose: () => void;
}

export interface DurationKeypadProps {
  label: string;
  display: string;
  placeholder?: string;
  deleteLabel?: string;
  hasDigits: boolean;
  onTypeDigit: (digit: string) => void;
  onDeleteDigit: () => void;
  onChoose: () => void;
  inputRef: RefObject<TextInputInstance | null>;
}

export interface StepEstimateDialogProps {
  onChoose: (estimateSeconds: number) => void;
  onClose: () => void;
}
