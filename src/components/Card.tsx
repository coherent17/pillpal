import type { ComponentProps } from 'react';
import { Card as PaperCard, useTheme } from 'react-native-paper';

function CardBase({ style, ...props }: ComponentProps<typeof PaperCard>) {
  const { colors } = useTheme();
  // Flat, with a fine outline instead of a shadow.
  return <PaperCard mode="outlined" {...props} style={[{ backgroundColor: colors.surface, borderColor: colors.outlineVariant, borderRadius: 16 }, style]} />;
}

/** The app's panel: the Paper card, restyled so every screen looks the same. */
export const Card = Object.assign(CardBase, { Content: PaperCard.Content });
