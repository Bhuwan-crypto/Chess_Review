@echo off
cd /d "%~dp0"
where node >nul 2>&1
if errorlevel 1 (
  echo Node.js 20 or newer is required for profile imports.
  pause
  exit /b 1
)
start "" "%~dp0Chess Review.html"
node "%~dp0server.cjs"
