@echo off
cd /d "%~dp0"

echo Releasing busy ports 8000 and 3000...
for /f "tokens=5" %%a in ('netstat -aon ^| findstr :8000 ^| findstr LISTENING') do taskkill /f /pid %%a >nul 2>&1
for /f "tokens=5" %%a in ('netstat -aon ^| findstr :3000 ^| findstr LISTENING') do taskkill /f /pid %%a >nul 2>&1
timeout /t 1 > nul

start "Tube Norebang Backend" cmd /k "cd /d "%~dp0backend" && venv\Scripts\python.exe -m uvicorn main:app --host 0.0.0.0 --port 8000"
start "Tube Norebang Frontend" cmd /k "cd /d "%~dp0frontend" && npm run dev"
timeout /t 3 > nul
start https://localhost:3000
