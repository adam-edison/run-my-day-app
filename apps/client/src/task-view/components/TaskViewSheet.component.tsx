import ChevronDown from 'lucide-react-native/icons/chevron-down';
import { useState } from 'react';
import { Pressable, View } from 'react-native';

import { Sheet } from '../../layout/components/Sheet.component';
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
      <View role="heading" aria-level={2} style={styles.heading}>
        <Pressable
          role="button"
          aria-label={`View, ${chosenName}`}
          style={styles.title}
          onPress={() => setIsOpen(true)}
        >
          <ThemedText variant="sectionTitle" numberOfLines={1} style={styles.name}>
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
      </View>
      <Sheet title="Choose a view" isOpen={isOpen} onClose={() => setIsOpen(false)}>
        <TaskViewList
          {...listProps}
          onChoose={id => {
            setIsOpen(false);
            onChoose(id);
          }}
        />
      </Sheet>
    </>
  );
}

const useStyles = themedStyles(() => ({
  heading: { alignSelf: 'flex-start', maxWidth: '100%' },
  title: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    maxWidth: '100%',
  },
  name: { flexShrink: 1 },
  chevron: { flexShrink: 0 },
}));
