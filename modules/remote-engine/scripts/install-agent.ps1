# Places a visible Startup shortcut for the KELO Remote agent shell.
# It does not install a service, does not request elevation, and does not change Windows security policy.
param(
  [Parameter(Mandatory = $true)][string]$HostUrl
)

$ErrorActionPreference = 'Stop'
if ($HostUrl -notmatch '^https://') { throw 'La URL del visor tiene que ser https.' }

$agent = Join-Path $PSScriptRoot '..\agent\windows\kelo-remote-agent.ps1'
$resolved = (Resolve-Path $agent).Path
$startup = [Environment]::GetFolderPath('Startup')
$shortcutPath = Join-Path $startup 'KELO Remote.lnk'
$shell = New-Object -ComObject WScript.Shell
$shortcut = $shell.CreateShortcut($shortcutPath)
$shortcut.TargetPath = "$env:SystemRoot\System32\WindowsPowerShell\v1.0\powershell.exe"
$shortcut.Arguments = "-NoProfile -ExecutionPolicy Bypass -File `"$resolved`" -HostUrl `"$HostUrl`""
$shortcut.WorkingDirectory = Split-Path $resolved
$shortcut.WindowStyle = 1
$shortcut.Description = 'KELO Remote agent'
$shortcut.Save()
Write-Output "Acceso creado: $shortcutPath"
