@echo off
cd /d "%~dp0.."
set SECONDS=%1
if "%SECONDS%"=="" set SECONDS=300
echo TaskBoard will automatically restart in %SECONDS% seconds.
echo Minimized timer running... Keep this window open or close it to cancel.
powershell -NoProfile -Command "Start-Sleep -Seconds %SECONDS%"
call "%~dp0start-taskboard.bat"
