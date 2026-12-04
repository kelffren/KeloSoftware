$ErrorActionPreference='Stop'
. "$PSScriptRoot\..\modules\native-desktop\windows\KELO-Preparar.ps1" -LibraryOnly
$sample="MeshName=Test`r`nMeshServer=local`r`nServerID=keep`r`nConsent=keep`r`n"
$expected=$sample.Replace('MeshServer=local','MeshServer=wss://127.0.0.1:8443/agent.ashx')
if ((Set-LocalEndpoint $sample) -cne $expected) {throw 'Changed unrelated settings'}
if ((Set-LocalEndpoint $expected) -cne $expected) {throw 'Not idempotent'}
if ((Set-LocalEndpoint ($sample.Replace('MeshServer=local','MeshServer=wss://localhost:8443/agent.ashx'))) -cne $expected) {throw 'IPv4 fix failed'}
foreach ($bad in @('MeshServer=wss://other.example/agent.ashx','MeshName=missing',"MeshServer=local`nMeshServer=local")) {
    $rejected=$false
    try {Set-LocalEndpoint $bad | Out-Null} catch {$rejected=$true}
    if (!$rejected) {throw 'Unsafe or ambiguous config was accepted'}
}
Write-Host 'PASS: preserves settings, idempotent, IPv4 repair, rejects foreign/missing/duplicate endpoint.'
