export interface UnconfirmedSave {
  message: string;
  actionTitle: string;
  onAction: () => void;
}

export interface SaveStatusProps {
  isSaving: boolean;
  savingMessage: string;
  saveError: string | null;
  unconfirmedSave: UnconfirmedSave | null;
}
