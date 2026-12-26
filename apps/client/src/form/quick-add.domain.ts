export interface QuickAddNameFieldProps {
  isShown: boolean;
  label: string;
  placeholder: string;
  value: string;
  errorMessage: string | null;
  isSaving: boolean;
  onChangeText: (value: string) => void;
  onClear: () => void;
  onAdd: () => void;
}

export interface QuickAddActionsProps {
  addLabel: string;
  canAdd: boolean;
  onAdd: () => void;
  onAddAndOpen: () => void;
}
