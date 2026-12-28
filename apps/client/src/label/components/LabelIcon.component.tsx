import Folder from 'lucide-react-native/icons/folder';
import Tag from 'lucide-react-native/icons/tag';

import { useThemeColors } from '../../theme/hooks/use-theme-colors.hook';
import { iconStrokeWidth } from '../../theme/theme.domain';
import type { LabelIconProps } from '../label.domain';

const icons = { category: Folder, tag: Tag };

const fillOpacity = 0.26;

export function LabelIcon({ kind, color, size = 16 }: LabelIconProps) {
  const { labels, mutedForeground } = useThemeColors();
  const Icon = icons[kind];

  if (color === null) {
    return <Icon size={size} color={mutedForeground} strokeWidth={iconStrokeWidth} aria-hidden />;
  }

  return (
    <Icon
      testID={`label-icon-${color}`}
      size={size}
      color={labels[color]}
      fill={labels[color]}
      fillOpacity={fillOpacity}
      strokeWidth={iconStrokeWidth}
      aria-hidden
    />
  );
}
