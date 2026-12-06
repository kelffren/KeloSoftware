// Stateless adapters reuse exactly the same core as the mobile lab.
import {startSession,advance,report} from './engine.mjs';
export async function start({scenario,mode,personality}){return startSession(scenario,{mode,personality})}
export async function turn({state,text,elapsedMs}){return advance(state,text,elapsedMs)}
export async function assess({state}){return report(state)}
