import { useContext } from 'react';

import { TrailContext } from '../trail.context';
import { toTrailParams } from '../trail';

export function useChildTrailParams(): { trail?: string } {
  const trail = useContext(TrailContext);
  return toTrailParams(trail);
}
