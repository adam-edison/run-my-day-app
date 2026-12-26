import { createContext } from 'react';

import type { CaptureKind } from './capture.domain';

export const CaptureContext = createContext<(kind: CaptureKind) => void>(() => undefined);
