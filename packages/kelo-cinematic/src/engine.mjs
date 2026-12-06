// Pure scene controller. Each action must succeed before moving on; no clock forces a student forward.
export function createSceneSession(scenes) {
  if (!Array.isArray(scenes) || !scenes.length || scenes.some(s => !s.id || !['choice','signal','slider'].includes(s.kind))) throw new TypeError('Escenas inválidas');
  let index=0, complete=false, attempts=0;
  const snapshot=()=>({index,total:scenes.length,complete,attempts,scene:complete?null:scenes[index]});
  return {snapshot, act(value) {
    if(complete)return {passed:false,...snapshot()};
    const scene=scenes[index]; attempts++;
    const passed=scene.kind==='slider'? typeof value==='number' && value>=scene.target : value===scene.correct;
    if(passed){index++;complete=index===scenes.length;}
    return {passed,...snapshot()};
  }};
}
// Original reviewed educational content. A symbolic rule and a learning example are deliberately distinct.
export const AI_SCENES=[
  {id:'wake',kind:'signal',title:'Despierta la máquina',caption:'Una IA necesita entradas para producir una respuesta.',prompt:'Activa la señal de entrada.',options:['Encender sensor'],correct:0,feedback:'La máquina recibe datos.'},
  {id:'narrow',kind:'choice',title:'Una habilidad, no todas',caption:'Un coche autónomo está especializado en conducir.',prompt:'¿Qué tipo de IA utiliza?',options:['IA estrecha','IA general'],correct:0,feedback:'Correcto: su tarea está delimitada.'},
  {id:'general',kind:'choice',title:'El desafío de la inteligencia general',caption:'La IA general es una aspiración: adaptarse a muchas tareas intelectuales.',prompt:'¿Qué capacidad se busca?',options:['Solo detectar gatos','Aprender tareas muy distintas'],correct:1,feedback:'Exacto: no presupone conciencia.'},
  {id:'rule',kind:'choice',title:'Ejecuta una regla',caption:'Si el sensor detecta un obstáculo, el sistema activa el freno.',prompt:'El sensor detectó un obstáculo. ¿Qué haces?',options:['Acelerar','Frenar'],correct:1,feedback:'Un enfoque simbólico representa reglas explícitas.'},
  {id:'signal',kind:'slider',title:'Manipula una neurona',caption:'Ejemplo simplificado: salida = sigmoide(4 × entrada − 2).',prompt:'Sube la entrada hasta 75 % o más y observa la salida.',target:75,feedback:'Los pesos y las entradas determinan la activación.'},
  {id:'train',kind:'choice',title:'Ahora aprende de ejemplos',caption:'Una red neuronal ajusta pesos para reducir el error con datos de entrenamiento.',prompt:'¿Qué modifica el entrenamiento?',options:['Los pesos de la red','La marca del ordenador'],correct:0,feedback:'Bien: los pesos se ajustan con el aprendizaje.'},
  {id:'transfer',kind:'choice',title:'Misión final',caption:'Una IA que clasifica imágenes puede fallar con ejemplos nuevos.',prompt:'¿Qué caracteriza a la IA estrecha?',options:['Resuelve tareas específicas','Tiene todas las capacidades humanas','Nunca se equivoca'],correct:0,feedback:'Misión completada.'}
];
export const activation = value => 1/(1+Math.exp(-(4*value/100-2)));
