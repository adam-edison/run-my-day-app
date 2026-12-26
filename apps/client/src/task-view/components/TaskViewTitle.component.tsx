import ChevronDown from 'lucide-react-native/icons/chevron-down';
import { useEffect, useRef, useState } from 'react';
import { Pressable, View } from 'react-native';

import { useChoiceAfterClose } from '../../form/hooks/use-choice-after-close.hook';
import { Drawer } from '../../layout/components/Drawer.component';
import type { ViewElement } from '../../layout/layout.domain';
import { ThemedText } from '../../theme/components/ThemedText.component';
import { useThemeColors } from '../../theme/hooks/use-theme-colors.hook';
import { themedStyles } from '../../theme/themed-styles.hook';
import { fontFamily, iconStrokeWidth } from '../../theme/theme.domain';
import type { TaskViewTitleProps } from '../task-view.domain';
import { toViewLabel } from '../task-view.messages';
import { TaskViewList } from './TaskViewList.component';

export function TaskViewTitle({
  chosenName,
  count,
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
  const [isOpen, setIsOpen] = useState(false);
  const rename = useChoiceAfterClose(onRename, true);
  const deletion = useChoiceAfterClose(onDelete, true);

  useEffect(() => {
    if (wasOpen.current && !isOpen) {
      titleRef.current?.focus();
    }
    wasOpen.current = isOpen;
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
          aria-label={toViewLabel(chosenName, count)}
          aria-haspopup="dialog"
          style={styles.title}
          onPress={() => setIsOpen(true)}
        >
          <ThemedText numberOfLines={1} style={styles.name}>
            {chosenName}
          </ThemedText>
          {count !== null && (
            <ThemedText variant="muted" style={styles.count}>
              {count}
            </ThemedText>
          )}
          <ChevronDown
            size={16}
            color={colors.mutedForeground}
            strokeWidth={iconStrokeWidth}
            style={styles.chevron}
            aria-hidden
          />
        </Pressable>
      </View>
      <Drawer
        title="Choose a view"
        isOpen={isOpen}
        onDismiss={() => {
          rename.applyChoice();
          deletion.applyChoice();
        }}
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
            setIsOpen(false);
            rename.choose(id);
          }}
          onDelete={id => {
            setIsOpen(false);
            deletion.choose(id);
          }}
        />
      </Drawer>
    </>
  );
}

const useStyles = themedStyles(() => ({
  heading: { flex: 1, minWidth: 0, alignItems: 'flex-start' },
  title: { flexDirection: 'row', alignItems: 'center', gap: 6, maxWidth: '100%', height: 43 },
  name: { flexShrink: 1, fontFamily: fontFamily.semibold, fontSize: 15.5 },
  count: { flexShrink: 0, fontFamily: fontFamily.medium, fontSize: 12.5 },
  chevron: { flexShrink: 0 },
}));
