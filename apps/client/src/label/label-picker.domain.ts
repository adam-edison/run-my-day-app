import type { Label, LabelKind, LabelRow } from '@run-my-day/core/label';
import type { ReactNode } from 'react';

import type { LabelFolds, LoadedLabels } from './label.domain';

interface LabelPickerProps {
  list: LoadedLabels;
  onEditList?: () => void;
  onClose: () => void;
}

export interface CategoryPickerProps extends LabelPickerProps {
  categoryId: string | null;
  onChoose: (categoryId: string | null) => void;
}

export interface LabelsPickerProps extends LabelPickerProps {
  kind: LabelKind;
  chosenTitle: string;
  chosenIds: string[];
  onChange: (ids: string[]) => void;
}

export interface LabelPickerFrameProps {
  kind: LabelKind;
  list: LoadedLabels;
  onCreated: (label: Label) => void;
  onClose: () => void;
  renderFound: (label: Label, path: string) => ReactNode;
  children: ReactNode;
}

export interface LabelPickTextProps {
  label: Label;
  info: string;
}

export interface LabelPickRowProps extends LabelPickTextProps {
  isChosen: boolean;
  role: 'radio' | 'checkbox';
  onPress: () => void;
}

export interface CategoryPickRowProps extends Pick<
  CategoryPickerProps,
  'list' | 'categoryId' | 'onChoose'
> {
  label: Label;
}

export interface ChosenLabelRowProps {
  label: Label;
  path: string;
  onRemove: () => void;
}

export interface TagTreeRowProps {
  row: LabelRow;
  isChosen: boolean;
  onToggleFold: (id: string) => void;
  onPress: () => void;
}

export interface LabelPickerHeadingProps {
  title: string;
  folds?: LabelFolds;
  onEditList?: () => void;
}

export interface CreateLabelRowProps {
  kind: LabelKind;
  name: string;
  isDisabled: boolean;
  onPress: () => void;
}
