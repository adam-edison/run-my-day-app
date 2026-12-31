import { useState } from 'react';

import type { AddedName } from '../quick-add.domain';

export function useAddedName(isOpen: boolean): AddedName {
  const [name, setName] = useState<string | null>(null);

  if (!isOpen && name !== null) {
    setName(null);
  }

  return { name, show: setName, hide: () => setName(null) };
}
