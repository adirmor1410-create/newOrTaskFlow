@echo off
cd /d "%~dp0.."

if exist "%~dp0..\node-runtime\node.exe" (
    set "PATH=%~dp0..\node-runtime;%PATH%"
) else if exist "%LOCALAPPDATA%\Programs\nodejs\node.exe" (
    set "PATH=%LOCALAPPDATA%\Programs\nodejs;%PATH%"
)

echo ====================================================
echo  Closing TaskBoard and restarting in 5 minutes
echo ====================================================
echo.
echo 1. Stopping running server on port 5173...
for /f "tokens=5" %%a in ('netstat -ano ^| findstr :5173 ^| findstr LISTENING') do (
    echo Terminating PID %%a...
    taskkill /F /PID %%a >nul 2>&1
)
echo Server stopped for everyone.
echo.
echo 2. Waiting 5 minutes (300 seconds) before restarting...
echo Keep this window open. Close it to cancel the restart.
powershell -NoProfile -Command "Start-Sleep -Seconds 300"
echo.
echo 3. Starting TaskBoard now...
call "%~dp0start-taskboard.bat"
