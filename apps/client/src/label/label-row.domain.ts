import type { Label, LabelKind, LabelRow } from '@run-my-day/core/label';
import type { ViewStyle } from 'react-native';
import type { AnimatedStyle } from 'react-native-reanimated';

import type { LabelFolds, LabelKeyMove, LabelManage, LoadedLabels } from './label.domain';

export interface LevelGuidesProps {
  level: number;
}

export type LabelLook = 'page' | 'drawer';

export const labelRowHeights: Record<LabelLook, number> = { page: 46, drawer: 44 };

export interface LabelListProps {
  kind: LabelKind;
  look: LabelLook;
  list: LoadedLabels;
  folds: LabelFolds;
  manage: Pick<LabelManage, 'move' | 'openEdit' | 'openDelete'>;
  chosenId?: string | null;
  onChoose?: (id: string) => void;
  onRefused: (text: string) => void;
}

export type LabelSectionProps = Omit<SearchedLabelListProps, 'look' | 'folds'>;

export interface SearchedLabelListProps extends LabelListProps {
  search: string;
}

export interface LabelTreeRowProps {
  row: LabelRow;
  index: number;
  look: LabelLook;
  level: number;
  isHeld: boolean;
  isDropTarget: boolean;
  isDraggable: boolean;
  settleStyle: AnimatedStyle<ViewStyle>;
  count: number;
  isChosen: boolean;
  onChoose?: (id: string) => void;
  onToggleFold: (id: string) => void;
  onMoveByKeys: (id: string, move: LabelKeyMove) => void;
  onEdit: (label: Label) => void;
  onDelete: (label: Label) => void;
}

export interface FoundLabelRowProps extends Pick<
  LabelTreeRowProps,
  'index' | 'look' | 'count' | 'isChosen' | 'onChoose' | 'onEdit' | 'onDelete'
> {
  label: Label;
  path: string;
}

export interface LabelRowNameProps extends Pick<
  LabelTreeRowProps,
  'look' | 'count' | 'isChosen' | 'onChoose'
> {
  label: Label;
  path?: string;
}

export interface LabelRowMenuProps {
  label: Label;
  onEdit: (label: Label) => void;
  onDelete: (label: Label) => void;
}

export interface LabelFoldButtonProps {
  row: LabelRow;
  onToggle: (id: string) => void;
}
