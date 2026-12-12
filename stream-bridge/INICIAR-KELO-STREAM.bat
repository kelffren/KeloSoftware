@echo off
chcp 65001 >nul
title KELO Stream - puente multistream
cd /d "%~dp0"
echo ==============================================
echo   KELO Stream - tu PC es el servidor (gratis)
echo ==============================================
echo.

rem --- Node ---
where node >nul 2>nul
if errorlevel 1 (
  echo No tienes Node instalado. Se abre la pagina oficial:
  echo instala la version LTS y vuelve a hacer doble clic aqui.
  start https://nodejs.org/es/download
  pause
  exit /b 1
)

rem --- ffmpeg: PATH o carpeta tools (se descarga la primera vez) ---
where ffmpeg >nul 2>nul
if not errorlevel 1 goto ffmpeg_ok
if exist "tools\ffmpeg.exe" (
  set "PATH=%~dp0tools;%PATH%"
  goto ffmpeg_ok
)
echo Primera vez: descargando ffmpeg (motor de video, ~30 MB)...
powershell -NoProfile -ExecutionPolicy Bypass -Command ^
  "Invoke-WebRequest 'https://www.gyan.dev/ffmpeg/builds/ffmpeg-release-essentials.zip' -OutFile '%TEMP%\ffmpeg.zip'; Expand-Archive '%TEMP%\ffmpeg.zip' -DestinationPath '%TEMP%\ffmpeg-x' -Force; New-Item -ItemType Directory -Force 'tools' | Out-Null; Copy-Item (Get-ChildItem '%TEMP%\ffmpeg-x' -Recurse -Filter ffmpeg.exe | Select-Object -First 1).FullName 'tools\ffmpeg.exe'; Copy-Item (Get-ChildItem '%TEMP%\ffmpeg-x' -Recurse -Filter ffprobe.exe | Select-Object -First 1).FullName 'tools\ffprobe.exe'"
if not exist "tools\ffmpeg.exe" (
  echo No se pudo descargar ffmpeg. Revisa tu internet y reintenta.
  pause
  exit /b 1
)
set "PATH=%~dp0tools;%PATH%"
echo ffmpeg listo.
:ffmpeg_ok

rem --- Opciones (solo si tu las activas; nada se cambia solo) ---
echo.
set /p AUTOSTART="¿Arrancar solo cada vez que encienda Windows? (S/N) "
if /i "%AUTOSTART%"=="S" (
  powershell -NoProfile -ExecutionPolicy Bypass -Command ^
    "$s=(New-Object -ComObject WScript.Shell).CreateShortcut([Environment]::GetFolderPath('Startup')+'\KELO Stream.lnk'); $s.TargetPath='%~f0'; $s.WorkingDirectory='%~dp0'; $s.Save()"
  echo Listo: arrancara solo al encender Windows.
)
set /p AWAKE="¿Evitar que la PC duerma mientras transmite? (S/N) "
if /i "%AWAKE%"=="S" (
  start /min powershell -NoProfile -ExecutionPolicy Bypass -Command ^
    "Add-Type -TypeDefinition 'using System;using System.Runtime.InteropServices;public class K{[DllImport(\"kernel32.dll\")]public static extern uint SetThreadExecutionState(uint f);}'; while($true){[K]::SetThreadExecutionState(2147483651); Start-Sleep 30}"
  echo La PC no dormira mientras esta ventana siga abierta. Enchufala a la corriente.
)

echo.
echo Arrancando el puente... La primera vez Windows puede pedir
echo permiso de firewall para Node: pulsa "Permitir acceso".
echo.
node src\server.js
echo.
echo El puente se detuvo. Pulsa una tecla para cerrar.
pause >nul
