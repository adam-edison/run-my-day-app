import Plus from 'lucide-react-native/icons/plus';
import Search from 'lucide-react-native/icons/search';
import { View } from 'react-native';

import { IconButton } from '../../form/components/IconButton.component';
import { SearchField } from '../../form/components/SearchField.component';
import { useScreenTitleNote } from '../../layout/hooks/use-screen-title-note.hook';
import { cardPadding } from '../../layout/layout.domain';
import { BackButton } from '../../navigation/components/BackButton.component';
import { themedStyles } from '../../theme/themed-styles.hook';
import type { LabelsHeaderProps } from '../label.domain';
import { LABEL_KIND_TEXTS } from '../label.messages';
import { LabelFoldAll } from './LabelFoldAll.component';

export function LabelsHeader({ kind, search, folds, onSearch, onAdd }: LabelsHeaderProps) {
  const styles = useStyles();
  const { one, many } = LABEL_KIND_TEXTS[kind];
  const isSearching = search !== null;
  useScreenTitleNote({ text: 'Settings', place: 'above' });

  return (
    <>
      <BackButton
        fallback="/settings"
        end={
          <>
            <IconButton
              label={isSearching ? 'Close search' : `Search ${many}`}
              icon={Search}
              isInBar
              onPress={() => onSearch(isSearching ? null : '')}
            />
            {kind === 'tag' && <LabelFoldAll folds={folds} />}
            <IconButton label={`New ${one}`} icon={Plus} isInBar onPress={onAdd} />
          </>
        }
      />
      {isSearching && (
        <View style={styles.search}>
          <SearchField
            label={`Search ${many}`}
            value={search}
            isIconShown={false}
            autoFocus
            onChangeText={onSearch}
          />
        </View>
      )}
    </>
  );
}

const useStyles = themedStyles(colors => ({
  search: {
    paddingVertical: 9,
    paddingHorizontal: cardPadding,
    borderBottomWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.background,
  },
}));
