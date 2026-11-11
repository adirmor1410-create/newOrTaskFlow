@echo off
cd /d "%~dp0"
if exist "%~dp0Convert-DB.exe" (
    "%~dp0Convert-DB.exe" %*
) else (
    call "%~dp0import-legacy-db.bat" %*
)
