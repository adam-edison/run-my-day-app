import { type DialPoint, toDialMinute } from '@run-my-day/core/due-dialog';
import { useRef } from 'react';
import type { GestureResponderEvent } from 'react-native';
import { Pressable, Text, View } from 'react-native';
import Svg, { Circle, Line } from 'react-native-svg';

import type { ViewElement } from '../../layout/layout.domain';
import { useThemeColors } from '../../theme/hooks/use-theme-colors.hook';
import { themedStyles } from '../../theme/themed-styles.hook';
import { fontFamily, fontSize, radius } from '../../theme/theme.domain';
import { type DueClockFaceProps, dialRadius } from '../due.domain';

const choiceSize = 36;

const faceSize = (dialRadius.outer + choiceSize / 2 + 4) * 2;

const center = faceSize / 2;

export function DueClockFace({
  label,
  choices,
  chosenValue,
  handPoint,
  canEdit,
  onPressValue,
  onDragMinute,
}: DueClockFaceProps) {
  const styles = useStyles();
  const colors = useThemeColors();
  const faceRef = useRef<ViewElement>(null);
  const dragHandlers = toDragHandlers({ canEdit, onDragMinute });

  return (
    <View ref={faceRef} tabIndex={-1} style={styles.face} {...dragHandlers}>
      <Svg width={faceSize} height={faceSize} style={styles.hand} pointerEvents="none">
        <Circle cx={center} cy={center} r={3} fill={colors.primary} />
        {handPoint && (
          <Line
            x1={center}
            y1={center}
            x2={center + handPoint.x}
            y2={center + handPoint.y}
            stroke={colors.primary}
            strokeWidth={2}
          />
        )}
        {handPoint && (
          <Circle
            cx={center + handPoint.x}
            cy={center + handPoint.y}
            r={choiceSize / 2}
            fill={colors.primary}
          />
        )}
      </Svg>
      <View role="radiogroup" aria-label={label} style={styles.choices}>
        {choices.map(choice => (
          <Pressable
            key={choice.value}
            role="radio"
            aria-checked={choice.value === chosenValue}
            disabled={!canEdit}
            style={[styles.choice, toChoicePosition(choice.point)]}
            onPress={() => {
              faceRef.current?.focus();
              onPressValue(choice.value);
            }}
          >
            <Text style={[styles.text, choice.value === chosenValue && styles.chosenText]}>
              {choice.label}
            </Text>
          </Pressable>
        ))}
      </View>
    </View>
  );
}

function toDragHandlers({
  canEdit,
  onDragMinute,
}: Pick<DueClockFaceProps, 'canEdit' | 'onDragMinute'>) {
  if (!canEdit || onDragMinute === undefined) {
    return {};
  }

  const dragHand = toHandDrag(onDragMinute);
  return {
    onStartShouldSetResponder: () => true,
    onMoveShouldSetResponderCapture: () => true,
    onResponderGrant: dragHand,
    onResponderMove: dragHand,
    onResponderRelease: dragHand,
  };
}

function toHandDrag(onDragMinute: (minute: number) => void) {
  return (event: GestureResponderEvent) => {
    const { locationX, locationY } = event.nativeEvent;
    const minute = toDialMinute({ x: locationX - center, y: locationY - center });
    onDragMinute(minute);
  };
}

function toChoicePosition(point: DialPoint) {
  return {
    left: center + point.x - choiceSize / 2,
    top: center + point.y - choiceSize / 2,
  };
}

const useStyles = themedStyles(colors => ({
  face: {
    width: faceSize,
    height: faceSize,
    alignSelf: 'center',
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.round,
    backgroundColor: colors.background,
    userSelect: 'none',
  },
  hand: { position: 'absolute', top: 0, left: 0 },
  choices: { position: 'absolute', top: 0, left: 0, width: faceSize, height: faceSize },
  choice: {
    position: 'absolute',
    width: choiceSize,
    height: choiceSize,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.base,
  },
  text: { color: colors.foreground, fontFamily: fontFamily.medium, fontSize: fontSize.body },
  chosenText: { color: colors.primaryForeground },
}));
