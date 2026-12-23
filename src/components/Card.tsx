import type { ComponentProps } from 'react';
import { StyleSheet, type StyleProp, type ViewStyle } from 'react-native';
import { Card as PaperCard, useTheme } from 'react-native-paper';

type Props = Omit<ComponentProps<typeof PaperCard>, 'style' | 'mode'> & {
  mode?: 'elevated' | 'outlined' | 'contained';
  style?: StyleProp<ViewStyle>;
};

function CardBase({ style, mode = 'outlined', ...props }: Props) {
  const { colors } = useTheme();
  // Flat, with a fine outline instead of a shadow.
  const look = StyleSheet.flatten([{ backgroundColor: colors.surface, borderColor: colors.outlineVariant, borderRadius: 16 }, style]);
  return <PaperCard {...(props as ComponentProps<typeof PaperCard>)} mode={mode as 'outlined'} style={look} />;
}

/** The app's panel: the Paper card, restyled so every screen looks the same. */
export const Card = Object.assign(CardBase, { Content: PaperCard.Content });
