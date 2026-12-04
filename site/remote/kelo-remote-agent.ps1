# KELO Remote agent. Visible on purpose. No admin, no UAC change, no firewall change.
# Listens only on 127.0.0.1 so the browser on this PC can move the mouse.
# Right-click, Run with PowerShell. Or:
#   powershell -NoProfile -ExecutionPolicy Bypass -File .\kelo-remote-agent.ps1
$ErrorActionPreference = 'Stop'

Add-Type -AssemblyName System.Windows.Forms
Add-Type -AssemblyName System.Drawing

if (-not ([System.Management.Automation.PSTypeName]'KeloInput').Type) {
  Add-Type -TypeDefinition @"
using System;
using System.Runtime.InteropServices;
public static class KeloInput {
  [DllImport("user32.dll")] public static extern bool SetCursorPos(int X, int Y);
  [DllImport("user32.dll")] static extern void mouse_event(uint f, uint dx, uint dy, uint data, UIntPtr extra);
  [DllImport("user32.dll")] static extern void keybd_event(byte vk, byte scan, uint flags, UIntPtr extra);
  [DllImport("user32.dll", CharSet=CharSet.Unicode)] public static extern short VkKeyScan(char ch);
  public static void Click(string button, bool down) {
    uint flag = button == "right" ? (down ? 0x0008u : 0x0010u) : button == "middle" ? (down ? 0x0020u : 0x0040u) : (down ? 0x0002u : 0x0004u);
    mouse_event(flag, 0, 0, 0, UIntPtr.Zero);
  }
  public static void Wheel(int delta) { mouse_event(0x0800, 0, 0, unchecked((uint)delta), UIntPtr.Zero); }
  public static void Key(byte vk, bool down) { keybd_event(vk, 0, down ? 0u : 2u, UIntPtr.Zero); }
}
"@
}

$mutex = New-Object System.Threading.Mutex($false, 'Local\KeloRemoteEngine')
if (-not $mutex.WaitOne(0)) { exit 0 }

$rng = [System.Security.Cryptography.RandomNumberGenerator]::Create()
$bytes = New-Object byte[] 4
$rng.GetBytes($bytes)
$script:pin = ([BitConverter]::ToUInt32($bytes, 0) % 1000000).ToString('000000')
$script:stop = $false

$form = New-Object System.Windows.Forms.Form
$form.Text = 'KELO Remote'
$form.Width = 440
$form.Height = 280
$form.TopMost = $true
$form.StartPosition = 'CenterScreen'
$form.BackColor = [System.Drawing.Color]::FromArgb(7, 7, 6)
$form.ForeColor = [System.Drawing.Color]::FromArgb(243, 239, 230)
$form.FormBorderStyle = 'FixedDialog'
$form.MaximizeBox = $false

$title = New-Object System.Windows.Forms.Label
$title.AutoSize = $false
$title.Width = 400
$title.Height = 48
$title.Location = New-Object System.Drawing.Point(16, 12)
$title.Text = "SESION REMOTA`r`nEsta ventana tiene que quedar visible."
$form.Controls.Add($title)

$pinLabel = New-Object System.Windows.Forms.Label
$pinLabel.AutoSize = $false
$pinLabel.Width = 400
$pinLabel.Height = 52
$pinLabel.Location = New-Object System.Drawing.Point(16, 68)
$pinLabel.Font = New-Object System.Drawing.Font('Consolas', 28, [System.Drawing.FontStyle]::Bold)
$pinLabel.ForeColor = [System.Drawing.Color]::FromArgb(198, 161, 91)
$pinLabel.Text = $script:pin
$form.Controls.Add($pinLabel)

$hint = New-Object System.Windows.Forms.Label
$hint.AutoSize = $false
$hint.Width = 400
$hint.Height = 36
$hint.Location = New-Object System.Drawing.Point(16, 124)
$hint.Text = "Escribe este PIN en KELO Remote, en esta misma PC."
$form.Controls.Add($hint)

$button = New-Object System.Windows.Forms.Button
$button.Text = 'Detener agente'
$button.Width = 180
$button.Height = 40
$button.Location = New-Object System.Drawing.Point(16, 176)
$button.Add_Click({ $script:stop = $true })
$form.Controls.Add($button)
$form.Add_FormClosed({ $script:stop = $true })
$form.Show()

