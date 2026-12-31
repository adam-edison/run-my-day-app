import { useFilePlays } from '../hooks/use-file-plays.hook';
import { toPlayValues } from '../library.messages';
import type { TrackPlaysLineProps } from '../music-library.domain';
import { TrackDetailLine } from './TrackDetailLine.component';

export function TrackPlaysLine({ track, day }: TrackPlaysLineProps) {
  const plays = useFilePlays(track);
  return <TrackDetailLine values={toPlayValues(plays, day)} />;
}
