export interface RowSelectToggleProps {
  name: string;
  isSelected: boolean;
  height: number;
  onToggle: () => void;
}

export interface RowDragHandleProps {
  name: string;
  height: number;
  isDraggable: boolean;
  isSortable?: boolean;
  onMove?: (offset: number) => void;
}

export interface MoveButtonsProps {
  name: string;
  index: number;
  count: number;
  canMove: boolean;
  onMove: (toIndex: number) => void;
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