function Send-Bytes($stream, $status, $reason, $json) {
  $body = [Text.Encoding]::UTF8.GetBytes($json)
  $head = "HTTP/1.1 $status $reason`r`nAccess-Control-Allow-Origin: *`r`nAccess-Control-Allow-Private-Network: true`r`nAccess-Control-Allow-Methods: GET, POST, OPTIONS`r`nAccess-Control-Allow-Headers: content-type`r`nContent-Type: application/json; charset=utf-8`r`nContent-Length: $($body.Length)`r`nConnection: close`r`n`r`n"
  $headBytes = [Text.Encoding]::ASCII.GetBytes($head)
  $stream.Write($headBytes, 0, $headBytes.Length)
  if ($body.Length -gt 0) { $stream.Write($body, 0, $body.Length) }
  $stream.Flush()
}

function Find-HeaderEnd($data) {
  for ($i = 0; $i -le $data.Count - 4; $i++) {
    if ($data[$i] -eq 13 -and $data[$i + 1] -eq 10 -and $data[$i + 2] -eq 13 -and $data[$i + 3] -eq 10) { return $i }
  }
  return -1
}

function Read-Block($stream, $data, $needed) {
  $buf = New-Object byte[] 1024
  $deadline = [DateTime]::UtcNow.AddSeconds(2)
  while ($data.Count -lt $needed -and [DateTime]::UtcNow -lt $deadline -and -not $script:stop) {
    if (-not $stream.DataAvailable) {
      [System.Windows.Forms.Application]::DoEvents()
      Start-Sleep -Milliseconds 5
      continue
    }
    $n = $stream.Read($buf, 0, $buf.Length)
    if ($n -le 0) { break }
    for ($i = 0; $i -lt $n; $i++) { [void]$data.Add($buf[$i]) }
    if ($data.Count -gt 16384) { break }
  }
}

function Move-Pointer($x, $y) {
  $bounds = [System.Windows.Forms.Screen]::PrimaryScreen.Bounds
  $nx = [Math]::Min(1, [Math]::Max(0, [double]$x))
  $ny = [Math]::Min(1, [Math]::Max(0, [double]$y))
  $px = [int]($bounds.X + $nx * [Math]::Max(1, $bounds.Width - 1))
  $py = [int]($bounds.Y + $ny * [Math]::Max(1, $bounds.Height - 1))
  [void][KeloInput]::SetCursorPos($px, $py)
}

function Send-KeyCode($code, $down) {
  $vk = $null
  $shift = $false
  switch ($code) {
    'Backspace' { $vk = 0x08 }
    'Enter' { $vk = 0x0D }
    ' ' { $vk = 0x20 }
    'Space' { $vk = 0x20 }
    'ArrowLeft' { $vk = 0x25 }
    'ArrowUp' { $vk = 0x26 }
    'ArrowRight' { $vk = 0x27 }
    'ArrowDown' { $vk = 0x28 }
    default {
      if ($code.Length -eq 1) {
        $scan = [KeloInput]::VkKeyScan($code[0])
        if ($scan -eq -1) { return }
        $vk = $scan -band 0xFF
        $shift = (($scan -shr 8) -band 1) -eq 1
      }
    }
  }
  if ($null -eq $vk) { return }
  if ($shift -and $down) { [KeloInput]::Key(0x10, $true) }
  [KeloInput]::Key([byte]$vk, $down)
  if ($shift -and -not $down) { [KeloInput]::Key(0x10, $false) }
}

function Invoke-CommandJson($raw) {
  $cmd = $raw | ConvertFrom-Json
  $given = [string]$cmd.pin
  if ($given -ne $script:pin) { return 401 }
  $kind = [string]$cmd.t
  if ($kind -eq 'move' -or $kind -eq 'tap' -or $kind -eq 'button') { Move-Pointer $cmd.x $cmd.y }
  if ($kind -eq 'tap') {
    [KeloInput]::Click('left', $true)
    [KeloInput]::Click('left', $false)
  } elseif ($kind -eq 'button') {
    [KeloInput]::Click([string]$cmd.button, [bool]$cmd.down)
  } elseif ($kind -eq 'wheel') {
    $delta = [int]([Math]::Max(-240, [Math]::Min(240, [double]$cmd.dy)) * 4)
    [KeloInput]::Wheel($delta)
  } elseif ($kind -eq 'key') {
    Send-KeyCode ([string]$cmd.code) ([bool]$cmd.down)
  } else {
    return 400
  }
  $title.Text = "SESION REMOTA ACTIVA`r`nEl telefono esta controlando esta pantalla."
  return 200
}

