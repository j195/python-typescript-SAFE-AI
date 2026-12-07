@echo off
setlocal
cd /d "%~dp0"
if defined PYTHON_HOME if exist "%PYTHON_HOME%\python.exe" goto use_python_home
where py >nul 2>nul
if not errorlevel 1 goto use_py
where python >nul 2>nul
if not errorlevel 1 goto use_python
echo Python 3.10 or newer is required. Install Python and make "py" or "python" available on PATH.
exit /b 1

:use_python_home
"%PYTHON_HOME%\python.exe" "%~dp0app.py"
exit /b %errorlevel%

:use_py
py -3 "%~dp0app.py"
exit /b %errorlevel%

:use_python
python "%~dp0app.py"
exit /b %errorlevel%