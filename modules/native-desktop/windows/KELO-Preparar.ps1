param(
    [switch]$VerifyOnly,
    [switch]$NoPause,
    [switch]$LibraryOnly,
    [string]$ServerRoot = (Join-Path $env:USERPROFILE 'AppData\Local\KELO\NativeDesktopServer')
)
$ErrorActionPreference = 'Stop'

function Read-Msh([string]$Text) {
    $values = @{}
    foreach ($line in ($Text -split '\r?\n')) {
        if ($line -match '^([^=]+)=(.*)$') {
            if ($values.ContainsKey($Matches[1])) { throw "Configuracion duplicada: $($Matches[1])" }
            $values[$Matches[1]] = $Matches[2]
        }
    }
    return $values
}
function Set-LocalEndpoint([string]$Text) {
    $values = Read-Msh $Text
    if (!$values.ContainsKey('MeshServer')) { throw 'Falta MeshServer.' }
    if ($values.MeshServer -notin @('local','wss://localhost:8443/agent.ashx','wss://127.0.0.1:8443/agent.ashx')) {
        throw 'El agente apunta a otro destino. No se modificara.'
    }
    return [regex]::Replace($Text, '(?m)^MeshServer=[^\r\n]*', 'MeshServer=wss://127.0.0.1:8443/agent.ashx')
}
function Read-PemCertificate([string]$Path) {
    $pem = [IO.File]::ReadAllText($Path)
    $body = $pem -replace '-----BEGIN CERTIFICATE-----|-----END CERTIFICATE-----|\s',''
    return [Security.Cryptography.X509Certificates.X509Certificate2]::new([Convert]::FromBase64String($body))
}
function Get-AgentService {
    return Get-CimInstance Win32_Service -Filter "Name='Mesh Agent'"
}
function Test-AgentConnection($Service) {
    if (!$Service -or $Service.State -ne 'Running' -or !$Service.ProcessId) { return $false }
    $connections = @(Get-NetTCPConnection -OwningProcess $Service.ProcessId -ErrorAction SilentlyContinue)
    return @($connections | Where-Object {
        $_.State -eq 'Established' -and $_.RemoteAddress -eq '127.0.0.1' -and $_.RemotePort -eq 8443
    }).Count -gt 0
}
function Test-LocalServer {
    $client = [Net.Sockets.TcpClient]::new()
    try {
        $pending = $client.BeginConnect('127.0.0.1',8443,$null,$null)
        if (!$pending.AsyncWaitHandle.WaitOne(1500)) { return $false }
        $client.EndConnect($pending)
        return $true
    } catch { return $false } finally { $client.Dispose() }
}
function Get-RegisteredComputer([string]$DataPath,[string]$MeshId) {
    $records = @{}
    foreach ($line in [IO.File]::ReadLines((Join-Path $DataPath 'meshcentral.db'))) {
        try { $entry = $line | ConvertFrom-Json } catch { continue }
        if ($entry._id) { $records[$entry._id] = $entry }
    }
    return @($records.Values | Where-Object {
        $_.type -eq 'node' -and !$_.'$$deleted' -and $_.meshid -eq $MeshId -and
        ($_.name -eq $env:COMPUTERNAME -or $_.rname -eq $env:COMPUTERNAME)
    }).Count -gt 0
}
if ($LibraryOnly) { return }

