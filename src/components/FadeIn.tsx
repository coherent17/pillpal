import { useEffect, useRef, type ReactNode } from 'react';
import { Animated, Platform } from 'react-native';

/** Content slides up gently when it first appears. */
export function FadeIn({ children, delay = 0 }: { children: ReactNode; delay?: number }) {
  const progress = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.timing(progress, { toValue: 1, duration: 280, delay, useNativeDriver: Platform.OS !== 'web' }).start();
  }, [progress, delay]);

  return (
    <Animated.View
      style={{ opacity: progress, transform: [{ translateY: progress.interpolate({ inputRange: [0, 1], outputRange: [12, 0] }) }] }}
    >
      {children}
    </Animated.View>
  );
}
