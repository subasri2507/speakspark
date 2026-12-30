@echo off
rem Starts SpeakSpark on this computer. The first run also installs what it needs.
setlocal
cd /d "%~dp0"

curl -sf http://localhost:3000/api/health >nul 2>&1 && goto open

where python >nul 2>&1 || (echo Please install Python 3.12 or newer from python.org & pause & exit /b 1)
where npm >nul 2>&1 || (echo Please install Node.js 22 or newer from nodejs.org & pause & exit /b 1)

if not exist api\.venv\installed (
  echo Setting up the API. This takes a few minutes the first time...
  python -m venv api\.venv || goto failed
  api\.venv\Scripts\python -m pip install -q -r api\requirements.txt || goto failed
  echo done> api\.venv\installed
)
if not exist api\.env copy api\.env.example api\.env >nul
if not exist web\node_modules\next (
  echo Setting up the web app...
  pushd web
  call npm install --no-fund --no-audit || (popd & goto failed)
  popd
)

start "SpeakSpark API - keep open" /d "%~dp0api" cmd /k .venv\Scripts\python -m uvicorn app.main:app --port 8000
start "SpeakSpark web - keep open" /d "%~dp0web" cmd /k npm run dev

echo Starting...
for /l %%i in (1,1,60) do (
  curl -sf http://localhost:3000/api/health >nul 2>&1 && goto open
  ping -n 2 127.0.0.1 >nul
)
echo SpeakSpark did not start. Look for an error in the two other windows.
pause
exit /b 1

:open
if "%~1"=="--no-browser" exit /b 0
start "" http://localhost:3000
exit /b 0

:failed
echo Setup failed. Check your internet connection and the message above, then try again.
pause
exit /b 1
