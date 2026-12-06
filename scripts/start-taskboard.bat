@echo off
cd /d "%~dp0.."

if exist "%~dp0..\node-runtime\node.exe" (
    set "PATH=%~dp0..\node-runtime;%PATH%"
) else if exist "%LOCALAPPDATA%\Programs\nodejs\node.exe" (
    set "PATH=%LOCALAPPDATA%\Programs\nodejs;%PATH%"
)

set NODE_OPTIONS=--experimental-sqlite
set NODE_NO_WARNINGS=1

echo =========================================================================
echo       TaskBoard Mador Or - Local Server
echo =========================================================================
echo.
echo Starting TaskBoard...
echo Open http://127.0.0.1:5173/ in your browser.
echo Keep this window open while using the app.
echo.

call npm.cmd run dev -- --host 127.0.0.1 --port 5173

echo.
echo TaskBoard stopped.
pause
