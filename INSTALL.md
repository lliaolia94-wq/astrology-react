# Инструкция по установке и запуску

## Требования

- Node.js версии 18 или выше
- npm или yarn

## Установка

1. Установите зависимости:
```bash
npm install
```

## Запуск проекта

### Режим разработки
```bash
npm run dev
```

Приложение будет доступно по адресу: `http://localhost:5173`

### Сборка для продакшена
```bash
npm run build
```

### Предпросмотр продакшен сборки
```bash
npm run preview
```

## Структура проекта

```
astrology-react/
├── public/                 # Публичные файлы
├── src/
│   ├── design-system/     # Design System
│   │   ├── components/    # Базовые компоненты
│   │   └── theme/         # Токены дизайна
│   ├── components/        # Компоненты приложения
│   ├── screens/           # Экраны приложения
│   ├── hooks/             # Кастомные хуки
│   ├── utils/             # Утилиты
│   ├── types/             # TypeScript типы
│   ├── App.tsx            # Главный компонент
│   └── main.tsx           # Точка входа
├── index.html
├── package.json
├── tsconfig.json
└── vite.config.ts
```

## Настройка алиасов путей

Проект использует алиасы для импортов:
- `@/*` - корень src
- `@components/*` - компоненты приложения
- `@screens/*` - экраны
- `@design-system/*` - Design System
- `@utils/*` - утилиты
- `@hooks/*` - хуки
- `@types/*` - типы

## Разработка

### Добавление нового компонента Design System

1. Создайте папку в `src/design-system/components/`
2. Создайте компонент с файлами:
   - `ComponentName.tsx` - компонент
   - `ComponentName.css` - стили
   - `index.ts` - экспорт
3. Добавьте экспорт в `src/design-system/components/index.ts`

### Добавление нового экрана

1. Создайте папку в `src/screens/`
2. Создайте экран с файлами:
   - `ScreenName.tsx` - экран
   - `ScreenName.css` - стили
   - `index.ts` - экспорт
3. Добавьте маршрут в `src/App.tsx`
4. Добавьте пункт в навигацию

## Стилизация

Проект использует CSS модули и глобальные стили. Все токены дизайна находятся в `src/design-system/theme/`.

### Изменение темы

Отредактируйте файлы в `src/design-system/theme/`:
- `colors.ts` - цвета
- `typography.ts` - типографика
- `spacing.ts` - отступы
- `shadows.ts` - тени
- `borderRadius.ts` - скругления

