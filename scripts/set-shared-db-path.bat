@echo off
cd /d "%~dp0.."

echo =========================================================================
echo       TaskBoard - Configure Shared Database Path
echo =========================================================================
echo.
echo Current configuration in .env:
type .env | findstr TASKBOARD_DATA_PATH
echo.
echo Please enter the path to the shared taskboard.db file.
echo Examples:
echo   Z:\mador-or\taskboard.db
echo   \\server\shared\mador-or\taskboard.db
echo.
set /p NEW_PATH="Shared DB Path: "

if "%NEW_PATH%"=="" (
    echo [Notice] No changes made.
    pause
    exit /b 0
)

powershell -NoProfile -Command "$envPath = '.env'; $content = Get-Content $envPath; $content = $content -replace '^TASKBOARD_DATA_PATH=.*$', 'TASKBOARD_DATA_PATH=%NEW_PATH%'; Set-Content $envPath $content"

echo.
echo =========================================================================
echo  Updated successfully!
echo =========================================================================
type .env | findstr TASKBOARD_DATA_PATH
echo.
pause
