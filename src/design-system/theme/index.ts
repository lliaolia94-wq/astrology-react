/**
 * Основная тема Design System
 * Централизованная точка доступа ко всем токенам дизайна
 */

import { colors } from './colors';
import { typography } from './typography';
import { spacing } from './spacing';
import { shadows } from './shadows';
import { borderRadius } from './borderRadius';

export const theme = {
  colors,
  typography,
  spacing,
  shadows,
  borderRadius,
} as const;

export type Theme = typeof theme;

// Экспорт отдельных частей для удобства
export { colors, typography, spacing, shadows, borderRadius };

