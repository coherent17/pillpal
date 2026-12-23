import type { ReactNode } from 'react';
import { Pressable, View, type StyleProp, type ViewStyle } from 'react-native';
import { useTheme } from 'react-native-paper';

interface Props {
  children: ReactNode;
  /** "outlined" is a white panel with a fine border, "contained" a tinted one without. */
  mode?: 'outlined' | 'contained';
  style?: StyleProp<ViewStyle>;
  onPress?: () => void;
  accessibilityLabel?: string;
}

function CardBase({ children, mode = 'outlined', style, onPress, accessibilityLabel }: Props) {
  const { colors } = useTheme();
  const look: ViewStyle = {
    borderRadius: 16,
    overflow: 'hidden',
    backgroundColor: mode === 'contained' ? colors.surfaceVariant : colors.surface,
    borderWidth: mode === 'outlined' ? 1 : 0,
    borderColor: colors.outlineVariant,
  };
  return onPress ? (
    <Pressable accessibilityRole="button" accessibilityLabel={accessibilityLabel} onPress={onPress} style={({ pressed }) => [look, style, pressed && { opacity: 0.85 }]}>
      {children}
    </Pressable>
  ) : (
    <View accessibilityLabel={accessibilityLabel} style={[look, style]}>{children}</View>
  );
}

function Content({ children, style }: { children?: ReactNode; style?: StyleProp<ViewStyle> }) {
  return <View style={[{ padding: 16 }, style]}>{children}</View>;
}

/** The app's panel, drawn flat so every screen looks the same. */
export const Card = Object.assign(CardBase, { Content });
