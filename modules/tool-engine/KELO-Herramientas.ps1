param([string]$ConfigPath)
$ErrorActionPreference='Stop'
$root=Split-Path -Parent $MyInvocation.MyCommand.Path
Write-Host 'KELO Tools: este proceso permite al propietario generar PNG/MP4 en esta computadora.'
Write-Host 'No controla escritorio, no abre puertos ni ejecuta comandos que reciba del servidor.'
if ((Read-Host 'Activar herramientas creativas mientras esta ventana este abierta? Escribe SI') -cne 'SI') { exit }
$python=Get-Command py -ErrorAction SilentlyContinue
$prefix=@('-3')
if (!$python) { $python=Get-Command python -ErrorAction SilentlyContinue; $prefix=@() }
if (!$python) { throw 'Instala Python 3 desde python.org y vuelve a abrir KELO.' }
& $python.Source @prefix -c 'import PIL' 2>$null
if ($LASTEXITCODE -ne 0) {
  if ((Read-Host 'Instalar Pillow en un entorno privado de KELO desde PyPI? Escribe SI') -ceq 'SI') {
    $venv=Join-Path $env:LOCALAPPDATA 'KELO-Tools\venv'
    & $python.Source @prefix -m venv $venv
    if ($LASTEXITCODE -ne 0) { throw 'No se pudo crear entorno' }
    $python=Get-Command (Join-Path $venv 'Scripts\python.exe')
    $prefix=@()
    & $python.Source -m pip install 'Pillow==12.0.0'
    if ($LASTEXITCODE -ne 0) { throw 'Instalacion no completada' }
  }
}
if (!(Get-Command ffmpeg -ErrorAction SilentlyContinue)) {
  Write-Host 'FFmpeg no instalado: las imagenes siguen disponibles. Instala FFmpeg de fuente oficial para video.'
}
if (!$ConfigPath) { $ConfigPath=Read-Host 'Ruta del XML privado del agente KELO (Enter para introducir token)' }
if ($ConfigPath) {
  $cfg=Import-Clixml -LiteralPath $ConfigPath
  if ($cfg.Endpoint -ne 'https://kelo-software-inbox.onrender.com') { throw 'Servidor no autorizado' }
  $secret=$cfg.Token
} else { $secret=Read-Host 'Token privado del agente (64 caracteres)' -AsSecureString }
$credential=New-Object System.Management.Automation.PSCredential('agent',$secret)
$mutex=New-Object System.Threading.Mutex($false,'Local\KeloCreativeWorker')
if (!$mutex.WaitOne(0)) { throw 'Ya hay un trabajador KELO abierto' }
try {
  $credential.GetNetworkCredential().Password | & $python.Source @prefix (Join-Path $root 'worker.py')
} finally { $mutex.ReleaseMutex(); $mutex.Dispose() }
