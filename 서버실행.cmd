@echo off
cd /d "%~dp0"
call "%~dp0server-config.cmd"
echo Calendar server port: %PORT%
echo.
if exist "runtime\node.exe" (
  runtime\node.exe server.mjs
) else (
  node server.mjs
)
if errorlevel 1 (
  echo.
  echo Failed to start the server. Check the runtime folder and port.
  pause
)
