interface NumberStepButtons {
  lessLabel: string;
  moreLabel: string;
  onLess: () => void;
  onMore: () => void;
}

export interface NumberDialogProps {
  title: string;
  fieldLabel: string;
  unit: string;
  text: string;
  errorMessage: string | null;
  isOpen: boolean;
  isSaving?: boolean;
  hasDecimals?: boolean;
  note?: string;
  stepButtons?: NumberStepButtons;
  onChange: (text: string) => void;
  onClose: () => void;
  onSave: () => void;
}

export interface WholeNumberDialogInput {
  value: number;
  largestValue: number;
  onSave: (value: number) => void;
}
