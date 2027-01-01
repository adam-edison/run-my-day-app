import type { StepMusic } from '@run-my-day/core/run-music';

import { SearchField } from '../../form/components/SearchField.component';
import { PageMessage } from '../../layout/components/PageMessage.component';
import { PageList } from '../../navigation/components/PageList.component';
import { PageListHeader } from '../../navigation/components/PageListHeader.component';
import { pageListHeaderHeight } from '../../navigation/page-list.domain';
import { themedStyles } from '../../theme/themed-styles.hook';
import { rowMinHeight } from '../../theme/theme.domain';
import type { MusicChoiceListProps } from '../music-setting.domain';
import { MusicChoiceRow } from './MusicChoiceRow.component';

export function MusicChoiceList<Music extends StepMusic>({
  searchLabel,
  search,
  items,
  isDisabled,
  onSearch,
  onChoose,
}: MusicChoiceListProps<Music>) {
  const styles = useStyles();

  return (
    <>
      <SearchField
        label={searchLabel}
        value={search}
        style={styles.search}
        onChangeText={onSearch}
      />
      {items.length === 0 ? (
        <PageMessage kind="empty" message="No music matches." />
      ) : (
        <PageList
          label="Music to choose"
          itemHeight={item => (item.type === 'heading' ? pageListHeaderHeight : rowMinHeight)}
          data={items}
          scrollResetKey={search}
          keyExtractor={item => item.key}
          renderItem={item =>
            item.type === 'heading' ? (
              <PageListHeader label={item.name} />
            ) : (
              <MusicChoiceRow
                choice={item}
                isDisabled={isDisabled}
                onPress={() => onChoose(item.music)}
              />
            )
          }
        />
      )}
    </>
  );
}

const useStyles = themedStyles(colors => ({
  search: {
    height: 44,
    paddingHorizontal: 15,
    borderWidth: 0,
    borderBottomWidth: 1,
    borderColor: colors.border,
    borderRadius: 0,
    backgroundColor: colors.background,
  },
}));
