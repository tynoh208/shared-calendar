@echo off
chcp 65001 > nul
cd /d "%~dp0"
if exist "runtime\node.exe" (
  runtime\node.exe tools\register-admin.mjs
) else (
  node tools\register-admin.mjs
)
echo.
pause
