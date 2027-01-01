import { useContext } from 'react';

import { AddedItemContext } from '../added-item.context';
import type { SavedKind } from '../capture.domain';

export function useAddedItemId(kind: SavedKind): string | null {
  const addedItem = useContext(AddedItemContext);
  return addedItem?.kind === kind ? addedItem.id : null;
}
