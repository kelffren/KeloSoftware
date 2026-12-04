@echo off
setlocal EnableExtensions DisableDelayedExpansion
title KELO AI One Click v0.2
set "KELO_SELF=%~f0"
"%SystemRoot%\System32\WindowsPowerShell\v1.0\powershell.exe" -NoLogo -NoProfile -Command "$t=[IO.File]::ReadAllText($env:KELO_SELF); $m=':KELO_POWERSHELL_PAYLOAD'; $i=$t.LastIndexOf($m); if($i -lt 0){throw 'Payload missing'}; & ([ScriptBlock]::Create($t.Substring($i+$m.Length)))"
set "KELO_RC=%ERRORLEVEL%"
echo.
if not "%KELO_RC%"=="0" echo KELO AI no completo todos los pasos. Revisa el mensaje anterior.
pause
exit /b %KELO_RC%
:KELO_POWERSHELL_PAYLOAD
$ErrorActionPreference = 'Stop'
$ProgressPreference = 'Continue'
$env:OLLAMA_HOST = '127.0.0.1:11434'
$env:OLLAMA_NO_CLOUD = '1'
$env:NO_PROXY = 'localhost,127.0.0.1,::1'
$base = Join-Path $env:LOCALAPPDATA 'KELO-AI'
$api = 'http://127.0.0.1:11434'
$log = Join-Path $base ('setup-' + (Get-Date -Format 'yyyyMMdd-HHmmss') + '.txt')
$step = 'Inicio'
$transcribing = $false
function Say([string]$s) { Write-Host $s -ForegroundColor Cyan }
function Find-Ollama {
    $paths = @((Join-Path $env:LOCALAPPDATA 'Programs\Ollama\ollama.exe'),(Join-Path $env:ProgramFiles 'Ollama\ollama.exe'))
    $keys = @('HKCU:\Software\Microsoft\Windows\CurrentVersion\Uninstall\{44E83376-CE68-45EB-8FC1-393500EB558C}_is1','HKLM:\Software\Microsoft\Windows\CurrentVersion\Uninstall\{44E83376-CE68-45EB-8FC1-393500EB558C}_is1','HKLM:\Software\WOW6432Node\Microsoft\Windows\CurrentVersion\Uninstall\{44E83376-CE68-45EB-8FC1-393500EB558C}_is1')
    foreach ($key in $keys) {
        $r = Get-ItemProperty -LiteralPath $key -ErrorAction SilentlyContinue
        if ($r -and $r.InstallLocation) { $paths += Join-Path $r.InstallLocation 'ollama.exe' }
    }
    $cmd = Get-Command ollama.exe -CommandType Application -ErrorAction SilentlyContinue | Select-Object -First 1
    if ($cmd) { $paths += $cmd.Source }
    foreach ($p in $paths) { if (Test-Path -LiteralPath $p -PathType Leaf) { return (Get-Item -LiteralPath $p).FullName } }
    return $null
}
function Free-GB([string]$path) {
    $root = [IO.Path]::GetPathRoot([IO.Path]::GetFullPath($path))
    $d = New-Object System.IO.DriveInfo -ArgumentList $root
    return [math]::Round($d.AvailableFreeSpace / 1GB, 1)
}
function Local-API([string]$route, $body = $null, [int]$seconds = 5) {
    $req = [System.Net.HttpWebRequest]::Create($api + $route)
    $req.Proxy = $null
    $req.AllowAutoRedirect = $false
    $req.Timeout = $seconds * 1000
    $req.ReadWriteTimeout = $seconds * 1000
    if ($null -ne $body) {
        $req.Method = 'POST'; $req.ContentType = 'application/json'
        $bytes = [Text.Encoding]::UTF8.GetBytes(($body | ConvertTo-Json -Depth 8 -Compress))
        $req.ContentLength = $bytes.Length
        $stream = $req.GetRequestStream()
        try { $stream.Write($bytes,0,$bytes.Length) } finally { $stream.Dispose() }
    }
    $resp = $req.GetResponse()
    try {
        $reader = New-Object IO.StreamReader($resp.GetResponseStream())
        try { return ($reader.ReadToEnd() | ConvertFrom-Json) } finally { $reader.Dispose() }
    } finally { $resp.Dispose() }
}
function Assert-LocalListener([string]$exe) {
    $listeners = @(Get-NetTCPConnection -State Listen -ErrorAction Stop | Where-Object { $_.LocalPort -eq 11434 })
    foreach ($l in $listeners) {
        if ($l.LocalAddress -notin @('127.0.0.1','::1')) { throw 'El puerto 11434 escucha fuera de localhost. Cierra Ollama y revisa OLLAMA_HOST. No se modifica tu red.' }
        $owner = Get-Process -Id $l.OwningProcess -ErrorAction Stop
        if (-not $owner.Path -or $owner.Path -ne $exe) { throw "Puerto 11434 ocupado por otro proceso: $($owner.ProcessName). No se detendra automaticamente." }
    }
    return ($listeners.Count -gt 0)
}
function Ready([string]$exe) {
    if (-not (Assert-LocalListener $exe)) { return $false }
    try { $v = Local-API '/api/version'; return (-not [string]::IsNullOrWhiteSpace($v.version)) } catch { return $false }
}
function Wait-Ready([string]$exe,[int]$seconds) {
    $until = (Get-Date).AddSeconds($seconds)
    do { if (Ready $exe) { return $true }; Start-Sleep -Seconds 2 } while ((Get-Date) -lt $until)
    return $false
}
function Install-Ollama {
    $setup = Join-Path $base 'OllamaSetup.exe'
    if ((Free-GB $env:LOCALAPPDATA) -lt 10) { throw 'Se recomiendan al menos 10 GB libres en la unidad del programa.' }
    try {
        Say 'Descargando instalador oficial de Ollama (puede ocupar varios GB)...'
        [Net.ServicePointManager]::SecurityProtocol = [Net.SecurityProtocolType]::Tls12
        Invoke-WebRequest -UseBasicParsing -Uri 'https://ollama.com/download/OllamaSetup.exe' -OutFile $setup -TimeoutSec 3600
        $sig = Get-AuthenticodeSignature -LiteralPath $setup
        if ($sig.Status -ne 'Valid' -or $sig.SignerCertificate.Subject -notmatch '(^|,\s*)O=Ollama Inc\.(,|$)') { throw 'Firma del instalador no valida o editor inesperado. No se ejecutara.' }
        Say 'Firma de Ollama Inc. verificada. Instalando...'
        $setupLog = Join-Path $base 'ollama-install.log'
        $p = Start-Process -FilePath $setup -ArgumentList @('/VERYSILENT','/NORESTART','/SUPPRESSMSGBOXES',('/LOG="'+$setupLog+'"')) -PassThru
        $p.WaitForExit()
        if ($p.ExitCode -ne 0) { throw "Instalador oficial devolvio codigo $($p.ExitCode). Revisa $setupLog" }
    } finally { Remove-Item -LiteralPath $setup -Force -ErrorAction SilentlyContinue }
}
try {
    New-Item -ItemType Directory -Path $base -Force | Out-Null
    Start-Transcript -Path $log | Out-Null; $transcribing = $true
    Say '========== KELO AI ONE CLICK v0.2 =========='
    Write-Host 'Sin cuenta de IA. Sin acceso remoto ni cambios de firewall.'
    $step = 'Diagnostico del equipo'
    if (-not [Environment]::Is64BitOperatingSystem) { throw 'Se requiere Windows de 64 bits.' }
    $ram = [math]::Round((Get-CimInstance Win32_ComputerSystem).TotalPhysicalMemory / 1GB,1)
    $freeRam = [math]::Round((Get-CimInstance Win32_OperatingSystem).FreePhysicalMemory / 1MB,1)
    $modelDir = $env:OLLAMA_MODELS
    if (-not $modelDir) { $modelDir = [Environment]::GetEnvironmentVariable('OLLAMA_MODELS','User') }
    if (-not $modelDir) { $modelDir = [Environment]::GetEnvironmentVariable('OLLAMA_MODELS','Machine') }
    if (-not $modelDir) { $modelDir = Join-Path $env:USERPROFILE '.ollama\models' }
    $modelDir = [Environment]::ExpandEnvironmentVariables($modelDir)
    if (-not [IO.Path]::IsPathRooted($modelDir)) { throw 'OLLAMA_MODELS debe ser una ruta absoluta. Revisa la configuracion existente.' }
    $disk = Free-GB $modelDir
    Write-Host "RAM: $ram GB instalada / $freeRam GB libre. Disco de modelos: $disk GB libre."
    if ($ram -lt 3.5) { throw 'RAM insuficiente incluso para esta prueba.' }
    $default = if ($ram -ge 7.5 -and $freeRam -ge 2.5) { '2' } else { '1' }
    Write-Host '1. Qwen Coder 1.5B (986 MB)'
    Write-Host '2. Qwen Coder 3B   (1.9 GB)'
    Write-Host '3. Salir'
    do { $pick = Read-Host "Elige [Enter = recomendado $default]"; if (-not $pick) { $pick = $default } } until ($pick -in @('1','2','3'))
    if ($pick -eq '3') { exit 0 }
    $model = if ($pick -eq '2') { 'qwen2.5-coder:3b' } else { 'qwen2.5-coder:1.5b' }
    if ($pick -eq '2' -and $ram -lt 7.5) { throw 'Con menos de 8 GB nominales, vuelve a abrir y selecciona 1.' }
    $exe = Find-Ollama
    if (-not $exe) {
        foreach ($scope in @('User','Machine')) {
            $hostSetting = [Environment]::GetEnvironmentVariable('OLLAMA_HOST',$scope)
            if ($hostSetting -and $hostSetting -notmatch '^(https?://)?(localhost|127\.0\.0\.1|\[::1\])(:11434)?/?$') { throw 'Hay una configuracion OLLAMA_HOST personalizada. Revisala antes de instalar; no se cambiara.' }
        }
    }
    Write-Host "Modelo: $model. Se instalara Ollama solo si falta. Internet para la primera descarga."
    if ((Read-Host 'Confirmar [S/N]') -notmatch '^[sS]$') { exit 0 }
    $step = 'Instalacion de Ollama'
    if (-not $exe) { Install-Ollama; $exe = Find-Ollama }
    if (-not $exe) { throw 'Ollama no encontrado tras instalar. Abre Ollama desde Inicio y vuelve a ejecutar KELO.' }
    Say "[1/4] Ollama detectado: $exe"
    & $exe --version
    if ($LASTEXITCODE -ne 0) { throw 'No se pudo ejecutar Ollama.' }
    $step = 'Arranque y comprobacion de red'
    Say '[2/4] Verificando API local...'
    if (-not (Wait-Ready $exe 12)) {
        if (-not (Assert-LocalListener $exe)) {
            $env:OLLAMA_MODELS = $modelDir
            $env:OLLAMA_CONTEXT_LENGTH = '2048'
            $env:OLLAMA_NUM_PARALLEL = '1'
            $env:OLLAMA_MAX_LOADED_MODELS = '1'
            Start-Process -FilePath $exe -ArgumentList 'serve' -WindowStyle Minimized -RedirectStandardOutput (Join-Path $base 'server-out.log') -RedirectStandardError (Join-Path $base 'server-error.log') | Out-Null
        }
        if (-not (Wait-Ready $exe 90)) { throw 'Ollama no responde. Revisa server-error.log o abre Ollama desde Inicio.' }
    }
    $step = 'Descarga del modelo'
    $tags = Local-API '/api/tags'
    if (@($tags.models | Where-Object { $_.name -eq $model }).Count -eq 0) {
        if ((Free-GB $modelDir) -lt 4) { throw 'Se recomiendan 4 GB libres en la unidad de modelos.' }
        Say '[3/4] Descargando modelo. No cierres la ventana.'
        for ($attempt=1; $attempt -le 2; $attempt++) {
            & $exe pull $model
            if ($LASTEXITCODE -eq 0) { break }
            if ($attempt -eq 2) { throw 'Descarga incompleta. Vuelve a ejecutar este archivo cuando tengas internet.' }
            Write-Warning 'Primer intento fallido. Reintentando en 5 segundos.'; Start-Sleep -Seconds 5
        }
    } else { Say '[3/4] Modelo ya instalado. No se vuelve a descargar.' }
    $tags = Local-API '/api/tags'
    if (@($tags.models | Where-Object { $_.name -eq $model }).Count -eq 0) { throw 'El modelo no figura en la API local.' }
    $step = 'Prueba de inferencia'
    Say '[4/4] Primera respuesta de IA. Puede tardar varios minutos en CPU.'
    $r = Local-API '/api/generate' @{model=$model;prompt='Write a one-line Python function that adds two numbers. Return only code.';stream=$false;options=@{num_ctx=2048;num_predict=64;temperature=0};keep_alive='5m'} 600
    if (-not $r.done -or [string]::IsNullOrWhiteSpace($r.response)) { throw 'La IA no devolvio una respuesta completa.' }
    Write-Host "Respuesta: $($r.response)"
    $speed = $null
    if ($r.eval_duration -gt 0) { $speed = [math]::Round($r.eval_count*1e9/$r.eval_duration,2); Write-Host "Velocidad: $speed tokens/s" }
    $null = Assert-LocalListener $exe
    $step = 'Guardar configuracion'
    @{schema=1;model=$model;base_url=$api;provider='ollama';verified_at=(Get-Date -Format o);tokens_per_second=$speed;ram_gb=$ram;remote_access=$false;tools_enabled=$false} | ConvertTo-Json | Set-Content -LiteralPath (Join-Path $base 'config.json') -Encoding UTF8
    Say 'IA LOCAL LISTA. La API respondio correctamente.'
    Write-Host "Configuracion: $base\config.json"
    Write-Host "Diagnostico: $log"
    Write-Host 'La IA no ejecuta comandos. Para salir del chat escribe /bye.'
    Stop-Transcript | Out-Null; $transcribing = $false
    & $exe run $model
    if ($LASTEXITCODE -ne 0) { throw 'El chat se cerro con un error.' }
    exit 0
} catch {
    Write-Host "ERROR en $step : $($_.Exception.Message)" -ForegroundColor Red
    Write-Host "Diagnostico: $log"
    Write-Host 'Puedes volver a ejecutar el instalador. No borra modelos ni cambia MeshCentral.'
    exit 1
} finally { if ($transcribing) { Stop-Transcript | Out-Null } }
