import { ScrollView, View } from 'react-native';

import { cardPadding } from '../../layout/layout.domain';
import { ThemedText } from '../../theme/components/ThemedText.component';
import { useScreenSizeName } from '../../theme/hooks/use-screen-size-name.hook';
import { themedStyles } from '../../theme/themed-styles.hook';
import { fontFamily, fontSize } from '../../theme/theme.domain';
import type { AddOptionGroup, AddOptionListProps } from '../add-option.domain';
import type { AddOption } from '../routine.domain';
import { toAddOptionId } from '../routine-add.messages';
import { AddOptionRow } from './AddOptionRow.component';

const listboxRole: object = { role: 'listbox' };

export function AddOptionList({
  listId,
  options,
  highlightedId,
  isHoverShown,
  isDisabled,
  onPointerMove,
  onChoose,
}: AddOptionListProps) {
  const styles = useStyles();
  const isPhone = useScreenSizeName() === 'phone';
  const groups = toOptionGroups(options);
  const parts = groups.flatMap(({ label, options: groupOptions }) => {
    const rows = (
      <View key={label} role={label === null ? undefined : 'group'} aria-label={label ?? undefined}>
        {groupOptions.map(option => (
          <AddOptionRow
            key={toAddOptionId(option)}
            option={option}
            isHighlighted={toAddOptionId(option) === highlightedId}
            isHoverShown={isHoverShown}
            isDisabled={isDisabled}
            onPress={() => onChoose(option)}
          />
        ))}
      </View>
    );
    const title = (
      <ThemedText key={`${label}-title`} aria-hidden variant="muted" style={styles.title}>
        {label}
      </ThemedText>
    );
    return label === null ? [rows] : [title, rows];
  });
  const stickyIndexes = parts.flatMap((part, index) => (part.type === ThemedText ? [index] : []));

  return (
    <ScrollView
      {...listboxRole}
      nativeID={listId}
      aria-label="Matching tasks, routines, and views"
      style={[styles.list, !isPhone && styles.desktopList]}
      keyboardShouldPersistTaps="handled"
      stickyHeaderIndices={stickyIndexes}
      onPointerMove={onPointerMove}
    >
      {parts}
    </ScrollView>
  );
}

function toOptionGroups(options: AddOption[]): AddOptionGroup[] {
  const groups = [
    { label: null, options: options.filter(option => 'create' in option) },
    { label: 'Tasks', options: options.filter(option => 'task' in option) },
    { label: 'Routines', options: options.filter(option => 'routine' in option) },
    { label: 'Task views', options: options.filter(option => 'view' in option) },
  ];
  return groups.filter(group => group.options.length > 0);
}

const desktopListHeight = 420;

const useStyles = themedStyles(colors => ({
  list: { flexShrink: 1 },
  desktopList: { maxHeight: desktopListHeight },
  title: {
    height: 31,
    paddingTop: 9,
    paddingHorizontal: cardPadding,
    borderBottomWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.background,
    fontFamily: fontFamily.semibold,
    fontSize: fontSize.caption,
    lineHeight: 17,
  },
}));
