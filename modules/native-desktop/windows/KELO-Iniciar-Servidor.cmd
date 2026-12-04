@echo off
setlocal
echo KELO Desktop Agent - servidor privado local
echo No abre puertos publicos, no instala agente remoto ni cambia el firewall.
echo Descargara MeshCentral 1.3.2 de npm si no esta instalado.
choice /C SN /M "Autoriza instalar e iniciar el servidor local"
if errorlevel 2 exit /b 0
where node.exe >nul 2>&1
if errorlevel 1 (
 echo Instala Node.js 22.12 o superior desde https://nodejs.org/
 pause
 exit /b 1
)
node "%~dp0bootstrap-local.cjs"
if errorlevel 1 pause