$exitCode = 0
$transcribing = $false
try {
    $logDir = Join-Path $PSScriptRoot 'registros'
    New-Item -ItemType Directory -Force -Path $logDir | Out-Null
    Start-Transcript -LiteralPath (Join-Path $logDir ('comprobacion-'+(Get-Date -Format 'yyyyMMdd-HHmmss')+'-'+[Guid]::NewGuid().ToString('N').Substring(0,6)+'.txt')) | Out-Null
    $transcribing = $true
    Write-Host "`nKELO Desktop Agent - preparar este PC`n" -ForegroundColor Cyan
    Write-Host 'Conexion privada local. Conserva las solicitudes de consentimiento.'
    if (![Environment]::Is64BitProcess) { throw 'Ejecuta el lanzador en Windows de 64 bits.' }
    $dataPath = Join-Path $ServerRoot 'meshcentral-data'
    # Windows PowerShell 5.1 no admite la clave vacia del dominio con ConvertFrom-Json.
    Add-Type -AssemblyName System.Web.Extensions
    $json = New-Object System.Web.Script.Serialization.JavaScriptSerializer
    $cfg = $json.DeserializeObject([IO.File]::ReadAllText((Join-Path $dataPath 'config.json')))
    if ($cfg.settings.portBind -ne '127.0.0.1' -or $cfg.settings.port -ne 8443) {
        throw 'Este paquete requiere el servidor KELO local en 127.0.0.1:8443.'
    }
    $domain = $cfg.domains['']
    foreach ($flag in @('desktopnotify','terminalnotify','filenotify','desktopprompt','terminalprompt','fileprompt','desktopprivacybar')) {
        if ($domain.userConsentFlags.$flag -ne $true) { throw "Falta consentimiento requerido: $flag. No se han cambiado los permisos." }
    }
    if ($domain.consentMessages.autoAcceptOnTimeout -ne $false) { throw 'La aceptacion automatica debe estar desactivada.' }
    $destination = Join-Path $env:ProgramFiles 'Mesh Agent'
    $exe = Join-Path $destination 'MeshAgent.exe'
    $msh = Join-Path $destination 'MeshAgent.msh'
    $service = Get-AgentService
    $localCert = Read-PemCertificate (Join-Path $dataPath 'codesign-cert-public.crt')
    if ($service) {
        $source = $exe
        $template = [IO.File]::ReadAllText($msh)
    } else {
        $candidates = @()
        foreach ($file in @(Get-ChildItem -LiteralPath (Join-Path $env:USERPROFILE 'Downloads') -Filter 'meshagent*.exe' -File | Sort-Object LastWriteTime -Descending)) {
            $signature = Get-AuthenticodeSignature -LiteralPath $file.FullName
            if ($signature.SignerCertificate -and $signature.SignerCertificate.Thumbprint -eq $localCert.Thumbprint -and $signature.Status -in @('Valid','UnknownError','NotTrusted')) {
                $embedded = [Text.Encoding]::UTF8.GetString([IO.File]::ReadAllBytes($file.FullName))
                $fields = [regex]::Matches($embedded,'(?m)^(MeshName|MeshType|MeshID|ServerID|MeshServer)=[^\r\n]*')
                if ($fields.Count -eq 5) {
                    $candidateText = (($fields | ForEach-Object Value) -join "`r`n")+"`r`nignoreProxyFile=1`r`n"
                    $candidates += [pscustomobject]@{Path=$file.FullName;Text=$candidateText;Group=(Read-Msh $candidateText).MeshID}
                }
            }
        }
        if (!$candidates.Count) { throw 'Primero descarga MeshAgent desde Agregar Agente en https://localhost:8443/ y vuelve a abrir KELO-Instalar.cmd.' }
        if (@($candidates.Group | Select-Object -Unique).Count -ne 1) { throw 'Hay instaladores para varios grupos. Conserva en Descargas solo el que quieres instalar y vuelve a intentarlo.' }
        $source = $candidates[0].Path
        $template = $candidates[0].Text
    }
    $expectedHash = (Get-FileHash -LiteralPath $source -Algorithm SHA256).Hash
    $signer = Get-AuthenticodeSignature -LiteralPath $source
    if (!$signer.SignerCertificate -or $signer.SignerCertificate.Thumbprint -ne $localCert.Thumbprint -or
        $signer.Status -notin @('Valid','UnknownError','NotTrusted')) { throw 'La firma no corresponde al servidor local o el archivo no es valido.' }
    $settings = Read-Msh $template
    $agentCert = Read-PemCertificate (Join-Path $dataPath 'agentserver-cert-public.crt')
    $sha = [Security.Cryptography.SHA384]::Create()
    try { $serverId = ([BitConverter]::ToString($sha.ComputeHash($agentCert.GetPublicKey()))).Replace('-','') } finally { $sha.Dispose() }
    if ($serverId -ne $settings.ServerID) { throw 'Este paquete pertenece a otro servidor. No se instalara.' }
    $meshBytes = New-Object byte[] 48
    if ($settings.MeshID -notmatch '^0x[0-9A-Fa-f]{96}$') { throw 'Identificador del grupo invalido.' }
    for ($i=0; $i -lt 48; $i++) { $meshBytes[$i] = [Convert]::ToByte($settings.MeshID.Substring(2+2*$i,2),16) }
    $meshId = 'mesh//'+[Convert]::ToBase64String($meshBytes).Replace('+','@').Replace('/','$')
    $group = $null
    foreach ($line in [IO.File]::ReadLines((Join-Path $dataPath 'meshcentral.db'))) {
        try { $entry=$line | ConvertFrom-Json } catch { continue }
        if ($entry._id -eq $meshId) { $group=$entry }
    }
    if (!$group -or $group.'$$deleted' -or $group.mtype -ne 2) { throw 'No existe el grupo del agente en este servidor.' }
    Write-Host '[OK] Archivo, certificado del servidor, grupo y consentimiento comprobados.'
    if (!(Test-LocalServer)) {
        if ($VerifyOnly) { throw 'El servidor local esta apagado. Ejecuta KELO-Instalar.cmd para iniciar el servidor existente.' }
        $nodeCommand = Get-Command node.exe -ErrorAction SilentlyContinue
        $node = if ($nodeCommand) { $nodeCommand.Source } else { Join-Path $ServerRoot 'node-v24.23.0-win-x64\node.exe' }
        if (!(Test-Path -LiteralPath $node)) { throw 'No se encuentra Node.js para iniciar el servidor existente.' }
        $entryPoint = Join-Path $ServerRoot 'node_modules\meshcentral'
        if (!(Test-Path -LiteralPath (Join-Path $entryPoint 'meshcentral.js'))) { throw 'Falta el servidor existente. Este paquete no reinstala el servidor.' }
        Start-Process -FilePath $node -ArgumentList ('"'+$entryPoint+'"') -WorkingDirectory $ServerRoot -WindowStyle Hidden -RedirectStandardOutput (Join-Path $logDir 'servidor-salida.txt') -RedirectStandardError (Join-Path $logDir 'servidor-error.txt') | Out-Null
        for ($i=0; $i -lt 20 -and !(Test-LocalServer); $i++) { Start-Sleep -Seconds 1 }
        if (!(Test-LocalServer)) { throw 'El servidor no ha iniciado. Consulta registros/servidor-error.txt.' }
    }
    $needsChange = !$service
    $updated = Set-LocalEndpoint $template
    if ($service) {
        if (!$service.PathName.StartsWith(('"'+$exe+'"'),[StringComparison]::OrdinalIgnoreCase)) { throw 'El servicio usa otra ruta. Se requiere revision manual.' }
        if ((Get-FileHash -LiteralPath $exe -Algorithm SHA256).Hash -ne $expectedHash) {
            throw 'El ejecutable instalado tiene otra version. Se conserva para revision manual.'
        }
        $installed = [IO.File]::ReadAllText($msh)
        $old = Read-Msh $installed
        if ($old.ServerID -ne $serverId -or $old.MeshID -ne $settings.MeshID) { throw 'El agente pertenece a otro servidor o grupo. No se modificara.' }
        $updated = Set-LocalEndpoint $installed
        $needsChange = ($updated -cne $installed -or $service.State -ne 'Running' -or $service.StartMode -ne 'Auto')
    } elseif ((Test-Path -LiteralPath $exe) -or (Test-Path -LiteralPath $msh)) {
        throw 'Hay archivos de otra instalacion sin servicio. Se conservan para revision manual.'
    }
    if ($VerifyOnly -and $needsChange) { throw 'El agente necesita instalacion o reparacion. Ejecuta KELO-Instalar.cmd.' }
    if ($needsChange) {
        $identity = [Security.Principal.WindowsIdentity]::GetCurrent()
        $admin = ([Security.Principal.WindowsPrincipal]::new($identity)).IsInRole([Security.Principal.WindowsBuiltInRole]::Administrator)
        if (!$admin) {
            Write-Host 'Windows solicitara permiso para instalar o reparar el servicio.'
            $arguments = '-NoProfile -ExecutionPolicy Bypass -File "'+$PSCommandPath+'" -NoPause -ServerRoot "'+$ServerRoot+'"'
            $child = Start-Process -FilePath "$env:SystemRoot\System32\WindowsPowerShell\v1.0\powershell.exe" -ArgumentList $arguments -Verb RunAs -Wait -PassThru
            if ($child.ExitCode -ne 0) { throw 'La instalacion no se completo. Revisa el registro mas reciente.' }
        } else {
            if ($service) {
                $backup = $msh+'.backup-'+(Get-Date -Format 'yyyyMMdd-HHmmss')
                Copy-Item -LiteralPath $msh -Destination $backup
                try {
                    [IO.File]::WriteAllText($msh,$updated,[Text.UTF8Encoding]::new($false))
                    Set-Service -Name 'Mesh Agent' -StartupType Automatic
                    Restart-Service -Name 'Mesh Agent'
                } catch {
                    Copy-Item -LiteralPath $backup -Destination $msh -Force
                    throw
                }
            } else {
                New-Item -ItemType Directory -Path $destination -Force | Out-Null
                Copy-Item -LiteralPath $source -Destination $exe
                if ((Get-FileHash -LiteralPath $exe -Algorithm SHA256).Hash -ne $expectedHash) { throw 'La copia del agente no coincide con el archivo validado.' }
                [IO.File]::WriteAllText($msh,$updated,[Text.UTF8Encoding]::new($false))
                # Registro nativo del servicio: no ejecuta las reglas de firewall del instalador.
                New-Service -Name 'Mesh Agent' -DisplayName 'Mesh Agent' -BinaryPathName ('"'+$exe+'"') -StartupType Automatic -Description 'Agente KELO conectado al servidor privado local.' | Out-Null
                Start-Service -Name 'Mesh Agent'
            }
        }
    }
    $ready = $false
    for ($i=0; $i -lt 30; $i++) {
        $service = Get-AgentService
        if ((Test-AgentConnection $service) -and (Get-RegisteredComputer $dataPath $meshId)) { $ready=$true; break }
        Start-Sleep -Seconds 2
    }
    if (!$ready) { throw 'No se confirmo la conexion y el registro del equipo en 60 segundos. Se conservan los archivos y registros para diagnostico.' }
    Write-Host "`nLISTO: $env:COMPUTERNAME conectado a $($group.name)." -ForegroundColor Green
    Write-Host 'Servicio en ejecucion. Inicio automatico. Conexion 127.0.0.1:8443.'
    Write-Host 'Panel: https://localhost:8443/ -> Mis Dispositivos'
    Write-Host 'El servidor debe permanecer encendido. No se han cambiado firewall, antivirus ni consentimiento.'
} catch {
    $exitCode = 1
    Write-Host ("`nNo se pudo completar: "+$_.Exception.Message) -ForegroundColor Red
} finally {
    if ($transcribing) { Stop-Transcript | Out-Null }
}
if (!$NoPause) { [void](Read-Host 'Pulsa Intro para cerrar') }
exit $exitCode
