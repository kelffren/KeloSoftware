@echo off
setlocal
title KELO - Comprobar conexion
powershell.exe -NoProfile -ExecutionPolicy Bypass -File "%~dp0KELO-Preparar.ps1" -VerifyOnly
exit /b %errorlevel%
