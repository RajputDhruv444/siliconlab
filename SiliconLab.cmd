@echo off
setlocal
title SiliconLab
echo Starting SiliconLab in Ubuntu-24.04...
wsl.exe --distribution Ubuntu-24.04 --cd ~ --exec bash siliconlab/scripts/local.sh start
if errorlevel 1 (
  echo Check Docker Desktop and the installation steps in WINDOWS.md.
  pause
  exit /b 1
)
