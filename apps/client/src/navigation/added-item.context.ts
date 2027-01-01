import { createContext } from 'react';

import type { AddedItem } from './capture.domain';

export const AddedItemContext = createContext<AddedItem | null>(null);
