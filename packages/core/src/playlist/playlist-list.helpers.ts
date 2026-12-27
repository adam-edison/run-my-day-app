import type { Playlist } from './playlist.domain';

const nameOrder = new Intl.Collator();

export function toActivePlaylists(playlists: Playlist[]): Playlist[] {
  const active = playlists.filter(playlist => !playlist.isArchived);
  return active.sort(compareNames);
}

export function toArchivedPlaylists(playlists: Playlist[]): Playlist[] {
  const archived = playlists.filter(playlist => playlist.isArchived);
  return archived.sort(compareNames);
}

export function toFoundPlaylists(playlists: Playlist[], search: string): Playlist[] {
  const text = toSearchedText(search).trim();
  return playlists.filter(({ name }) => toSearchedText(name).includes(text));
}

function toSearchedText(text: string): string {
  return text.normalize('NFC').toLocaleLowerCase();
}

function compareNames(first: Playlist, second: Playlist): number {
  return (
    nameOrder.compare(first.name, second.name) ||
    nameOrder.compare(first.createdAt, second.createdAt) ||
    nameOrder.compare(first.id, second.id)
  );
}
