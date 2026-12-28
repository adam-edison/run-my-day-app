import ListFilter from 'lucide-react-native/icons/list-filter';
import RefreshCw from 'lucide-react-native/icons/refresh-cw';
import { Pressable } from 'react-native';

import { SortableEntryRow } from '../../form/components/SortableEntryRow.component';
import { cardPadding } from '../../layout/layout.domain';
import { ThemedText } from '../../theme/components/ThemedText.component';
import { useThemeColors } from '../../theme/hooks/use-theme-colors.hook';
import { themedStyles } from '../../theme/themed-styles.hook';
import { fontFamily, iconStrokeWidth, rowMinHeight } from '../../theme/theme.domain';
import type { BlockEntryItemProps } from '../block.domain';

const icons = { routine: RefreshCw, view: ListFilter };

export function BlockEntryItem({ row, index, canEdit, onMove, onOpen }: BlockEntryItemProps) {
  const styles = useStyles();
  const colors = useThemeColors();
  const { key, kind, name, text } = row;
  const Icon = icons[kind];

  return (
    <SortableEntryRow
      name={name}
      index={index}
      height={rowMinHeight}
      canEdit={canEdit}
      isSelected={false}
      onMove={toIndex => onMove(key, toIndex)}
      onToggle={null}
    >
      <Pressable
        role="button"
        aria-label={text === '' ? name : `${name}, ${text}`}
        aria-haspopup="dialog"
        disabled={!canEdit}
        style={styles.contents}
        onPress={() => onOpen(key)}
      >
        <Icon size={17} color={colors.mutedForeground} strokeWidth={iconStrokeWidth} aria-hidden />
        <ThemedText numberOfLines={2} style={styles.name}>
          {name}
        </ThemedText>
        <ThemedText variant="muted" numberOfLines={1} style={styles.text}>
          {text}
        </ThemedText>
      </Pressable>
    </SortableEntryRow>
  );
}

const useStyles = themedStyles(() => ({
  contents: {
    flex: 1,
    minWidth: 0,
    alignSelf: 'stretch',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
    paddingVertical: 5,
    paddingRight: cardPadding,
  },
  name: {
    flex: 1,
    minWidth: 0,
    fontFamily: fontFamily.semibold,
    lineHeight: 20,
    overflowWrap: 'anywhere',
  },
  text: { flexShrink: 0, paddingLeft: 1, fontSize: 13.5, lineHeight: 18 },
}));
