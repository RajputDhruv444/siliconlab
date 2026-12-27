@echo off
setlocal EnableExtensions DisableDelayedExpansion
title SiliconLab
cd /d "%~dp0" || exit /b 1
if not exist ".venv-win\Scripts\python.exe" (
  echo Please double-click setup.bat in this folder first.
  pause
  exit /b 1
)
".venv-win\Scripts\python.exe" -I scripts\windows.py start
if errorlevel 1 (
  echo If the problem continues, run setup.bat again or see WINDOWS.md.
  pause
  exit /b 1
)
