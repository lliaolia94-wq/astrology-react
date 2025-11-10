# Быстрый старт

## Проблема: npm не найден в CMD

После установки Node.js через winget, переменные окружения PATH могут не обновиться в текущей сессии CMD.

## Решение 1: Перезапустить CMD (Рекомендуется)

1. **Закройте текущее окно CMD**
2. **Откройте новое окно CMD**
3. Перейдите в папку проекта:
   ```
   cd D:\ProgectAstra\V2\astrology-react
   ```
4. Запустите dev-сервер:
   ```
   npm run dev
   ```

## Решение 2: Использовать bat-файл

В папке проекта есть файл `start-dev.bat`. Просто запустите его двойным кликом.

Или из CMD:
```
start-dev.bat
```

## Решение 3: Обновить PATH вручную в текущей сессии CMD

Выполните в CMD:
```cmd
set PATH=%PATH%;C:\Program Files\nodejs
```

Затем проверьте:
```cmd
node --version
npm --version
```

Если команды работают, запустите:
```cmd
npm run dev
```

## Решение 4: Использовать PowerShell

PowerShell обычно лучше обрабатывает обновление PATH:

1. Откройте PowerShell
2. Перейдите в папку проекта:
   ```powershell
   cd D:\ProgectAstra\V2\astrology-react
   ```
3. Обновите PATH:
   ```powershell
   $env:Path = [System.Environment]::GetEnvironmentVariable("Path","Machine") + ";" + [System.Environment]::GetEnvironmentVariable("Path","User")
   ```
4. Запустите:
   ```powershell
   npm run dev
   ```

## Проверка установки Node.js

Node.js должен быть установлен в: `C:\Program Files\nodejs\`

Проверьте наличие файлов:
- `C:\Program Files\nodejs\node.exe`
- `C:\Program Files\nodejs\npm.cmd`

## Если ничего не помогает

1. **Перезагрузите компьютер** - это обновит все переменные окружения
2. Или добавьте путь вручную в системные переменные окружения:
   - Win + R → `sysdm.cpl` → Вкладка "Дополнительно" → "Переменные среды"
   - В "Системные переменные" найдите `Path`
   - Убедитесь, что есть `C:\Program Files\nodejs`
   - Если нет - добавьте

## После успешного запуска

Откройте браузер и перейдите на:
- http://localhost:5173

Вы увидите приложение Astrology React!

