@echo off
setlocal
cd /d "%~dp0"
set "INSTALL_USY="
if not exist "node_modules\vite\bin\vite.js" set "INSTALL_USY=1"
if not exist "node_modules\three\package.json" set "INSTALL_USY=1"
if defined INSTALL_USY (
  call npm ci
  if errorlevel 1 goto failure
)
call npm run build
if errorlevel 1 goto failure
call npm run preview -- --host 127.0.0.1 --port 15483 --open
if errorlevel 1 goto failure
exit /b 0
:failure
echo USY startup failed. Please check the output above.
pause
exit /b 1
