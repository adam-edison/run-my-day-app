import ChevronDown from 'lucide-react-native/icons/chevron-down';
import { useState } from 'react';
import { Pressable } from 'react-native';

import { Dialog } from '../../layout/components/Dialog.component';
import { ThemedText } from '../../theme/components/ThemedText.component';
import { useThemeColors } from '../../theme/hooks/use-theme-colors.hook';
import { themedStyles } from '../../theme/themed-styles.hook';
import { iconStrokeWidth, spacing } from '../../theme/theme.domain';
import type { TaskViewSheetProps } from '../task-view.domain';
import { TaskViewList } from './TaskViewList.component';

export function TaskViewSheet({ chosenName, onChoose, ...listProps }: TaskViewSheetProps) {
  const styles = useStyles();
  const colors = useThemeColors();
  const [isOpen, setIsOpen] = useState(false);

  return (
    <>
      <Pressable
        role="button"
        aria-label={`View, ${chosenName}`}
        style={styles.title}
        onPress={() => setIsOpen(true)}
      >
        <ThemedText
          role="heading"
          aria-level={2}
          variant="sectionTitle"
          numberOfLines={1}
          style={styles.name}
        >
          {chosenName}
        </ThemedText>
        <ChevronDown
          size={20}
          color={colors.foreground}
          strokeWidth={iconStrokeWidth}
          style={styles.chevron}
          aria-hidden
        />
      </Pressable>
      <Dialog title="Choose a view" isOpen={isOpen} isDismissible onClose={() => setIsOpen(false)}>
        <TaskViewList
          {...listProps}
          onChoose={id => {
            setIsOpen(false);
            onChoose(id);
          }}
        />
      </Dialog>
    </>
  );
}

const useStyles = themedStyles(() => ({
  title: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    alignSelf: 'flex-start',
    maxWidth: '100%',
  },
  name: { flexShrink: 1 },
  chevron: { flexShrink: 0 },
}));
