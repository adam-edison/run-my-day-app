import ChevronDown from 'lucide-react-native/icons/chevron-down';
import { type ComponentRef, useEffect, useRef, useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';

import { useThemeColors } from '../../theme/hooks/use-theme-colors.hook';
import { themedStyles } from '../../theme/themed-styles.hook';
import { iconStrokeWidth, radius, spacing } from '../../theme/theme.domain';
import type { DialogScrollView, ScrollingDialogContentsProps } from '../layout.domain';

const hiddenEdge = 1;

export function ScrollingDialogContents({
  footer,
  scrollRequest,
  children,
}: ScrollingDialogContentsProps) {
  const styles = useStyles();
  const colors = useThemeColors();
  const scrollRef = useRef<ComponentRef<typeof ScrollView>>(null);
  const [view, setView] = useState<DialogScrollView>({ offset: 0, height: 0, contentHeight: 0 });
  const isHiddenAbove = view.offset > hiddenEdge;
  const isHiddenBelow = view.offset + view.height < view.contentHeight - hiddenEdge;
  const edge = scrollRequest?.edge ?? null;
  const requestCount = scrollRequest?.count ?? 0;

  useEffect(() => {
    if (edge === 'end') {
      scrollRef.current?.scrollToEnd();
    }

    if (edge === 'start') {
      scrollRef.current?.scrollTo({ y: 0 });
    }
  }, [edge, requestCount]);

  return (
    <>
      <View style={styles.middle}>
        <ScrollView
          ref={scrollRef}
          scrollEventThrottle={16}
          onScroll={({ nativeEvent }) =>
            setView(current => ({ ...current, offset: nativeEvent.contentOffset.y }))
          }
          onLayout={({ nativeEvent }) =>
            setView(current => ({ ...current, height: nativeEvent.layout.height }))
          }
          onContentSizeChange={(_width, contentHeight) =>
            setView(current => ({ ...current, contentHeight }))
          }
        >
          {children}
        </ScrollView>
        {isHiddenAbove && <View aria-hidden style={[styles.edge, styles.topEdge]} />}
        {isHiddenBelow && <View aria-hidden style={[styles.edge, styles.bottomEdge]} />}
        {isHiddenBelow && (
          <View style={styles.arrowRow}>
            <Pressable
              role="button"
              aria-label="Scroll to the bottom"
              style={styles.arrow}
              onPress={() => scrollRef.current?.scrollToEnd()}
            >
              <ChevronDown
                size={18}
                color={colors.foreground}
                strokeWidth={iconStrokeWidth}
                aria-hidden
              />
            </Pressable>
          </View>
        )}
      </View>
      {footer}
    </>
  );
}

const useStyles = themedStyles(colors => ({
  middle: { flexShrink: 1, minHeight: 0, overflow: 'hidden' },
  edge: {
    position: 'absolute',
    left: 0,
    right: 0,
    height: 1,
    pointerEvents: 'none',
    boxShadow: `0 0 12px 6px ${colors.scrim}`,
  },
  topEdge: { top: -1 },
  bottomEdge: { bottom: -1 },
  arrowRow: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: spacing.sm,
    alignItems: 'center',
    pointerEvents: 'box-none',
  },
  arrow: {
    alignItems: 'center',
    justifyContent: 'center',
    width: 36,
    height: 36,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.base,
    backgroundColor: colors.card,
    boxShadow: colors.raisedShadow,
  },
}));
