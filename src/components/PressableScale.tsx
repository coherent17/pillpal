import { useRef, type ReactNode } from 'react';
import { Animated, Pressable, type PressableProps, type StyleProp, type ViewStyle } from 'react-native';

import { nativeDriver } from '../lib/useMotion';

/** Anything tappable that sinks a little under the finger and springs back. */
export function PressableScale({ children, style, containerStyle, ...props }: Omit<PressableProps, 'style' | 'children'> & {
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
  containerStyle?: StyleProp<ViewStyle>;
}) {
  const scale = useRef(new Animated.Value(1)).current;
  const spring = (toValue: number) => Animated.spring(scale, { toValue, friction: 4, tension: 120, useNativeDriver: nativeDriver }).start();
  return (
    <Animated.View style={[containerStyle, { transform: [{ scale }] }]}>
      <Pressable accessibilityRole="button" {...props} onPressIn={() => spring(0.94)} onPressOut={() => spring(1)} style={style}>
        {children}
      </Pressable>
    </Animated.View>
  );
}
