@echo off
echo ==============================================
echo  Stopping TaskBoard Server for Everyone
echo ==============================================
echo.
for /f "tokens=5" %%a in ('netstat -ano ^| findstr :5173 ^| findstr LISTENING') do (
    echo Terminating TaskBoard process PID %%a...
    taskkill /F /PID %%a >nul 2>&1
)
echo.
echo TaskBoard server stopped. Access closed for all users.
pause
