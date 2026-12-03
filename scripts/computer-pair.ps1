param([Parameter(Mandatory=$true)][string]$ConfigPath)
$ErrorActionPreference = 'Stop'
$config = Import-Clixml -LiteralPath $ConfigPath
if ($config.Endpoint -ne 'https://kelo-software-inbox.onrender.com') { throw 'Servidor no autorizado' }
$credential = New-Object System.Management.Automation.PSCredential('agent', $config.Token)
$headers = @{ Authorization = 'Bearer ' + $credential.GetNetworkCredential().Password }
$pair = Invoke-RestMethod -Uri ($config.Endpoint + '/computer-api/agent/pairing') -Method Post -Headers $headers -ContentType 'application/json' -Body '{}' -TimeoutSec 20
Write-Host 'KELO Remote: credencial temporal, válida durante dos minutos. No compartir.'
Write-Host ($pair.id + '.' + $pair.secret)
Write-Host 'La interfaz QR todavía requiere integración.'
