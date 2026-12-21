import type { ReactNode } from 'react';

import type { AddFormTexts } from './form.domain';
import type { UnconfirmedSave } from './save-status.domain';

export interface QuickAddTexts extends AddFormTexts {
  addLabel: string;
}

export interface QuickAddBoxProps {
  texts: QuickAddTexts;
  value: string;
  fieldError: string | null;
  saveError: string | null;
  canAdd: boolean;
  isSaving: boolean;
  unconfirmedSave: UnconfirmedSave | null;
  autoFocus?: boolean;
  chips?: ReactNode;
  footer?: ReactNode;
  closeLabel: string;
  onChangeValue: (value: string) => void;
  onAdd: () => void;
  onClose: () => void;
}
