@echo off
echo ============================================================
echo   SHERLOCK AI - Development Mode (Backend: 8000, Frontend: 5173)
echo ============================================================
cd /d "%~dp0"
start "SHERLOCK Backend" cmd /k ".\.venv\Scripts\python.exe backend\run_server.py"
start "SHERLOCK Frontend" cmd /k "cd frontend && npm run dev"
echo Backend and Frontend development servers launching...
echo Open http://localhost:5173 once Vite is ready.
pause
