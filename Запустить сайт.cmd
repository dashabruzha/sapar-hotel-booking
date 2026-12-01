@echo off
chcp 65001 >nul
cd /d "%~dp0"
where node >nul 2>nul
if errorlevel 1 (
 echo Установите Node.js LTS с https://nodejs.org и запустите файл снова.
 pause
 exit /b 1
)
if not exist node_modules\express (
 call npm.cmd ci --no-audit --no-fund
 if errorlevel 1 goto failed
)
call npm.cmd run build
if errorlevel 1 goto failed
echo Сайт откроется по адресу http://localhost:3000
echo Для остановки нажмите Ctrl+C в этом окне.
call npm.cmd start
pause
exit /b
:failed
echo Не удалось подготовить проект. Проверьте подключение к интернету.
pause