function Handle-Client($client) {
  $stream = $client.GetStream()
  $data = New-Object 'System.Collections.Generic.List[byte]'
  Read-Block $stream $data 4
  $headerEnd = -1
  while ($headerEnd -lt 0 -and $data.Count -lt 8192) {
    $headerEnd = Find-HeaderEnd $data
    if ($headerEnd -ge 0) { break }
    $before = $data.Count
    Read-Block $stream $data ($data.Count + 1)
    if ($data.Count -eq $before) { break }
  }
  if ($headerEnd -lt 0) { return }
  $header = [Text.Encoding]::ASCII.GetString($data.ToArray(), 0, $headerEnd)
  $length = 0
  foreach ($line in ($header -split "`r`n")) {
    if ($line -match '(?i)^Content-Length:\s*(\d+)') { $length = [int]$Matches[1] }
  }
  if ($length -gt 8000) { Send-Bytes $stream 413 'Payload Too Large' '{"ok":false}'; return }
  $bodyStart = $headerEnd + 4
  while ($data.Count -lt ($bodyStart + $length)) {
    $before = $data.Count
    Read-Block $stream $data ($bodyStart + $length)
    if ($data.Count -eq $before) { break }
  }
  $line = ($header -split "`r`n")[0]
  if ($line -match '^(GET|POST|OPTIONS)\s+(\S+)') {
    $method = $Matches[1]
    $path = ($Matches[2] -split '\?')[0]
  } else { return }
  if ($method -eq 'OPTIONS') { Send-Bytes $stream 204 'No Content' ''; return }
  if ($method -eq 'GET' -and $path -eq '/health') { Send-Bytes $stream 200 'OK' '{"ok":true}'; return }
  if ($method -eq 'POST' -and $path -eq '/input') {
    $body = [Text.Encoding]::UTF8.GetString($data.ToArray(), $bodyStart, [Math]::Max(0, $data.Count - $bodyStart))
    try {
      $status = Invoke-CommandJson $body
    } catch {
      $status = 400
    }
    if ($status -eq 200) { Send-Bytes $stream 200 'OK' '{"ok":true}' }
    elseif ($status -eq 401) { Send-Bytes $stream 401 'Unauthorized' '{"ok":false}' }
    else { Send-Bytes $stream 400 'Bad Request' '{"ok":false}' }
    return
  }
  Send-Bytes $stream 404 'Not Found' '{"ok":false}'
}

$tcp = $null
try {
  $tcp = [System.Net.Sockets.TcpListener]::new([System.Net.IPAddress]::Loopback, 9477)
  $tcp.Start()
  $pending = $tcp.BeginAcceptTcpClient($null, $null)
  while (-not $script:stop) {
    [System.Windows.Forms.Application]::DoEvents()
    if ($script:stop) { break }
    if ($pending.IsCompleted -or $pending.AsyncWaitHandle.WaitOne(30)) {
      $client = $null
      try {
        $client = $tcp.EndAcceptTcpClient($pending)
        Handle-Client $client
      } catch {
        # A dropped browser request is not a reason to close the agent.
      } finally {
        if ($client) { $client.Close() }
      }
      if (-not $script:stop) { $pending = $tcp.BeginAcceptTcpClient($null, $null) }
    }
  }
} catch {
  $title.Text = "No se pudo abrir el agente.`r`nCierra la otra ventana de KELO Remote."
  while (-not $script:stop) { [System.Windows.Forms.Application]::DoEvents(); Start-Sleep -Milliseconds 40 }
} finally {
  if ($tcp) { $tcp.Stop() }
  $form.Close()
  $form.Dispose()
  $mutex.ReleaseMutex()
  $mutex.Dispose()
}
