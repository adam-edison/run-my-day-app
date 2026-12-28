import type { TrackGroupKind, TrackGroupName } from '@run-my-day/core/library-screen';
import type { Href } from 'expo-router';

import type { TrackGroupParams } from './track-group.domain';

export function toGroupHref(kind: TrackGroupKind, { name, albumArtist }: TrackGroupName): Href {
  const params: TrackGroupParams = {
    ...(name !== null && { name: keepPercentSigns(name) }),
    ...(albumArtist !== null && { albumArtist: keepPercentSigns(albumArtist) }),
  };
  return { pathname: `/library/${kind}`, params };
}

function keepPercentSigns(text: string): string {
  return text.replaceAll('%', '%25');
}
