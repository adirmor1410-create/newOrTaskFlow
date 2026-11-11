@echo off
cd /d "%~dp0"

if exist "%~dp0node-runtime\node.exe" (
    set "PATH=%~dp0node-runtime;%PATH%"
) else if exist "%LOCALAPPDATA%\Programs\nodejs\node.exe" (
    set "PATH=%LOCALAPPDATA%\Programs\nodejs;%PATH%"
)

set NODE_OPTIONS=--experimental-sqlite
set NODE_NO_WARNINGS=1

echo =========================================================================
echo       TaskBoard - Import Legacy Database (Auto-Migration)
echo =========================================================================
echo.

set "SOURCE_DB=%~1"

if "%SOURCE_DB%"=="" (
    if exist "kanban.db" (
        set "SOURCE_DB=kanban.db"
    ) else (
        echo Please enter the path to the legacy SQLite database (.db file):
        set /p SOURCE_DB="DB Path: "
    )
)

if "%SOURCE_DB%"=="" (
    echo [ERROR] No database file specified.
    pause
    exit /b 1
)

echo Importing and converting "%SOURCE_DB%"...
echo.
node import-legacy-db.cjs "%SOURCE_DB%"

if %ERRORLEVEL% EQU 0 (
    echo.
    echo =========================================================================
    echo  Import completed successfully!
    echo  The data is now active in taskboard.db and taskboard-data.json
    echo =========================================================================
) else (
    echo.
    echo [ERROR] Migration failed. Please check the error above.
)

echo.
pause
