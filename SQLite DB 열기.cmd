@echo off
setlocal

set "SQLITE_BROWSER=%~dp0..\SQLiteBrowserPortable\DB Browser for SQLite.exe"
set "CALENDAR_DB=%~dp0data\calendar.db"

if not exist "%SQLITE_BROWSER%" (
  echo DB Browser for SQLite executable was not found.
  echo Expected: %SQLITE_BROWSER%
  pause
  exit /b 1
)

if not exist "%CALENDAR_DB%" (
  echo Calendar database was not found.
  echo Expected: %CALENDAR_DB%
  pause
  exit /b 1
)

start "" "%SQLITE_BROWSER%" "%CALENDAR_DB%"
endlocal
