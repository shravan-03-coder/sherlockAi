@echo off
echo ============================================================
echo   SHERLOCK AI - Unified Python + HTML/CSS/JS Server
echo ============================================================
echo Starting server on http://localhost:8000 ...
echo Default Admin: admin@sherlock.ai / SherlockAdmin2026!
echo.
cd /d "%~dp0"
call .\.venv\Scripts\python.exe backend\run_server.py
pause
