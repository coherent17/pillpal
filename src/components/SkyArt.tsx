import { Animated, StyleSheet, View } from 'react-native';
import Svg, { Circle, Defs, Ellipse, G, LinearGradient, Path, Stop } from 'react-native-svg';

import { useLoop } from '../lib/useMotion';

export type Sky = 'morning' | 'day' | 'evening' | 'night';

export function skyAt(now: Date): Sky {
  const hour = now.getHours();
  if (hour >= 5 && hour < 11) return 'morning';
  if (hour >= 11 && hour < 17) return 'day';
  if (hour >= 17 && hour < 20) return 'evening';
  return 'night';
}

/** Header colors, all dark enough for white text. */
export const SKY_COLORS: Record<Sky, [string, string]> = {
  morning: ['#00595f', '#0a7c78'],
  day: ['#07558a', '#08788c'],
  evening: ['#5b2f70', '#a3434f'],
  night: ['#101c40', '#2f3a78'],
};

const STARS = [[24, 18], [70, 40], [118, 14], [166, 34], [214, 12], [334, 52], [262, 22]];

function Cloud({ left, top, size, travel, duration }: { left: `${number}%`; top: number; size: number; travel: number; duration: number }) {
  const drift = useLoop(duration);
  return (
    <Animated.View style={{ position: 'absolute', left, top, transform: [{ translateX: drift.interpolate({ inputRange: [0, 1], outputRange: [-travel, travel] }) }] }}>
      <Svg width={64 * size} height={34 * size} viewBox="-32 -16 64 34">
        <G fill="#ffffff" opacity={0.4}>
          <Ellipse cx={0} cy={8} rx={30} ry={9} />
          <Circle cx={-8} cy={3} r={11} />
          <Circle cx={9} cy={0} r={14} />
        </G>
      </Svg>
    </Animated.View>
  );
}

function Stars({ odd }: { odd: boolean }) {
  const twinkle = useLoop(odd ? 900 : 1400);
  return (
    <Animated.View style={[StyleSheet.absoluteFill, { opacity: twinkle.interpolate({ inputRange: [0, 1], outputRange: [1, 0.25] }) }]}>
      <Svg width="100%" height="100%" viewBox="0 0 360 100" preserveAspectRatio="xMidYMax slice">
        {STARS.filter((_, i) => (i % 2 === 1) === odd).map(([x, y]) => <Circle key={x} cx={x} cy={y} r={2} fill="#ffffff" />)}
      </Svg>
    </Animated.View>
  );
}

/** A small living landscape: drifting clouds by day, twinkling stars by night. */
export function SkyArt({ sky }: { sky: Sky }) {
  const night = sky === 'night';
  const sunY = sky === 'day' ? 28 : sky === 'morning' ? 46 : 62;
  return (
    <View pointerEvents="none" accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={local.frame}>
      {night && <><Stars odd={false} /><Stars odd /></>}
      <Svg width="100%" height="100%" viewBox="0 0 360 100" preserveAspectRatio="xMidYMax slice">
        <Defs>
          {/* Hills fade out at the bottom so they melt into the card. */}
          <LinearGradient id="hill" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0.4" stopColor="#ffffff" stopOpacity={0.24} />
            <Stop offset="1" stopColor="#ffffff" stopOpacity={0} />
          </LinearGradient>
        </Defs>
        {night ? (
          <Path d="M296 14 a24 24 0 1 0 22 36 a19 19 0 1 1 -22 -36 z" fill="#ffe9a8" />
        ) : (
          <>
            <Circle cx={296} cy={sunY} r={34} fill="#ffd36b" opacity={0.25} />
            <Circle cx={296} cy={sunY} r={22} fill={sky === 'evening' ? '#ffab6b' : '#ffd35c'} />
          </>
        )}
        <Path d="M0 60 C60 30 130 44 190 66 C250 88 300 42 360 52 L360 100 L0 100 Z" fill="url(#hill)" />
        <Path d="M0 80 C70 52 150 90 230 70 C290 54 330 68 360 76 L360 100 L0 100 Z" fill="url(#hill)" />
      </Svg>
      {!night && (
        <>
          <Cloud left="16%" top={10} size={1} travel={26} duration={7000} />
          <Cloud left="52%" top={30} size={0.7} travel={34} duration={9500} />
        </>
      )}
    </View>
  );
}

const local = StyleSheet.create({
  // Bleeds to the edges of the header card, which has 20 points of padding.
  frame: { height: 92, marginHorizontal: -20, marginTop: -20, overflow: 'hidden' },
});
