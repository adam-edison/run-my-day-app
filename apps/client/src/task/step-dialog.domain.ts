import type { RefObject } from 'react';
import type { TextInputInstance } from 'react-native';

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
  title?: string;
  onChoose: (loopCount: number) => void;
  onClose: () => void;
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

export interface StepSettingsDialogProps {
  name: string;
  waitForDone: boolean;
  onChangeWaitForDone: (waitForDone: boolean) => void;
  onClose: () => void;
}

export interface GroupDeleteConfirmationProps {
  message: string;
  onConfirm: () => void;
  onCancel: () => void;
}
