# KELO Remote agent shell for Windows.
# Visible on purpose. Does not disable UAC, firewall, antivirus, or the secure desktop.
# Hardware capture and the WebRTC peer run through the browser host until a DXGI
# backend is installed on the computer. This script only shows the session light,
# can stop the local agent, and can probe GDI capture of the interactive desktop.
param(
  [string]$HostUrl = $env:KELO_REMOTE_HOST_URL,
  [switch]$ProbeCapture
)

$ErrorActionPreference = 'Stop'
if (-not $IsWindows -and -not ($env:OS -match 'Windows')) {
  throw 'Este agente solo se ejecuta en Windows.'
}

Add-Type -AssemblyName System.Windows.Forms
Add-Type -AssemblyName System.Drawing

$mutex = New-Object System.Threading.Mutex($false, 'Local\KeloRemoteEngine')
if (-not $mutex.WaitOne(0)) { exit }

$script:stop = $false
$form = New-Object System.Windows.Forms.Form
$form.Text = 'KELO Remote'
$form.Width = 420
$form.Height = 220
$form.TopMost = $true
$form.StartPosition = 'CenterScreen'
$form.BackColor = [System.Drawing.Color]::FromArgb(7, 7, 6)
$form.ForeColor = [System.Drawing.Color]::FromArgb(243, 239, 230)

$label = New-Object System.Windows.Forms.Label
$label.AutoSize = $false
$label.Width = 380
$label.Height = 80
$label.Location = New-Object System.Drawing.Point(16, 16)
$label.Text = "SESIÓN REMOTA INACTIVA`r`nEsta ventana permanece visible mientras el agente existe."
$form.Controls.Add($label)

$button = New-Object System.Windows.Forms.Button
$button.Text = 'Detener agente'
$button.Width = 160
$button.Height = 40
$button.Location = New-Object System.Drawing.Point(16, 120)
$button.Add_Click({ $script:stop = $true; $form.Close() })
$form.Controls.Add($button)

if ($HostUrl) { Start-Process $HostUrl }

if ($ProbeCapture) {
  $bounds = [System.Windows.Forms.Screen]::PrimaryScreen.Bounds
  $bitmap = New-Object System.Drawing.Bitmap($bounds.Width, $bounds.Height)
  $graphics = [System.Drawing.Graphics]::FromImage($bitmap)
  # Copies only the interactive desktop of the signed-in user. The secure desktop is not touched.
  $graphics.CopyFromScreen($bounds.Location, [System.Drawing.Point]::Empty, $bounds.Size)
  $out = Join-Path $env:TEMP 'kelo-remote-probe.jpg'
  $bitmap.Save($out, [System.Drawing.Imaging.ImageFormat]::Jpeg)
  $graphics.Dispose()
  $bitmap.Dispose()
  $label.Text = "Sonda GDI guardada en`r`n$out"
}

$form.Add_FormClosed({ $script:stop = $true })
[void]$form.ShowDialog()
$mutex.ReleaseMutex()
$mutex.Dispose()
