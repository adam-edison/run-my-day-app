import { act, renderHook } from '@testing-library/react-native';
import type { GestureResponderEvent, LayoutChangeEvent } from 'react-native';

import { useSliderDrag } from '../../../src/form/hooks/use-slider-drag.hook';

const wide = { nativeEvent: { layout: { width: 200 } } } as LayoutChangeEvent;
const press = { nativeEvent: { pageX: 100, locationX: 100 } } as GestureResponderEvent;

describe('a drag of a slider', () => {
  it.each([
    { isDisabled: false, changes: [50] },
    { isDisabled: true, changes: [] },
  ])(
    'changes the value to $changes when the slider is disabled: $isDisabled',
    async ({ isDisabled, changes }) => {
      const onChange = jest.fn();
      const slider = { value: 10, largestValue: 100, onChange };
      const { result, rerender } = await renderHook(useSliderDrag, {
        initialProps: { ...slider, isDisabled: false },
      });
      await act(async () => result.current.dragProps.onLayout(wide));
      await act(async () => result.current.dragProps.onResponderGrant(press));

      await rerender({ ...slider, isDisabled });
      const shownDuringDrag = result.current.shownValue;
      await act(async () => result.current.dragProps.onResponderRelease(press));

      expect(shownDuringDrag).toBe(isDisabled ? 10 : 50);
      expect(onChange.mock.calls.flat()).toEqual(changes);
    }
  );
});
