// Evergreen manifests exposing the pure KELO Call core to any local consumer.
import {defineCapability} from '../../packages/kelo-core/src/index.js';
const obj={type:'object'},str={type:'string'};
const common={category:'education',version:'1.0.0',dependencies:[],permissions:[],
  cost:{tier:'free'},resources:{timeoutMs:2000},status:'beta',
  entry:'site/academy/conversation/capability.mjs',tests:['tests/conversation-engine.test.mjs'],
  compat:{platforms:['browser','node'],core:'^0.1'},effects:'none',idempotent:true};
export const CONVERSATION_CAPABILITIES=[
  defineCapability({...common,id:'academy.conversation.start',name:'Iniciar simulación',
    description:'Crea una sesión local de conversación educativa sin llamadas a modelos ni servicios externos.',
    input:{type:'object',required:['scenario'],properties:{scenario:str,mode:str,personality:str}},
    output:obj,load:()=>import('../../site/academy/conversation/capability.mjs').then(x=>x.start)}),
  defineCapability({...common,id:'academy.conversation.turn',name:'Interpretar turno',
    description:'Interpreta una frase con reglas contextuales y devuelve el nuevo estado y respuesta local.',
    input:{type:'object',required:['state','text'],properties:{state:obj,text:str,elapsedMs:{type:'number'}}},
    output:obj,load:()=>import('../../site/academy/conversation/capability.mjs').then(x=>x.turn)}),
  defineCapability({...common,id:'academy.conversation.report',name:'Informe de conversación',
    description:'Calcula objetivos completados y ayudas; no certifica pronunciación ni nivel de idioma.',
    input:{type:'object',required:['state'],properties:{state:obj}},output:obj,
    load:()=>import('../../site/academy/conversation/capability.mjs').then(x=>x.assess)})
];
