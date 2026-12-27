@echo off
setlocal EnableExtensions DisableDelayedExpansion
title SiliconLab Setup
cd /d "%~dp0" || exit /b 1
if not exist "scripts\windows.py" (
  echo Extract the entire ZIP first, then open setup.bat from the extracted folder.
  goto failed
)
echo SiliconLab - first-time setup
echo Checking for Python 3.11 through 3.14...
if exist ".venv-win\Scripts\python.exe" (
  ".venv-win\Scripts\python.exe" -I -c "import sys; sys.exit(not ((3,11) <= sys.version_info < (3,15)))" >nul 2>&1
  if not errorlevel 1 goto ready
  echo The existing .venv-win is unusable. Rename that folder and run setup again.
  goto failed
)
for %%V in (3.13 3.12 3.14 3.11) do (
  py -%%V -I -V >nul 2>&1
  if not errorlevel 1 (
    py -%%V -I -m venv .venv-win
    if errorlevel 1 goto failed
    goto ready
  )
)
python -I -c "import sys; sys.exit(not ((3,11) <= sys.version_info < (3,15)))" >nul 2>&1
if not errorlevel 1 (
  python -I -m venv .venv-win
  if errorlevel 1 goto failed
  goto ready
)
where winget >nul 2>&1 || goto manual
choice /M "Install Python 3.13 for this user with Microsoft WinGet"
if errorlevel 2 goto manual
winget install --exact --id Python.Python.3.13 --source winget --scope user
if errorlevel 1 goto manual
echo Python installed. Close this window and double-click setup.bat again.
pause
exit /b 0

:manual
echo Install Python 3.13 x64 from https://www.python.org/downloads/windows/
echo Select Add Python to PATH, then run setup.bat again.
goto failed

:ready
".venv-win\Scripts\python.exe" -I scripts\windows.py setup
if errorlevel 1 goto failed
echo Setup complete. Double-click start.bat to open SiliconLab.
pause
exit /b 0

:failed
echo Setup did not finish. See the message above and WINDOWS.md.
pause
exit /b 1
