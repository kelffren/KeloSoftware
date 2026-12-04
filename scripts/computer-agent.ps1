param([Parameter(Mandatory=$true)][string]$ConfigPath,[switch]$EnableDiagnostics)
$ErrorActionPreference = 'Stop'
$config = Import-Clixml -LiteralPath $ConfigPath
if ($config.Endpoint -ne 'https://kelo-software-inbox.onrender.com') { throw 'Servidor no autorizado' }
$mutex = New-Object System.Threading.Mutex($false, 'Local\KeloComputerAgent')
if (-not $mutex.WaitOne(0)) { exit }
$credential = New-Object System.Management.Automation.PSCredential('agent', $config.Token)
$headers = @{ Authorization = 'Bearer ' + $credential.GetNetworkCredential().Password }
$runtime = Split-Path -Parent $ConfigPath
$receiptPath = Join-Path $runtime 'last-command.txt'
$statePath = Join-Path $runtime 'status.json'
$result = $null
$diagnosticsAllowed = $false
if ($EnableDiagnostics) {
  $diagnosticsAllowed = (Read-Host 'Compartir CPU, RAM, disco y tiempo encendido con el propietario autenticado de KELO? Escribe SI') -ceq 'SI'
}
function Get-KeloDiagnostics {
  $os = Get-CimInstance -ClassName Win32_OperatingSystem -OperationTimeoutSec 5
  $disk = [System.IO.DriveInfo]::new($env:SystemDrive + '\')
  return @{ version=1; cpuCount=[int][Environment]::ProcessorCount; ramTotalMiB=[long][Math]::Floor($os.TotalVisibleMemorySize / 1024); ramFreeMiB=[long][Math]::Floor($os.FreePhysicalMemory / 1024); diskTotalMiB=[long][Math]::Floor($disk.TotalSize / 1MB); diskFreeMiB=[long][Math]::Floor($disk.AvailableFreeSpace / 1MB); uptimeSeconds=[long][Math]::Max(0,[Math]::Floor(((Get-Date)-$os.LastBootUpTime).TotalSeconds)) }
}
try {
  while ($true) {
    try {
      $body = @{}
      if ($result) { $body.result = $result }
      if ($diagnosticsAllowed) { try { $body.diagnostics = Get-KeloDiagnostics } catch { } }
      $response = Invoke-RestMethod -Uri ($config.Endpoint + '/computer-api/agent/poll') -Method Post -Headers $headers -ContentType 'application/json' -Body ($body | ConvertTo-Json -Compress) -TimeoutSec 20
      $result = $null
      @{ connected=$true; checkedAt=[DateTime]::UtcNow.ToString('o') } | ConvertTo-Json | Set-Content -LiteralPath $statePath
      $command = $response.command
      if ($command) {
        $id = [Guid]::Empty
        $valid = [Guid]::TryParse([string]$command.id, [ref]$id)
        $expiry = [DateTimeOffset]::FromUnixTimeMilliseconds([long]$command.expiresAt)
        $last = if (Test-Path -LiteralPath $receiptPath) { (Get-Content -LiteralPath $receiptPath -Raw).Trim() } else { '' }
        if ($valid -and $last -ne $command.id -and $expiry -gt [DateTimeOffset]::UtcNow -and $expiry -lt [DateTimeOffset]::UtcNow.AddSeconds(40)) {
          # Persist before executing. Never replay an order after a restart or lost response.
          Set-Content -LiteralPath $receiptPath -Value $command.id
          $result = @{ id=$command.id; status='failed' }
          switch ($command.action) {
            'check' { $result.status='accepted' }
            'shutdown' {
              # No /f: Windows may block shutdown when applications have unsaved work.
              & "$env:SystemRoot\System32\shutdown.exe" /s /t 0
              if ($LASTEXITCODE -eq 0) { $result.status='accepted' }
            }
          }
        }
      }
    } catch {
      @{ connected=$false; checkedAt=[DateTime]::UtcNow.ToString('o'); message='No se pudo contactar con KeloSoftware' } | ConvertTo-Json | Set-Content -LiteralPath $statePath
    }
    Start-Sleep -Seconds 5
  }
} finally { $mutex.ReleaseMutex(); $mutex.Dispose() }
