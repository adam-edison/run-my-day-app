import { useRef } from 'react';
import { ScrollView, View } from 'react-native';

export default {
  ScrollView,
  View,
  createAnimatedComponent: <Component>(component: Component): Component => component,
};

export function useAnimatedRef<Element>() {
  return useRef<Element>(null);
}
