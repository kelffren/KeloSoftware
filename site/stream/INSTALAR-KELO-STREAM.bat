@echo off
chcp 65001 >nul
title Instalar KELO Stream
echo ==============================================
echo   KELO Stream - instalacion de un doble clic
echo ==============================================
echo.
set "DEST=%LOCALAPPDATA%\KELOStream"
echo Descargando solo KELO Stream (menos de 1 MB, segundos)...
powershell -NoProfile -ExecutionPolicy Bypass -Command ^
  "$ErrorActionPreference='Stop'; $ProgressPreference='SilentlyContinue'; function Get-Kelo($url,$rel){ $items=Invoke-RestMethod -Uri $url -Headers @{'User-Agent'='KELO-Stream'}; foreach($i in $items){ if($i.type -eq 'dir'){ Get-Kelo $i.url ($rel+'/'+$i.name) } elseif($i.download_url){ $out=Join-Path '%DEST%' ($rel+'/'+$i.name); New-Item -ItemType Directory -Force (Split-Path $out) | Out-Null; Invoke-WebRequest -Uri $i.download_url -OutFile $out -UseBasicParsing } } }; Get-Kelo 'https://api.github.com/repos/kelffren/KeloSoftware/contents/stream-bridge?ref=main' ''"
if not exist "%DEST%\src\server.js" goto fallo
if not exist "%DEST%\src\queue.js" goto fallo
if not exist "%DEST%\public\index.html" goto fallo
if not exist "%DEST%\INICIAR-KELO-STREAM.bat" goto fallo
echo Descarga lista.
echo Creando accesos directos (Escritorio + arranque con Windows)...
powershell -NoProfile -ExecutionPolicy Bypass -Command ^
  "$w=New-Object -ComObject WScript.Shell; foreach($dir in @([Environment]::GetFolderPath('Desktop'),[Environment]::GetFolderPath('Startup'))){ $s=$w.CreateShortcut($dir+'\KELO Stream.lnk'); $s.TargetPath='%DEST%\INICIAR-KELO-STREAM.bat'; $s.WorkingDirectory='%DEST%'; $s.Save() }"
echo.
echo Listo. Arrancando KELO Stream: se abrira una ventana con un
echo codigo QR. Escanealo con la camara de tu iPhone y ya entras.
echo.
start "" "%DEST%\INICIAR-KELO-STREAM.bat"
exit /b 0
:fallo
echo No se pudo descargar completo. Revisa tu internet y vuelve a hacer doble clic.
pause
exit /b 1
