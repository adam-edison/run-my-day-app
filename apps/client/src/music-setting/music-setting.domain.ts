import type { MusicChoice, MusicChoiceItem, StepMusic } from '@run-my-day/core/run-music';

export interface MusicChoiceListProps<Music extends StepMusic> {
  searchLabel: string;
  search: string;
  items: MusicChoiceItem<Music>[];
  isDisabled: boolean;
  onSearch: (search: string) => void;
  onChoose: (music: Music) => void;
}

export interface MusicChoiceRowProps {
  choice: Pick<MusicChoice<StepMusic>, 'name' | 'detail' | 'isChosen' | 'isStriped'>;
  isDisabled: boolean;
  onPress: () => void;
}
