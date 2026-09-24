# Скрипт для публикации проекта на GitHub
# Замените REPO_NAME на имя вашего репозитория

$REPO_NAME = "astrology-react"
$GITHUB_USER = "lliaolia94-wq"

Write-Host "Подключение к GitHub репозиторию..." -ForegroundColor Green

# Проверяем, есть ли уже remote
$existingRemote = git remote get-url origin 2>$null
if ($existingRemote) {
    Write-Host "Удаленный репозиторий уже настроен: $existingRemote" -ForegroundColor Yellow
    $response = Read-Host "Хотите изменить его? (y/n)"
    if ($response -eq "y") {
        git remote remove origin
    } else {
        Write-Host "Используется существующий remote" -ForegroundColor Yellow
        exit
    }
}

# Добавляем remote
Write-Host "Добавляем remote: https://github.com/$GITHUB_USER/$REPO_NAME.git" -ForegroundColor Cyan
git remote add origin "https://github.com/$GITHUB_USER/$REPO_NAME.git"

# Проверяем текущую ветку
$currentBranch = git branch --show-current
Write-Host "Текущая ветка: $currentBranch" -ForegroundColor Cyan

# Публикуем код
Write-Host "Публикуем код на GitHub..." -ForegroundColor Green
git push -u origin $currentBranch

Write-Host "`nГотово! Проект опубликован на GitHub." -ForegroundColor Green
Write-Host "URL: https://github.com/$GITHUB_USER/$REPO_NAME" -ForegroundColor Cyan

