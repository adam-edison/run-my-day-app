import Svg, { Path } from 'react-native-svg';

import type { IconProps } from '../../form/form.domain';
import type { PasteRowsIconProps } from '../task.domain';

const ROW_TOPS = [3, 10, 17];

export function PasteBeforeIcon(props: IconProps) {
  return <PasteRowsIcon {...props} filledRow={0} />;
}

export function PasteAfterIcon(props: IconProps) {
  return <PasteRowsIcon {...props} filledRow={2} />;
}

function PasteRowsIcon({ size, color, strokeWidth, filledRow }: PasteRowsIconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" aria-hidden>
      {ROW_TOPS.map((top, row) => (
        <Path
          key={top}
          d={toRowPath(top)}
          stroke={color}
          strokeWidth={strokeWidth}
          fill={row === filledRow ? color : 'none'}
        />
      ))}
    </Svg>
  );
}

function toRowPath(top: number): string {
  return `M5 ${top}h14a1 1 0 0 1 1 1v2a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1v-2a1 1 0 0 1 1-1z`;
}
