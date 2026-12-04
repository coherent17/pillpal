import { useRef, useState } from 'react';
import { Animated, Pressable, View } from 'react-native';
import { Text } from 'react-native-paper';
import Svg, { Circle, Ellipse, G, Path, Rect } from 'react-native-svg';

import type { Outfit } from '../lib/badges';
import { cheer, type Mood } from '../lib/cheer';
import { tapFeedback } from '../lib/haptics';
import { nativeDriver, useLoop } from '../lib/useMotion';

const INK = '#263238';

function Face({ mood }: { mood: Mood }) {
  const line = { stroke: INK, strokeWidth: 3.5, strokeLinecap: 'round' as const, fill: 'none' };
  return (
    <>
      {mood === 'sleepy' ? (
        <>
          <Path d="M30 44 q6 5 12 0" {...line} />
          <Path d="M58 44 q6 5 12 0" {...line} />
        </>
      ) : mood === 'happy' ? (
        <>
          <Path d="M30 46 q6 -9 12 0" {...line} />
          <Path d="M58 46 q6 -9 12 0" {...line} />
        </>
      ) : (
        <>
          <Circle cx={36} cy={43} r={4.5} fill={INK} />
          <Circle cx={64} cy={43} r={4.5} fill={INK} />
        </>
      )}
      {mood === 'worried' ? (
        <>
          <Path d="M28 33 l13 -4" {...line} />
          <Path d="M72 33 l-13 -4" {...line} />
          <Path d="M41 64 q9 -8 18 0" {...line} />
        </>
      ) : mood === 'happy' ? (
        <Path d="M38 55 q12 18 24 0 z" fill="#7b2d3a" stroke={INK} strokeWidth={3} strokeLinejoin="round" />
      ) : mood === 'sleepy' ? (
        <Circle cx={50} cy={60} r={4} fill={INK} />
      ) : (
        <Path d="M40 57 q10 10 20 0" {...line} />
      )}
      <Ellipse cx={27} cy={55} rx={6} ry={3.5} fill="#ff8a80" opacity={0.7} />
      <Ellipse cx={73} cy={55} rx={6} ry={3.5} fill="#ff8a80" opacity={0.7} />
    </>
  );
}

function Wear({ outfit }: { outfit: Outfit }) {
  if (outfit === 'bow') return <Path d="M50 90 L32 80 V102 Z M50 90 L68 80 V102 Z M45 85 h10 v10 h-10 Z" fill="#e0447c" />;
  if (outfit === 'glasses') return <Path d="M24 36 h22 v10 q-11 10 -22 0 Z M54 36 h22 v10 q-11 10 -22 0 Z M46 38 h8 v4 h-8 Z" fill="#14181c" />;
  if (outfit === 'hat') return <Path d="M24 22 h52 v7 H24 Z M34 0 h32 v22 H34 Z" fill="#2b2f3a" />;
  if (outfit === 'crown') return <Path d="M27 24 L25 2 L38 13 L50 0 L62 13 L75 2 L73 24 Z" fill="#ffca28" stroke="#c99700" strokeWidth={2} />;
  return null;
}

/** The capsule character on its own. */
export function MascotFigure({ mood, width, outfit = 'none' }: { mood: Mood; width: number; outfit?: Outfit }) {
  return (
    <Svg width={width} height={width * 1.26} viewBox="0 0 100 126">
      <Rect x={12} y={6} width={76} height={112} rx={38} fill="#ffffff" />
      <Path d="M12 76 L88 76 L88 80 C88 101 71 118 50 118 C29 118 12 101 12 80 Z" fill="#ffc148" />
      <G><Face mood={mood} /></G>
      <Rect x={23} y={17} width={9} height={24} rx={4.5} fill="#d7f3f1" />
      <Wear outfit={outfit} />
      {mood === 'sleepy' && <Path d="M74 4 h12 l-12 12 h12" stroke="#ffe9a8" strokeWidth={3} fill="none" />}
    </Svg>
  );
}

/** A friendly capsule that floats, reacts to the day and talks when tapped. */
export function Mascot({ mood, outfit }: { mood: Mood; outfit?: Outfit }) {
  const [taps, setTaps] = useState(0);
  const float = useLoop(1500);
  const hop = useRef(new Animated.Value(0)).current;

  function poke() {
    tapFeedback();
    setTaps((n) => n + 1);
    hop.setValue(-18);
    Animated.spring(hop, { toValue: 0, friction: 3, useNativeDriver: nativeDriver }).start();
  }

  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
      <Pressable accessibilityRole="button" accessibilityLabel="和藥丸小幫手說話" onPress={poke}>
        <Animated.View style={{ transform: [{ translateY: float.interpolate({ inputRange: [0, 1], outputRange: [0, -7] }) }] }}>
          <Animated.View style={{ transform: [{ translateY: hop }] }}>
            <MascotFigure mood={mood} width={82} outfit={outfit} />
          </Animated.View>
        </Animated.View>
      </Pressable>
      <View accessibilityLiveRegion="polite" style={{ flex: 1, backgroundColor: '#ffffff', borderRadius: 18, borderBottomLeftRadius: 4, padding: 14 }}>
        <Text variant="titleMedium" style={{ color: '#12383a' }}>{cheer(mood, taps)}</Text>
      </View>
    </View>
  );
}
