import type { RefObject } from 'react';
import type { GestureResponderEvent, TextInputInstance } from 'react-native';

export interface KeptDigits {
  keptDigits: string | null;
  onClose: () => void;
  onLeave: (digits: string | null) => void;
}

export type StepDigitEntry = 'length' | 'loops';

export interface StepNameFieldProps {
  label: string;
  name: string;
  error: string | null;
  canEdit: boolean;
  onChangeName: (name: string) => void;
}

export interface StepValueRowProps {
  label: string;
  value: string;
  canEdit: boolean;
  popup?: 'dialog' | 'menu';
  onPress: (event: GestureResponderEvent) => void;
}

export interface StepSwitchRowProps {
  label: string;
  note: string;
  isOn: boolean;
  canEdit: boolean;
  onChange: (isOn: boolean) => void;
}

export interface StepDigitDialogsProps {
  openEntry: StepDigitEntry | null;
  name: string;
  isGroup: boolean;
  onChooseLength: (estimateSeconds: number) => void;
  onChooseLoops: (loopCount: number) => void;
  onClose: () => void;
}

export interface StepTimeSpentDialogProps extends KeptDigits {
  stepTitle: string;
  estimateSeconds: number;
  onChoose: (timeSpentSeconds: number | null) => void;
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

export interface StepEstimateDialogProps extends KeptDigits {
  stepTitle: string;
  onChoose: (estimateSeconds: number) => void;
}

export interface StepLoopCountDialogProps extends KeptDigits {
  title?: string;
  detail: string;
  onChoose: (loopCount: number) => void;
}

export interface DigitEntry {
  digits: string;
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
  detail?: string;
  label: string;
  placeholder?: string;
  okTitle?: string;
  entry: DigitEntry;
  onClose: () => void;
  onLeave: (digits: string) => void;
}

export interface DigitDialogButtonsProps {
  okTitle: string;
  inputRef: RefObject<TextInputInstance | null>;
  onChoose: () => void;
  onClose: () => void;
}

export interface GroupDeleteConfirmationProps {
  message: string;
  onConfirm: () => void;
  onCancel: () => void;
}
