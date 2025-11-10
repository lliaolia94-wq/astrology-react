# Настройки шрифтов приложения

## Текущие рабочие шрифты

### Основной шрифт: **sans-serif**
- **Источник**: Системные шрифты (используется стандартный sans-serif браузера)
- **Платформы**: 
  - macOS: San Francisco (SF Pro)
  - Windows: Segoe UI
  - Android: Roboto
  - Linux: система по умолчанию
- **Использование**: Основной шрифт для всего интерфейса
- **Преимущества**: Быстрая загрузка, нативный вид для каждой платформы

### Вторичный шрифт: **sans-serif**
- **Источник**: Системные шрифты
- **Использование**: Запасной вариант (идентичен основному)

### Моноширинный шрифт: **SF Mono / Monaco / Cascadia Code**
- **Источник**: Системные шрифты
- **Использование**: Код, техническая информация

## Глобальные настройки

Все настройки шрифтов централизованы в `src/index.css` через CSS переменные:

### CSS Переменные (в `:root`)

```css
/* Семейства шрифтов */
--font-family-primary: sans-serif;
--font-family-secondary: sans-serif;
--font-family-mono: "SF Mono", Monaco, ...;

/* Размеры */
--font-size-xs: 0.75rem;    /* 12px */
--font-size-sm: 0.875rem;   /* 14px */
--font-size-base: 1rem;     /* 16px */
--font-size-lg: 1.125rem;   /* 18px */
--font-size-xl: 1.25rem;    /* 20px */
--font-size-2xl: 1.5rem;    /* 24px */
--font-size-3xl: 1.875rem;  /* 30px */
--font-size-4xl: 2.25rem;   /* 36px */
--font-size-5xl: 3rem;      /* 48px */

/* Высота строк */
--line-height-none: 1;
--line-height-tight: 1.25;
--line-height-snug: 1.375;
--line-height-normal: 1.5;
--line-height-relaxed: 1.625;
--line-height-loose: 2;

/* Веса */
--font-weight-light: 300;
--font-weight-normal: 400;
--font-weight-medium: 500;
--font-weight-semibold: 600;
--font-weight-bold: 700;
```

## Структура файлов

1. **`src/index.css`** - Глобальные CSS переменные и настройки
2. **`src/design-system/theme/typography.ts`** - TypeScript типы и значения
3. **`src/design-system/components/Typography/Typography.css`** - Стили компонента Typography (использует CSS переменные)
4. **`index.html`** - Без внешних шрифтов (используются системные)

## Использование

### В CSS
```css
.my-element {
  font-family: var(--font-family-primary);
  font-size: var(--font-size-base);
  font-weight: var(--font-weight-medium);
  line-height: var(--line-height-normal);
}
```

### В TypeScript/React
```typescript
import { typography } from '@/design-system/theme';

// Использование значений
const fontSize = typography.fontSize.base; // '1rem'
const fontWeight = typography.fontWeight.medium; // 500
```

### Через компонент Typography
```tsx
import { Typography } from '@/design-system/components';

<Typography variant="h1">Заголовок</Typography>
<Typography variant="body">Текст</Typography>
```

## Изменение шрифтов

Чтобы изменить основной шрифт приложения:

1. **Обновите CSS переменные** в `src/index.css`
2. **Обновите TypeScript типы** в `src/design-system/theme/typography.ts`
3. **Обновите загрузку шрифта** в `index.html` (если нужен внешний шрифт)
4. **Проверьте все компоненты**, использующие жестко прописанные значения

## Рекомендации

- Всегда используйте CSS переменные в стилях
- Не хардкодьте значения шрифтов напрямую
- Используйте компонент Typography для текста
- При добавлении нового шрифта обновляйте этот документ

