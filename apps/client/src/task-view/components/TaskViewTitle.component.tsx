import ChevronDown from 'lucide-react-native/icons/chevron-down';
import { useEffect, useRef, useState } from 'react';
import { Pressable, View } from 'react-native';

import { AnchoredDialog } from '../../layout/components/AnchoredDialog.component';
import { useAnchorTop } from '../../layout/hooks/use-anchor-top.hook';
import type { ViewElement } from '../../layout/layout.domain';
import { ThemedText } from '../../theme/components/ThemedText.component';
import { useThemeColors } from '../../theme/hooks/use-theme-colors.hook';
import { themedStyles } from '../../theme/themed-styles.hook';
import { iconStrokeWidth, spacing } from '../../theme/theme.domain';
import type { TaskViewTitleProps } from '../task-view.domain';
import { TaskViewList } from './TaskViewList.component';

export function TaskViewTitle({
  chosenName,
  onChoose,
  onRename,
  onDelete,
  focusReturnViewId,
  onFocusReturned,
  ...listProps
}: TaskViewTitleProps) {
  const styles = useStyles();
  const colors = useThemeColors();
  const titleRef = useRef<ViewElement>(null);
  const wasOpen = useRef(false);
  const isFocusHandedOff = useRef(false);
  const [isOpen, setIsOpen] = useState(false);
  const top = useAnchorTop(titleRef, isOpen);

  useEffect(() => {
    if (wasOpen.current && !isOpen && !isFocusHandedOff.current) {
      titleRef.current?.focus();
    }
    wasOpen.current = isOpen;
    isFocusHandedOff.current = false;
  }, [isOpen]);

  useEffect(() => {
    if (focusReturnViewId !== null && !isOpen) {
      titleRef.current?.focus();
      onFocusReturned();
    }
  }, [focusReturnViewId, isOpen, onFocusReturned]);

  return (
    <>
      <View role="heading" aria-level={2} style={styles.heading}>
        <Pressable
          ref={titleRef}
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
      <AnchoredDialog
        title="Choose a view"
        isOpen={isOpen}
        top={top}
        onClose={() => setIsOpen(false)}
      >
        <TaskViewList
          {...listProps}
          focusReturnViewId={null}
          onFocusReturned={onFocusReturned}
          onChoose={id => {
            setIsOpen(false);
            onChoose(id);
          }}
          onRename={id => {
            isFocusHandedOff.current = true;
            setIsOpen(false);
            onRename(id);
          }}
          onDelete={id => {
            isFocusHandedOff.current = true;
            setIsOpen(false);
            onDelete(id);
          }}
        />
      </AnchoredDialog>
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
