param([Parameter(Mandatory=$true)][string]$ConfigPath)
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
try {
  while ($true) {
    try {
      $body = @{}
      if ($result) { $body.result = $result }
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
