import { StyleSheet, View } from 'react-native';
import Svg, { Circle, Ellipse, G, Path } from 'react-native-svg';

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

const cloud = (x: number, y: number, scale: number) => (
  <G transform={`translate(${x} ${y}) scale(${scale})`} fill="#ffffff" opacity={0.35}>
    <Ellipse cx={0} cy={8} rx={30} ry={10} />
    <Circle cx={-8} cy={3} r={11} />
    <Circle cx={9} cy={0} r={14} />
  </G>
);

/** A small painted landscape with a sun or moon that follows the time of day. */
export function SkyArt({ sky }: { sky: Sky }) {
  const night = sky === 'night';
  const sunY = sky === 'day' ? 28 : sky === 'morning' ? 46 : 62;
  return (
    <View pointerEvents="none" accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={local.frame}>
      <Svg width="100%" height="100%" viewBox="0 0 360 100" preserveAspectRatio="xMidYMax slice">
        {night ? (
          <>
            {STARS.map(([x, y]) => <Circle key={`${x}-${y}`} cx={x} cy={y} r={1.8} fill="#ffffff" opacity={0.85} />)}
            <Path d="M296 14 a24 24 0 1 0 22 36 a19 19 0 1 1 -22 -36 z" fill="#ffe9a8" />
          </>
        ) : (
          <>
            <Circle cx={296} cy={sunY} r={34} fill="#ffd36b" opacity={0.25} />
            <Circle cx={296} cy={sunY} r={22} fill={sky === 'evening' ? '#ffab6b' : '#ffd35c'} />
            {cloud(86, 22, 1)}
            {cloud(206, 38, 0.7)}
          </>
        )}
        <Path d="M0 74 C60 40 130 52 190 72 C250 92 300 52 360 62 L360 100 L0 100 Z" fill="#ffffff" opacity={0.14} />
        <Path d="M0 90 C70 62 150 98 230 80 C290 66 330 78 360 86 L360 100 L0 100 Z" fill="#ffffff" opacity={0.2} />
      </Svg>
    </View>
  );
}

const local = StyleSheet.create({
  // Bleeds to the edges of the header card, which has 20 points of padding.
  frame: { height: 92, marginHorizontal: -20, marginTop: -20, overflow: 'hidden' },
});
