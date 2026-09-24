# Инструкция по публикации проекта на GitHub

## Шаг 1: Создайте репозиторий на GitHub

1. Перейдите на https://github.com/lliaolia94-wq?tab=repositories
2. Нажмите кнопку **"New"** (зеленая кнопка справа)
3. Заполните форму:
   - **Repository name**: `astrology-react` (или другое имя на ваш выбор)
   - **Description**: `Астопсихологическое приложение на React с TypeScript`
   - Выберите **Public** или **Private**
   - **НЕ** добавляйте README, .gitignore или лицензию (они уже есть в проекте)
4. Нажмите **"Create repository"**

## Шаг 2: Подключите remote и опубликуйте код

После создания репозитория выполните следующие команды в терминале:

```bash
# Подключите удаленный репозиторий (замените YOUR_USERNAME на ваш GitHub username)
git remote add origin https://github.com/lliaolia94-wq/astrology-react.git

# Переименуйте текущую ветку в main (если нужно)
git branch -M main

# Отправьте код на GitHub
git push -u origin main
```

Если вы хотите опубликовать текущую ветку "Ф2":

```bash
git remote add origin https://github.com/lliaolia94-wq/astrology-react.git
git push -u origin Ф2
```

## Альтернативный способ (через SSH)

Если у вас настроен SSH ключ:

```bash
git remote add origin git@github.com:lliaolia94-wq/astrology-react.git
git push -u origin main
```

---

**Примечание**: После выполнения команд вам может потребоваться авторизация в GitHub (введите логин и пароль, или используйте Personal Access Token).

