@echo off
setlocal
title KELO - Instalar o reparar
powershell.exe -NoProfile -ExecutionPolicy Bypass -File "%~dp0KELO-Preparar.ps1"
exit /b %errorlevel%
