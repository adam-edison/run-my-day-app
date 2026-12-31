import { toPlaylistTrack } from '../playlist/playlist-track.helpers';
import type { PlaylistTrack } from '../playlist/playlist.domain';
import { findChangedFiles } from '../track-file/changed-files.helpers';
import { toDetailsKey } from '../track-file/details-key.helpers';
import type { CatalogChange, EarlierTrackDetails } from './track-play.domain';

export function toEarlierDetails({ before, after, saved }: CatalogChange): EarlierTrackDetails[] {
  const savedPairs = saved.map(({ details, earlierDetails }) => {
    const key = toDetailsKey(details);
    return [key, earlierDetails] as const;
  });
  const savedByKey = new Map(savedPairs);
  const changedByKey = new Map<string, EarlierTrackDetails>();

  for (const changed of findChangedFiles(before, after)) {
    const details = toPlaylistTrack(changed.after);
    const earlier = toPlaylistTrack(changed.before);
    const key = toDetailsKey(details);
    const earlierKey = toDetailsKey(earlier);
    const known = changedByKey.get(key)?.earlierDetails ?? savedByKey.get(key) ?? [];
    const all = [earlier, ...(savedByKey.get(earlierKey) ?? []), ...known];
    const earlierDetails = toOtherDetails(all, key);

    if (earlierDetails.length > 0) {
      changedByKey.set(key, { details, earlierDetails });
    }
  }

  return [...changedByKey.values()];
}

function toOtherDetails(all: PlaylistTrack[], key: string): PlaylistTrack[] {
  const pairs = all.map(details => {
    const detailsKey = toDetailsKey(details);
    return [detailsKey, details] as const;
  });
  const detailsByKey = new Map(pairs);
  detailsByKey.delete(key);
  return [...detailsByKey.values()];
}
