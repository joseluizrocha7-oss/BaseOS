@echo off
setlocal
cd /d "%~dp0"
powershell.exe -NoLogo -NoProfile -ExecutionPolicy Bypass -File "%~dp0scripts\bootstrap-windows.ps1" %*
set "BASEOS_EXIT=%ERRORLEVEL%"
if not "%BASEOS_EXIT%"=="0" pause
exit /b %BASEOS_EXIT%

