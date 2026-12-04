'use strict';
const fs=require('node:fs');
const path=require('node:path');
const {spawnSync}=require('node:child_process');
const {randomBytes}=require('node:crypto');
const VERSION='1.3.2';
function makeConfig(){
 return {settings:{cert:'localhost',WANonly:true,port:8443,portBind:'127.0.0.1',exactPorts:true,redirPort:0,mpsPort:0,sessionKey:randomBytes(32).toString('hex'),selfUpdate:false},domains:{'':{title:'KELO Desktop Agent',newAccounts:false,guestDeviceSharing:false,userConsentFlags:{desktopnotify:true,terminalnotify:true,filenotify:true,desktopprompt:true,terminalprompt:true,fileprompt:true,desktopprivacybar:true},consentMessages:{autoAcceptOnTimeout:false}}}};
}
function prepare(root){
 fs.mkdirSync(path.join(root,'meshcentral-data'),{recursive:true});
 const file=path.join(root,'meshcentral-data','config.json');
 try{fs.writeFileSync(file,JSON.stringify(makeConfig(),null,2),{flag:'wx',mode:0o600});}catch(e){if(e.code!=='EEXIST')throw e;}
 const cfg=JSON.parse(fs.readFileSync(file,'utf8'));
 if(cfg.settings?.portBind!=='127.0.0.1'||cfg.settings?.port!==8443||cfg.settings?.redirPort!==0||cfg.settings?.mpsPort!==0||cfg.domains?.['']?.newAccounts!==false||cfg.domains?.['']?.guestDeviceSharing!==false||cfg.domains?.['']?.consentMessages?.autoAcceptOnTimeout!==false||!['desktopnotify','terminalnotify','filenotify','desktopprompt','terminalprompt','fileprompt','desktopprivacybar'].every(k=>cfg.domains?.['']?.userConsentFlags?.[k]===true))throw new Error('Configuracion no coincide con el piloto local. Revisala manualmente.');
 return file;
}
function main(){
 if(process.platform!=='win32')throw new Error('Este lanzador es para Windows.');
 const [major,minor]=process.versions.node.split('.').map(Number);
 if(major<22||(major===22&&minor<12))throw new Error('Instala Node.js 22.12 o superior desde nodejs.org.');
 if(!process.env.LOCALAPPDATA)throw new Error('LOCALAPPDATA no disponible.');
 const root=path.join(process.env.LOCALAPPDATA,'KELO','NativeDesktopServer');
 prepare(root);
 const packagePath=path.join(root,'node_modules','meshcentral','package.json');
 let installed;try{installed=JSON.parse(fs.readFileSync(packagePath,'utf8')).version;}catch{}
 if(installed!==VERSION){
  console.log('Instalando MeshCentral '+VERSION+' desde npm oficial...');
  const result=spawnSync('npm.cmd',['install','--save-exact','--registry=https://registry.npmjs.org','meshcentral@'+VERSION],{cwd:root,stdio:'inherit',shell:true});
  if(result.status!==0)throw new Error('Instalacion npm fallida.');
  if(JSON.parse(fs.readFileSync(packagePath,'utf8')).version!==VERSION)throw new Error('Version no coincide.');
 }
 console.log('Servidor local: https://localhost:8443/ (verifica el certificado antes de acceder)');
 console.log('Crea el administrador inicial, activa MFA y comprueba los permisos de consentimiento. Ctrl+C detiene el servidor.');
 const run=spawnSync(process.execPath,[path.join(root,'node_modules','meshcentral')],{cwd:root,stdio:'inherit'});
 if(run.error)throw run.error;
 process.exitCode=run.status??1;
}
module.exports={makeConfig,prepare};
if(require.main===module){try{main();}catch(e){console.error(e.message);process.exitCode=1;}}
