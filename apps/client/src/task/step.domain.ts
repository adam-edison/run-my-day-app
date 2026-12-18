import type { ReactNode, RefObject } from 'react';
import type { TextInputInstance } from 'react-native';

import type { StepRowProps } from './task.domain';

export interface StepRowLeadProps extends Pick<
  StepRowProps,
  'step' | 'canMarkDone' | 'isSelected' | 'onToggleSelected' | 'onOpenTimeSpent'
> {
  name: string;
  height: number;
  isSortable: boolean;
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

export interface DigitKeypadProps {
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

export interface StepLoopCountDialogProps {
  onChoose: (loopCount: number) => void;
  onClose: () => void;
}

export interface StepLoopButtonProps {
  name: string;
  loopCount: number;
  canEdit: boolean;
  onPress: () => void;
}

export interface DigitEntry {
  display: string;
  hasDigits: boolean;
  error: string | null;
  typeDigit: (digit: string) => void;
  deleteDigit: () => void;
  choose: () => void;
}

export interface DigitEntryRules {
  appendDigit: (digits: string, digit: string) => string;
  toDisplay: (digits: string) => string;
  toValue: (digits: string) => number;
  schema: { safeParse: (value: number) => DigitEntryParse };
}

type DigitEntryParse =
  { success: true; data: number } | { success: false; error: { issues: { message: string }[] } };

export interface DigitEntryDialogProps {
  title: string;
  label: string;
  placeholder?: string;
  entry: DigitEntry;
  onClose: () => void;
}

export interface StepSettingsButtonProps {
  name: string;
  waitForDone: boolean;
  canEdit: boolean;
  onPress: () => void;
}

export interface StepSettingsDialogProps {
  name: string;
  waitForDone: boolean;
  onChangeWaitForDone: (waitForDone: boolean) => void;
  onClose: () => void;
}

export interface StepActionButtonProps {
  label: string;
  canEdit: boolean;
  onPress: () => void;
  children: ReactNode;
}
