export const colors = {
  burgundy: '#632C3B',
  burgundyLight: '#814A57',
  dustyRose: '#A66C70',
  beige: '#E9DCCB',
  cream: '#FAF7F1',
  white: '#FFFFFF',
  brown: '#493B36',
  textSecondary: '#887A73',
  overlay: 'rgba(73, 59, 54, 0.45)',
} as const;

export type ColorName = keyof typeof colors;
