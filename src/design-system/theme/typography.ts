/**
 * Типографика Design System
 * Читаемая, с четкой иерархией
 * 
 * ВАЖНО: Глобальные настройки шрифтов определены в src/index.css через CSS переменные.
 * Этот файл содержит TypeScript типы и значения для использования в JS/TS коде.
 * CSS переменные используются в стилях (см. Typography.css и другие компоненты).
 * 
 * Текущие рабочие шрифты:
 * - Primary: sans-serif (системные шрифты)
 * - Secondary: sans-serif (системные шрифты)
 * - Mono: SF Mono (системный, macOS) / Monaco / Cascadia Code
 */

export const typography = {
  // Семейства шрифтов
  // Соответствуют CSS переменным: --font-family-primary, --font-family-secondary, --font-family-mono
  fontFamily: {
    primary: 'sans-serif',
    secondary: 'sans-serif',
    mono: '"SF Mono", Monaco, "Cascadia Code", "Roboto Mono", Consolas, monospace',
  },

  // Размеры шрифтов
  // Соответствуют CSS переменным: --font-size-xs, --font-size-sm, и т.д.
  fontSize: {
    xs: '0.75rem',    // 12px | --font-size-xs
    sm: '0.875rem',   // 14px | --font-size-sm
    base: '1rem',     // 16px | --font-size-base
    lg: '1.125rem',   // 18px | --font-size-lg
    xl: '1.25rem',    // 20px | --font-size-xl
    '2xl': '1.5rem',  // 24px | --font-size-2xl
    '3xl': '1.875rem', // 30px | --font-size-3xl
    '4xl': '2.25rem',  // 36px | --font-size-4xl
    '5xl': '3rem',     // 48px | --font-size-5xl
  },

  // Высота строк
  // Соответствуют CSS переменным: --line-height-none, --line-height-tight, и т.д.
  lineHeight: {
    none: 1,          // --line-height-none
    tight: 1.25,      // --line-height-tight
    snug: 1.375,      // --line-height-snug
    normal: 1.5,      // --line-height-normal
    relaxed: 1.625,   // --line-height-relaxed
    loose: 2,         // --line-height-loose
  },

  // Веса шрифтов
  // Соответствуют CSS переменным: --font-weight-light, --font-weight-normal, и т.д.
  // Системные шрифты обычно поддерживают стандартные веса
  fontWeight: {
    light: 300,       // --font-weight-light
    normal: 400,      // --font-weight-normal
    medium: 500,      // --font-weight-medium
    semibold: 600,    // --font-weight-semibold
    bold: 700,        // --font-weight-bold
  },

  // Стили текста (пресеты)
  styles: {
    h1: {
      fontSize: '2.25rem',
      lineHeight: 1.2,
      fontWeight: 700,
      fontFamily: 'primary',
    },
    h2: {
      fontSize: '1.875rem',
      lineHeight: 1.3,
      fontWeight: 600,
      fontFamily: 'primary',
    },
    h3: {
      fontSize: '1.5rem',
      lineHeight: 1.4,
      fontWeight: 600,
      fontFamily: 'primary',
    },
    h4: {
      fontSize: '1.25rem',
      lineHeight: 1.5,
      fontWeight: 600,
      fontFamily: 'primary',
    },
    body: {
      fontSize: '1rem',
      lineHeight: 1.5,
      fontWeight: 400,
      fontFamily: 'primary',
    },
    bodySmall: {
      fontSize: '0.875rem',
      lineHeight: 1.5,
      fontWeight: 400,
      fontFamily: 'primary',
    },
    caption: {
      fontSize: '0.75rem',
      lineHeight: 1.4,
      fontWeight: 400,
      fontFamily: 'primary',
    },
    button: {
      fontSize: '1rem',
      lineHeight: 1.5,
      fontWeight: 500,
      fontFamily: 'primary',
    },
  },
} as const;

export type Typography = typeof typography;

