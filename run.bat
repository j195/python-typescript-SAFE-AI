@echo off
setlocal
cd /d "%~dp0"
where py >nul 2>nul
if not errorlevel 1 (
  py -3 app.py
  exit /b %errorlevel%
)
where python >nul 2>nul
if not errorlevel 1 (
  python app.py
  exit /b %errorlevel%
)
echo Python 3.10 or newer is required. Install Python and make "py" or "python" available on PATH.
exit /b 1