import { Pressable, ScrollView, StyleSheet } from 'react-native';

import { ThemedText } from '../../theme/components/ThemedText.component';
import { themedStyles } from '../../theme/themed-styles.hook';
import { fontFamily, radius } from '../../theme/theme.domain';
import { toTotalText } from '../library.messages';
import type { LibraryTabsProps } from '../music-library.domain';
import { libraryListNames, libraryLists } from '../track-group.messages';

export function LibraryTabs({ list: chosenList, count, onChoose }: LibraryTabsProps) {
  const styles = useStyles();
  const countText = toTotalText(count);

  return (
    <ScrollView
      horizontal
      role="tablist"
      aria-label="Browse by"
      showsHorizontalScrollIndicator={false}
      style={styles.tabs}
      contentContainerStyle={styles.row}
    >
      {libraryLists.map(list => {
        const name = libraryListNames[list];
        const isChosen = list === chosenList;
        return (
          <Pressable
            key={list}
            role="tab"
            aria-label={isChosen ? `${name}, ${countText}` : name}
            aria-selected={isChosen}
            hitSlop={{ top: 6, bottom: 6 }}
            style={StyleSheet.flatten([styles.tab, isChosen && styles.chosenTab])}
            onPress={() => onChoose(list)}
          >
            <ThemedText style={[styles.name, isChosen && styles.chosenName]}>{name}</ThemedText>
            {isChosen && (
              <ThemedText variant="muted" style={styles.name}>
                {countText}
              </ThemedText>
            )}
          </Pressable>
        );
      })}
    </ScrollView>
  );
}

const useStyles = themedStyles(colors => ({
  tabs: { flex: 1, minWidth: 0, marginLeft: -6 },
  row: { alignItems: 'center', gap: 4 },
  tab: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    height: 32,
    paddingHorizontal: 8,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.base,
    backgroundColor: colors.card,
  },
  chosenTab: { borderColor: colors.foreground },
  name: { fontFamily: fontFamily.medium, fontSize: 13.5 },
  chosenName: { fontFamily: fontFamily.semibold },
}));
