import { createContext } from 'react';

import type { AddLabel } from './navigation.domain';

export const AddLabelContext = createContext<AddLabel>('Quick capture a task');
