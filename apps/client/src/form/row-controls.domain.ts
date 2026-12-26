export interface RowSelectToggleProps {
  name: string;
  isSelected: boolean;
  height: number;
  onToggle: () => void;
}

export const dragHandleWidth = 28;

export interface RowDragHandleProps {
  name: string;
  height: number;
  isDraggable: boolean;
  isSortable?: boolean;
  onMove?: (offset: number) => void;
}

export interface SelectAllToggleProps {
  isAllSelected: boolean;
  canSelect: boolean;
  onSelectAll: () => void;
  onSelectNone: () => void;
}

export interface InsertLineProps {
  label: string;
  onPress: () => void;
}
