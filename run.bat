@echo off
setlocal
if exist "C:\python\Python314\python.exe" (
  "C:\python\Python314\python.exe" "%~dp0app.py"
) else (
  python "%~dp0app.py"
)
