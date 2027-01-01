import { useState } from 'react';

export function useBlockSearch(addedId: string | null) {
  const [search, setSearch] = useState('');
  const [seenId, setSeenId] = useState(addedId);

  if (addedId !== seenId) {
    setSeenId(addedId);
    setSearch(addedId === null ? search : '');
  }

  return { search, setSearch };
}
