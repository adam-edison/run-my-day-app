import { useFoundTracks } from '../../music-library/hooks/use-found-tracks.hook';

export function useTrackSearch() {
  const { snapshot, send, foundTracks } = useFoundTracks();
  const { tracks, search } = snapshot.context;

  return {
    phase: snapshot.value,
    hasTracks: tracks.length > 0,
    foundTracks,
    search,
    changeSearch: (text: string) => send({ type: 'searched', search: text }),
    retry: () => send({ type: 'refreshed' }),
  };
}
