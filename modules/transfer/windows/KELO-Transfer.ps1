# KELO Transfer — interactive native Croc launcher. Run as your normal Windows user.
$ErrorActionPreference = 'Stop'
$engine = Join-Path $PSScriptRoot 'croc.exe'
if (!(Test-Path -LiteralPath $engine -PathType Leaf)) { throw 'croc.exe no está junto a este archivo.' }
Add-Type -AssemblyName System.Windows.Forms
$choice = Read-Host '1 = enviar archivo, 2 = recibir en carpeta elegida'
if ($choice -eq '1') {
    $picker = New-Object System.Windows.Forms.OpenFileDialog
    $picker.Multiselect = $true
    if ($picker.ShowDialog() -ne [System.Windows.Forms.DialogResult]::OK) { return }
    $files = $picker.FileNames
    & $engine --confirm send -- $files
} elseif ($choice -eq '2') {
    $picker = New-Object System.Windows.Forms.FolderBrowserDialog
    if ($picker.ShowDialog() -ne [System.Windows.Forms.DialogResult]::OK) { return }
    # Croc prompts for the secret; do not put it on the process command line.
    Push-Location -LiteralPath $picker.SelectedPath
    try { & $engine --confirm } finally { Pop-Location }
} else { Write-Host 'Operación cancelada.' }
