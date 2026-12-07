@echo off
setlocal
set "PYTHON_HOME=C:\python\Python314"
set "PATH=%PYTHON_HOME%;%PATH%"
if exist "%PYTHON_HOME%\python.exe" (
  "%PYTHON_HOME%\python.exe" "%~dp0app.py"
) else (
  python "%~dp0app.py"
)