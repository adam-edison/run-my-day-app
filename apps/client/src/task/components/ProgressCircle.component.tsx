import Svg, { Circle } from 'react-native-svg';

import type { ProgressCircleProps } from '../task.domain';

const FILL_RADIUS = 3;
const FILL_LENGTH = 2 * Math.PI * FILL_RADIUS;

export function ProgressCircle({ size, shareDone, color }: ProgressCircleProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden>
      <Circle cx={12} cy={12} r={9} stroke={color} strokeWidth={1.9} />
      <Circle
        cx={12}
        cy={12}
        r={FILL_RADIUS}
        stroke={color}
        strokeWidth={2 * FILL_RADIUS}
        strokeDasharray={[shareDone * FILL_LENGTH, FILL_LENGTH]}
        transform="rotate(-90 12 12)"
      />
    </Svg>
  );
}
