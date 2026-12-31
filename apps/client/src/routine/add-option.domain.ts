import type { AddOption } from './routine.domain';

export interface AddOptionGroup {
  label: string | null;
  options: AddOption[];
}

export interface AddOptionListProps {
  listId: string;
  options: AddOption[];
  highlightedId: string | undefined;
  isHoverShown: boolean;
  isDisabled: boolean;
  onPointerMove: () => void;
  onChoose: (option: AddOption) => void;
}

export interface AddOptionRowProps {
  option: AddOption;
  isHighlighted: boolean;
  isHoverShown: boolean;
  isDisabled: boolean;
  onPress: () => void;
}
