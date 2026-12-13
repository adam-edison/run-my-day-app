import { type DialPoint, toDialMinute } from '@run-my-day/core/task';
import type { GestureResponderEvent } from 'react-native';
import { Pressable, Text, View } from 'react-native';
import Svg, { Circle, Line } from 'react-native-svg';

import { themedStyles } from '../../theme/themed-styles.hook';
import { useThemeColors } from '../../theme/hooks/use-theme-colors.hook';
import { fontFamily, fontSize, radius } from '../../theme/theme.domain';
import { type ClockDragInput, type DueClockFaceProps, dialRadius } from '../repeat.domain';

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
  const dragHandlers = toDragHandlers({ canEdit, onPressValue, onDragMinute });

  return (
    <View style={styles.face} {...dragHandlers}>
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
            onPress={() => onPressValue(choice.value)}
          >
            <Text style={styles.text}>{choice.label}</Text>
          </Pressable>
        ))}
      </View>
    </View>
  );
}

function toDragHandlers({ canEdit, onPressValue, onDragMinute }: ClockDragInput) {
  if (!canEdit || onDragMinute === undefined) {
    return {};
  }

  return {
    onStartShouldSetResponder: () => true,
    onMoveShouldSetResponderCapture: () => true,
    onResponderGrant: (event: GestureResponderEvent) => {
      const minute = toEventMinute(event);
      onDragMinute(minute);
    },
    onResponderMove: (event: GestureResponderEvent) => {
      const minute = toEventMinute(event);
      onDragMinute(minute);
    },
    onResponderRelease: (event: GestureResponderEvent) => {
      const minute = toEventMinute(event);
      onPressValue(minute);
    },
  };
}

function toEventMinute(event: GestureResponderEvent): number {
  const { locationX, locationY } = event.nativeEvent;
  return toDialMinute({ x: locationX - center, y: locationY - center });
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
    borderRadius: radius.pill,
    backgroundColor: colors.accent,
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
    borderRadius: radius.pill,
  },
  text: { color: colors.foreground, fontFamily: fontFamily.medium, fontSize: fontSize.body },
}));
