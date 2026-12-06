"""Prepare a reviewed Vosk-browser pack for the isolated KELO Call lab.
Run with two local source checkouts. No third-party code is executed by this script.
Exact binary hashes are pinned; changes require new review.
"""
import argparse
import base64
import re
import hashlib
import json
from pathlib import Path
import shutil

parser = argparse.ArgumentParser()
parser.add_argument('--engine', type=Path, required=True, help='ccoreilly/vosk-browser checkout at 4b8eb257')
parser.add_argument('--models', type=Path, required=True, help='ccoreilly/vosk-browser gh-pages checkout at a4b0d0fe')
args = parser.parse_args()
dest = Path(__file__).resolve().parents[1] / 'site/academy/conversation/voice-pack'
files = [
    (args.engine/'examples/modern-vanilla/vosk.js', 'vosk.js', '29504515526e974f4cb053cf08811c4de5fb2a74007c0a5a957db50eaa8d5d0c'),
    (args.models/'models/vosk-model-small-en-us-0.15.tar.gz', 'model.tar.gz', 'f0b24bb92a48ca575b6a96500d6b543f0f079c573dfe85bbe16001fc0404e1d8'),
]
for source, name, expected in files:
    if hashlib.sha256(source.read_bytes()).hexdigest() != expected:
        raise SystemExit(f'Hash mismatch: {name}; do not install')
dest.mkdir(parents=True, exist_ok=True)
for source, name, expected in files:
    shutil.copyfile(source, dest/name)
# The upstream Emscripten Embind bridge generates a named wrapper with new Function.
# Replace that one pinned implementation with an ordinary closure to retain strict CSP.
# The binary WASM and all other upstream worker code are left unchanged.
bundle = (dest/'vosk.js').read_text()
encoded = re.search(r"createBase64WorkerFactory\('([A-Za-z0-9+/=]+)'", bundle)
if not encoded:
    raise SystemExit('Expected embedded worker missing')
worker = base64.b64decode(encoded.group(1)).decode()
start = worker.index('function createNamedFunction(name,body)')
end = worker.index('var emval_free_list',start)
old = worker[start:end]
if 'new Function(' not in old or worker.count('new Function(') != 1:
    raise SystemExit('Unexpected dynamic code generation; review upstream')
replacement = '''function createNamedFunction(name,body){name=makeLegalFunctionName(name);var fn=function(){return body.apply(this,arguments)};Object.defineProperty(fn,"name",{value:name,configurable:true});return fn}'''
worker = worker[:start]+replacement+worker[end:]
# Embind also builds invokers and method callers through Function. Preserve its
# argument conversion, destructor ordering, receiver and return conversion in closures.
def replace_function(source, name, successor, code):
    start = source.index('function '+name+'(')
    end = source.index('function '+successor+'(', start)
    if 'new_(Function,' not in source[start:end]:
        raise SystemExit('Unexpected generated invoker; upstream review required')
    return source[:start]+code+source[end:]
worker = replace_function(worker, 'craftInvokerFunction', 'heap32VectorToArray', '''
function craftInvokerFunction(humanName,argTypes,classType,cppInvokerFunc,cppTargetFunc){
  var count=argTypes.length;
  if(count<2)throwBindingError("argTypes array size mismatch");
  var method=argTypes[1]!==null&&classType!==null;
  var stack=argTypes.slice(1).some(function(t){return t!==null&&t.destructorFunction===undefined});
  return createNamedFunction(humanName,function(){
    if(arguments.length!==count-2)throwBindingError("Invalid argument count for "+humanName);
    var destructors=stack?[]:null,wired=[],first=method?1:2;
    if(method)wired.push(argTypes[1].toWireType(destructors,this));
    for(var i=2;i<count;i++)wired.push(argTypes[i].toWireType(destructors,arguments[i-2]));
    var value=cppInvokerFunc.apply(null,[cppTargetFunc].concat(wired));
    if(stack)runDestructors(destructors);
    else for(var i=first;i<count;i++)if(argTypes[i].destructorFunction!==null)argTypes[i].destructorFunction(wired[i-first]);
    if(argTypes[0].name!=="void")return argTypes[0].fromWireType(value);
  });
}
''')
worker = replace_function(worker, '__emval_get_method_caller', '__emval_incref', '''
function __emval_get_method_caller(argCount,argTypes){
  var types=__emval_lookupTypes(argCount,argTypes),retType=types[0];
  return __emval_addMethodCaller(function(handle,name,destructors,args){
    var values=[],offset=0;
    for(var i=1;i<argCount;i++){values.push(types[i].readValueFromPointer(args+offset));offset+=types[i].argPackAdvance}
    var rv=handle[name].apply(handle,values);
    for(var i=1;i<argCount;i++)if(types[i].deleteObject)types[i].deleteObject(values[i-1]);
    if(!retType.isVoid)return retType.toWireType(destructors,rv);
  });
}
''')
if 'new_(Function,' in worker or 'new Function(' in worker:
    raise SystemExit('Remaining dynamic execution')
bundle = bundle[:encoded.start(1)]+base64.b64encode(worker.encode()).decode()+bundle[encoded.end(1):]
(dest/'vosk.js').write_text('/* KELO: adapted three Embind wrappers to avoid unsafe-eval. Original Apache-2.0 notices alongside. */\n'+bundle)

for source, name in [(args.engine/'COPYING','ENGINE-LICENSE.txt'),(args.engine/'NOTICE','ENGINE-NOTICE.txt'),(args.models/'models/COPYING','MODEL-LICENSE.txt')]:
    shutil.copyfile(source,dest/name)
(dest/'manifest.json').write_text(json.dumps({'version':1,'source':'https://github.com/ccoreilly/vosk-browser',
    'engineCommit':'4b8eb257503108d96819854d3984372903c2259e','modelCommit':'a4b0d0fe60359e5ea9800f810f6b6f6c1d2b03c6',
    'files':{name:{'upstreamSha256':expected,'sha256':hashlib.sha256((dest/name).read_bytes()).hexdigest(),'bytes':(dest/name).stat().st_size} for _,name,expected in files}},indent=2)+'\n')
print('Prepared local-only voice pack:', sum((dest/name).stat().st_size for _,name,_ in files), 'bytes')
