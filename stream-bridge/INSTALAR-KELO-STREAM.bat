@echo off
chcp 65001 >nul
title Instalar KELO Stream
echo ==============================================
echo   KELO Stream - instalacion de un doble clic
echo ==============================================
echo.
set "DEST=%LOCALAPPDATA%\KELOStream"
echo Descargando KELO Stream...
powershell -NoProfile -ExecutionPolicy Bypass -Command ^
  "Invoke-WebRequest 'https://codeload.github.com/kelffren/KeloSoftware/zip/refs/heads/main' -OutFile '%TEMP%\kelo.zip'; Expand-Archive '%TEMP%\kelo.zip' -DestinationPath '%TEMP%\kelo-x' -Force; New-Item -ItemType Directory -Force '%DEST%' | Out-Null; Copy-Item '%TEMP%\kelo-x\KeloSoftware-main\stream-bridge\*' '%DEST%' -Recurse -Force"
if not exist "%DEST%\src\server.js" (
  echo No se pudo descargar. Revisa tu internet y vuelve a hacer doble clic.
  pause
  exit /b 1
)
echo Creando accesos directos (Escritorio + arranque con Windows)...
powershell -NoProfile -ExecutionPolicy Bypass -Command ^
  "$w=New-Object -ComObject WScript.Shell; foreach($dir in @([Environment]::GetFolderPath('Desktop'),[Environment]::GetFolderPath('Startup'))){ $s=$w.CreateShortcut($dir+'\KELO Stream.lnk'); $s.TargetPath='%DEST%\INICIAR-KELO-STREAM.bat'; $s.WorkingDirectory='%DEST%'; $s.Save() }"
echo.
echo Listo. Arrancando KELO Stream: se abrira una ventana con un
echo codigo QR. Escanealo con la camara de tu iPhone y ya entras.
echo.
start "" "%DEST%\INICIAR-KELO-STREAM.bat"
exit /b 0
