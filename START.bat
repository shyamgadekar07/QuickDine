@echo off
setlocal
cd /d "%~dp0server"
where node >nul 2>nul
if errorlevel 1 (
  echo Install Node.js 22.20 or newer and open this file again.
  pause
  exit /b 1
)
echo Starting QuickDine. Keep this window open.
echo Open the URL printed below in Chrome.
node server.mjs
pause
