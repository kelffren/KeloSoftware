@echo off
chcp 65001 >nul
title KELO Stream - puente multistream
cd /d "%~dp0"
echo ==============================================
echo   KELO Stream - tu PC es el servidor (gratis)
echo ==============================================
echo.

rem --- Node: se instala solo si falta (winget) ---
where node >nul 2>nul
if errorlevel 1 (
  echo Primera vez: instalando Node, el motor del puente...
  winget install -e --id OpenJS.NodeJS.LTS --silent --accept-source-agreements --accept-package-agreements
  set "PATH=%ProgramFiles%\nodejs;%PATH%"
)
where node >nul 2>nul
if errorlevel 1 (
  echo No se pudo instalar Node solo. Se abre la pagina oficial:
  echo instala la version LTS y vuelve a abrir KELO Stream.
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

rem --- Todo solo, sin preguntas: arranque con Windows ---
powershell -NoProfile -ExecutionPolicy Bypass -Command ^
  "$s=(New-Object -ComObject WScript.Shell).CreateShortcut([Environment]::GetFolderPath('Startup')+'\KELO Stream.lnk'); $s.TargetPath='%~f0'; $s.WorkingDirectory='%~dp0'; $s.Save()" >nul 2>nul
rem Pantalla protegida: el puente le pide a Windows que no apague la
rem pantalla ni duerma la PC SOLO mientras transmites (interruptor en
rem el panel, Ajustes). Al detener el directo, todo vuelve a como estaba.

echo.
echo Arrancando... se abrira el panel con un codigo QR:
echo escanealo con la camara de tu iPhone y entras directo.
echo La primera vez Windows puede pedir permiso de firewall
echo para Node: pulsa "Permitir acceso".
echo.
start /min powershell -NoProfile -Command "Start-Sleep 3; Start-Process 'http://localhost:8787'"
rem Autoactualizador: el puente sale con codigo 75 cuando se actualizo
rem solo desde GitHub; aqui se relanza ya con la version nueva. Tope de
rem 5 relanzamientos seguidos para que nunca entre en bucle infinito.
set REINICIOS=0
:arrancar
node src\server.js
set CODIGO=%ERRORLEVEL%
if not "%CODIGO%"=="75" goto fin
set /a REINICIOS+=1
if %REINICIOS% gtr 5 goto bucle
echo.
echo Actualizacion aplicada. Reiniciando KELO Stream...
echo.
goto arrancar
:bucle
echo.
echo Demasiados reinicios seguidos. Cierra y vuelve a abrir KELO Stream.
goto pausa
:fin
echo.
echo El puente se detuvo. Pulsa una tecla para cerrar.
:pausa
pause >nul
