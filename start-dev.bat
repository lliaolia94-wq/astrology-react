@echo off
REM Обновление переменных окружения PATH
for /f "tokens=2*" %%A in ('reg query "HKLM\SYSTEM\CurrentControlSet\Control\Session Manager\Environment" /v PATH') do set "MACHINE_PATH=%%B"
for /f "tokens=2*" %%A in ('reg query "HKCU\Environment" /v PATH') do set "USER_PATH=%%B"
set "PATH=%MACHINE_PATH%;%USER_PATH%"

REM Проверка Node.js
where node >nul 2>&1
if %ERRORLEVEL% NEQ 0 (
    echo Node.js не найден в PATH. Пожалуйста, перезапустите CMD или перезагрузите компьютер.
    echo.
    echo Попробуйте также:
    echo 1. Закрыть и открыть CMD заново
    echo 2. Или использовать полный путь к npm
    pause
    exit /b 1
)

REM Проверка версии
echo Проверка Node.js...
node --version
npm --version
echo.

REM Запуск dev-сервера
echo Запуск dev-сервера...
npm run dev

