@echo off
setlocal EnableExtensions DisableDelayedExpansion
 title KELO - Crear servidor privado
 echo =====================================================
 echo KELO NATIVE SERVER - Instalacion local de prueba
 echo =====================================================
 echo Instala Node.js 24.23.0 portatil y MeshCentral 1.3.2.
 echo Guarda datos en tu perfil Windows. No abre puertos publicos,
 echo no modifica el firewall ni instala agentes remotos.
 echo Se necesita Internet. No requiere una suscripcion.
 choice /C SN /M "Autorizar descarga e instalacion local"
 if errorlevel 2 exit /b 0
 if not defined LOCALAPPDATA goto error
 set "ROOT=%LOCALAPPDATA%\KELO\NativeDesktopServer"
 set "ARCH=x64"
 if /I "%PROCESSOR_ARCHITECTURE%"=="ARM64" set "ARCH=arm64"
 if /I "%PROCESSOR_ARCHITEW6432%"=="ARM64" set "ARCH=arm64"
 if /I "%PROCESSOR_ARCHITECTURE%"=="x86" if not defined PROCESSOR_ARCHITEW6432 goto unsupported
 set "NODEDIR=%ROOT%\node-v24.23.0-win-%ARCH%"
 set "NODE=%NODEDIR%\node.exe"
 if not exist "%ROOT%" mkdir "%ROOT%"
 if not exist "%ROOT%\." goto error
 echo [1/3] Preparando Node.js verificado...
 powershell.exe -NoProfile -Command "$ErrorActionPreference='Stop'; $ProgressPreference='SilentlyContinue'; $arch=$env:ARCH; $base='node-v24.23.0-win-'+$arch; $hash=if($arch -eq 'arm64'){'aae1d7736df4a9ba8d29aa4e15690b067f3444d19c1988ffddc9edfa7e9fc348'}else{'7f8cb5585b380e593928948c25f94dedea987f5f5a8d51fbbf3b2a1511cc8772'}; $exeHash=if($arch -eq 'arm64'){'b0cb4f8d5abca68fcdca28271d3971b0619e7d395e44141b0171149b8d54e77d'}else{'1a86b01b32f129527aaf4226c334a8f75a0d318fd021c9f05112f3b8bac08c25'}; $exe=Join-Path $env:NODEDIR 'node.exe'; if(Test-Path -LiteralPath $exe){if((Get-FileHash -Algorithm SHA256 -LiteralPath $exe).Hash -ne $exeHash){throw 'Node existente no coincide con el hash oficial.'}; if(!(Test-Path -LiteralPath (Join-Path $env:NODEDIR 'node_modules\npm\bin\npm-cli.js'))){throw 'Instalacion Node incompleta. Revisa la carpeta.'}; exit 0}; if(Test-Path -LiteralPath $env:NODEDIR){throw 'Carpeta de Node incompleta; revisala antes de repetir.'}; $zip=Join-Path $env:ROOT ($base+'.download.zip'); try{[Net.ServicePointManager]::SecurityProtocol=[Net.SecurityProtocolType]::Tls12; Invoke-WebRequest -UseBasicParsing -Uri ('https://nodejs.org/dist/v24.23.0/'+$base+'.zip') -OutFile $zip; if((Get-FileHash -Algorithm SHA256 -LiteralPath $zip).Hash -ne $hash){throw 'Hash ZIP incorrecto. Instalacion cancelada.'}; Expand-Archive -LiteralPath $zip -DestinationPath $env:ROOT; if((Get-FileHash -Algorithm SHA256 -LiteralPath $exe).Hash -ne $exeHash){throw 'Hash ejecutable incorrecto.'}}finally{if(Test-Path -LiteralPath $zip){Remove-Item -LiteralPath $zip -Force}}"
 if errorlevel 1 goto error
 set "PATH=%NODEDIR%;%PATH%"
 cd /d "%ROOT%"
 if errorlevel 1 goto error
 echo [2/3] Configurando almacenamiento privado...
 "%NODE%" -e "const fs=require('node:fs'),crypto=require('node:crypto');const p='meshcentral-data/config.json';const flags=Object.fromEntries(['desktopnotify','terminalnotify','filenotify','desktopprompt','terminalprompt','fileprompt','desktopprivacybar'].map(k=>[k,true]));const cfg={settings:{cert:'localhost',WANonly:true,port:8443,portBind:'127.0.0.1',exactPorts:true,redirPort:0,mpsPort:0,sessionKey:crypto.randomBytes(32).toString('hex'),selfUpdate:false},domains:{'':{title:'KELO Desktop Agent',newAccounts:false,guestDeviceSharing:false,userConsentFlags:flags,consentMessages:{autoAcceptOnTimeout:false}}}};fs.mkdirSync('meshcentral-data',{recursive:true});try{fs.writeFileSync(p,JSON.stringify(cfg,null,2),{flag:'wx'})}catch(e){if(e.code!=='EEXIST')throw e};const old=JSON.parse(fs.readFileSync(p,'utf8'));const s=old.settings||{},d=old.domains?.['']||{};if(s.portBind!=='127.0.0.1'||s.port!==8443||s.redirPort!==0||s.mpsPort!==0||s.exactPorts!==true||d.newAccounts!==false||d.guestDeviceSharing!==false||d.consentMessages?.autoAcceptOnTimeout!==false||!Object.keys(flags).every(k=>d.userConsentFlags?.[k]===true))throw Error('Configuracion existente no es compatible con el modo privado. No se sobrescribe.')"
 if errorlevel 1 goto error
 "%NODE%" -e "try{process.exit(require('./node_modules/meshcentral/package.json').version==='1.3.2'?0:1)}catch{process.exit(1)}"
 if not errorlevel 1 goto launch
 echo Descargando MeshCentral oficial desde npm...
 "%NODE%" "%NODEDIR%\node_modules\npm\bin\npm-cli.js" install --save-exact --registry=https://registry.npmjs.org meshcentral@1.3.2
 if errorlevel 1 goto error
 "%NODE%" -e "if(require('./node_modules/meshcentral/package.json').version!=='1.3.2')process.exit(1)"
 if errorlevel 1 goto error
:launch
 echo [3/3] Iniciando servidor local...
 echo Cuando termine de arrancar, abre https://localhost:8443/ en Windows.
 echo Verifica la identidad del certificado local; no desactives protecciones.
 echo Crea tu administrador inicial y activa MFA.
 echo En el portal crea un grupo privado y exige consentimiento de acceso.
 echo El instalador MeshAgent se descarga desde el portal autenticado.
 echo El iPhone todavia necesita una conexion privada y TLS confiable.
 echo Ctrl+C detiene el servidor; los datos permanecen en %ROOT%.
 "%NODE%" "%ROOT%\node_modules\meshcentral"
 if errorlevel 1 goto error
 exit /b 0
:unsupported
 echo Esta version requiere Windows x64 o ARM64.
 pause
 exit /b 1
:error
 echo No se pudo completar la instalacion. Revisa el mensaje anterior.
 echo No se han abierto puertos publicos intencionadamente.
 pause
 exit /b 1
