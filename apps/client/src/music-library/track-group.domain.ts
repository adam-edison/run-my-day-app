import type {
  LibraryList,
  LibraryTrack,
  TrackDay,
  TrackGroup,
  TrackGroupItem,
  TrackGroupKind,
  TrackGroupName,
} from '@run-my-day/core/library-screen';
import type { Notice } from '../layout/screen.domain';

export const trackGroupRowHeight = 48;

export interface LibraryTabsProps {
  list: LibraryList;
  count: number;
  onChoose: (list: LibraryList) => void;
}

export interface MusicFoldersItemProps {
  closeMenu: () => void;
}

export interface TrackGroupListProps {
  kind: TrackGroupKind;
  groups: TrackGroup[];
  search: string;
}

export interface TrackGroupRowProps {
  kind: TrackGroupKind;
  group: TrackGroup;
  index: number;
}

export interface TrackGroupScreenProps {
  kind: TrackGroupKind;
}

export interface TrackGroupTracksProps {
  title: string;
  group: TrackGroup;
  items: TrackGroupItem[];
  trackDay: TrackDay;
}

export type TrackGroupParams = Partial<Record<keyof TrackGroupName, string>>;

export interface TrackDialogs {
  openedTrack: LibraryTrack | null;
  pickedTrack: LibraryTrack | null;
  notice: Notice;
  openTrack: (track: LibraryTrack | null) => void;
  pickPlaylist: (track: LibraryTrack | null) => void;
}

export interface TrackDialogsProps {
  dialogs: TrackDialogs;
  day: TrackDay;
}
