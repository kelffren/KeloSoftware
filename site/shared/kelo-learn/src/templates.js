// Starter exercise per type for the visual editor: each one is VALID as-is (tests check it), so an admin always
// starts from something playable and edits the texts. Keep them short and generic.
import { LESSON_SCHEMA } from './schema.js';

const T = {
  'choice': { prompt: '¿Cuál es la respuesta correcta?', options: ['Opción A', 'Opción B', 'Opción C'], answer: 0 },
  'true-false': { statement: 'Escribe una afirmación.', answer: true, reasons: ['Razón correcta', 'Razón incorrecta'], reason: 0 },
  'fill-blanks': { prompt: 'Completa la frase.', text: 'I ___ English.', blanks: [['speak']], bank: ['speak', 'speaks', 'speaking'] },
  'reconstruct': { prompt: 'Ordena las palabras.', answer: 'How are you today?', extra: ['is'] },
  'order': { prompt: 'Ordena los pasos.', items: ['Primero', 'Después', 'Al final'] },
  'match': { prompt: 'Une cada palabra con su traducción.', pairs: [['hello', 'hola'], ['thanks', 'gracias'], ['bye', 'adiós']] },
  'flashcard': { front: 'Good morning', back: 'Buenos días', say: 'Good morning' },
  'listen-select': { say: 'Good morning', options: ['Buenos días', 'Buenas noches'], answer: 0 },
  'dictation': { say: 'Nice to meet you' },
  'decision': { situation: 'Describe la situación.', prompt: '¿Qué haces?', choices: [{ text: 'La mejor reacción', quality: 'best', consequence: 'Lo que pasa si eliges esto.' }, { text: 'Una reacción floja', quality: 'bad', consequence: 'Lo que pasa si eliges esto.' }] },
  'chat-sim': { prompt: 'Responde los mensajes.', contact: { name: 'Contacto', status: 'en línea' }, turns: [
    { them: 'Hola, ¿qué tal?', replies: [{ text: 'Respuesta buena', quality: 'best', reply: 'Reacción a la buena' }, { text: 'Respuesta mala', quality: 'bad', reply: 'Reacción a la mala' }] },
    { them: 'Segundo mensaje', replies: [{ text: 'Respuesta buena', quality: 'best', reply: 'Reacción' }, { text: 'Respuesta mala', quality: 'bad', reply: 'Reacción' }] }] },
  'call-sim': { prompt: 'Responde la llamada.', contact: { name: 'Contacto', status: 'Llamada' }, turns: [
    { say: 'Hello, how can I help you?', task: 'Pide información', accept: [['information']], model: 'I would like some information, please.' },
    { say: 'Sure. What is your name?', task: 'Di tu nombre', accept: [['my name is']], model: 'My name is Ana.' }] },
  'service-sim': { prompt: 'Sube la satisfacción del cliente.', contact: { name: 'Cliente', status: 'Pedido' }, meters: [{ id: 'sat', label: 'Satisfacción', start: 30, target: 70, better: 'up', unit: ' %' }], turns: [
    { them: 'Tengo un problema.', replies: [{ text: 'Lo siento, lo reviso ahora mismo.', quality: 'best', reply: 'Gracias.', effects: { sat: 25 } }, { text: 'No es mi problema.', quality: 'bad', reply: 'Vaya…', effects: { sat: -20 } }] },
    { them: '¿Cuándo estará?', replies: [{ text: 'Hoy antes de las 5.', quality: 'best', reply: 'Perfecto.', effects: { sat: 20 } }, { text: 'No sé.', quality: 'bad', reply: 'Mal.', effects: { sat: -10 } }] }] },
  'negotiation-sim': { prompt: 'Baja el precio sin romper la relación.', contact: { name: 'Proveedor', status: 'Negociación' }, meters: [{ id: 'price', label: 'Precio', start: 100, target: 85, better: 'down', unit: ' €', max: 150 }, { id: 'rel', label: 'Relación', start: 60, target: 50, better: 'up', unit: ' %' }], turns: [
    { them: 'El precio es 100 €.', replies: [{ text: 'Entiendo. Si compro dos, ¿lo dejas en 90?', quality: 'best', reply: 'Vale, 90.', effects: { price: -10 } }, { text: '¡Es un robo!', quality: 'bad', reply: 'Pues no.', effects: { rel: -30 } }] },
    { them: '90 es mi mejor precio.', replies: [{ text: 'Si pago hoy, ¿85?', quality: 'best', reply: 'Trato.', effects: { price: -5 } }, { text: 'Vale, 90.', quality: 'ok', reply: 'Hecho.' }] }] },
  'error-spot': { prompt: 'Toca la palabra incorrecta.', text: 'She have two brothers.', errors: [1], fix: 'She has two brothers.' },
  'explain': { prompt: 'Explica con tus palabras qué es…', concepts: [['idea uno', 'sinónimo'], ['idea dos']], min: 1, model: 'Una buena respuesta de ejemplo con la idea uno y la idea dos.' },
  'drag-drop': { prompt: 'Arrastra cada palabra a su hueco.', targets: [{ label: 'Saludo', answer: 'Hello' }, { label: 'Despedida', answer: 'Goodbye' }], chips: ['Hello', 'Goodbye', 'Please'] },
  'classify': { prompt: 'Clasifica cada frase.', categories: ['Formal', 'Informal'], items: [{ text: 'Good morning, sir.', category: 0 }, { text: 'Hey, what\'s up?', category: 1 }, { text: 'See ya!', category: 1 }] },
  'hotspot': { prompt: 'Toca el motor.', image: 'media/car-parts.webp', alt: 'Coche visto de lado con el capó abierto', zones: [{ id: 'engine', label: 'engine', x: 33, y: 46, w: 21, h: 18 }, { id: 'wheel', label: 'wheel', x: 14, y: 54, w: 16, h: 19 }], answer: 'engine' },
  'shadowing': { say: 'Nice to meet you.', tip: 'Une las palabras: «nais-tu-mí-chu».' },
  'minimal-pairs': { rounds: [{ a: 'ship', b: 'sheep', play: 'a' }, { a: 'live', b: 'leave', play: 'b' }] },
  'speed-listening': { say: 'Nice to meet you.', rate: 1.3, options: ['Encantado de conocerte', 'Hasta luego'], answer: 0 },
  'mission': { briefing: 'Tu misión: describe el objetivo.', contact: { name: 'Contacto', status: 'Misión' }, turns: [
    { objective: 'Saluda', them: 'Hola.', replies: [{ text: 'Hola, ¿qué tal?', quality: 'best', reply: 'Bien.' }, { text: '…', quality: 'bad', reply: '¿Hola?' }] },
    { objective: 'Pide algo', them: '¿Qué necesitas?', replies: [{ text: 'Un café, por favor.', quality: 'best', reply: 'Claro.' }, { text: 'Café.', quality: 'ok', reply: 'Vale.' }] }] },
  'timed-answer': { prompt: 'Rápido: te dicen «Thank you!» ¿Qué respondes?', seconds: 5, options: ["You're welcome!", 'Me too!', 'Bye!'], answer: 0 },
  'translate': { source: '¿Me pones un café?', answer: 'Can I get a coffee?', extra: ['want'] },
  'build-dialogue': { prompt: 'Ordena la conversación.', lines: [{ who: 'Danny', text: 'Hi! How are you?' }, { who: 'Tú', text: "I'm good, thanks. And you?" }, { who: 'Danny', text: 'Great!' }] },
  'listen-answer': { say: 'How are you?', options: ["I'm good, thanks.", "I'm from Mexico."], answer: 0, speak: true },
  'picture-word': { word: 'coffee', pictures: [{ emoji: '☕', label: 'coffee' }, { emoji: '🥪', label: 'sandwich' }, { emoji: '💧', label: 'water' }], answer: 0 },
  'sentence-transform': { base: 'I want a coffee.', instruction: 'Pídelo con educación (Can I get…?)', answer: 'Can I get a coffee?', extra: ['want'] },
  'recall': { prompt: '¿Cómo se dice «gracias»?', answers: ['thank you', 'thanks'] },
  'spot-difference': { prompt: '¿Qué cambió en la escena 2?', left: ['☕', '🥪', '💧', '🧾'], right: ['☕', '🍩', '💧', '🧾'] },
  'label-diagram': { prompt: 'Pon cada palabra en su sitio.', image: 'media/car-parts.webp', alt: 'Coche visto de lado con el capó abierto', zones: [{ id: 'engine', label: 'engine', x: 33, y: 45, w: 21, h: 19 }, { id: 'wheel', label: 'wheel', x: 75, y: 55, w: 15, h: 17 }], extra: ['mirror'] },
  'slider': { prompt: 'Pagas con 20 $. Son 15,50 $. ¿Cuánto cambio?', min: 0, max: 10, step: 0.5, answer: 4.5, unit: ' $' },
  'concept-map': { prompt: 'Completa el mapa.', center: 'Pagar', branches: [{ label: 'Con', answer: 'cash' }, { label: 'Te dan', answer: 'change' }], chips: ['cash', 'change', 'menu'] },
  'chart-read': { prompt: '¿Qué cuesta más?', unit: ' $', data: [{ label: 'coffee', value: 2.5 }, { label: 'sandwich', value: 7 }], options: ['coffee', 'sandwich'], answer: 1 },
  'word-puzzle': { clue: 'recibo', answer: 'receipt' },
  'cinematic-scene': { place: 'Tu tienda en el Bronx', narration: 'Entra una clienta.', dialogue: { who: 'Mrs. Johnson', en: 'Hello!', es: '¡Hola!' }, prompt: '¿Cómo respondes?', seconds: 6, options: ['Hello! Welcome in.', 'What do you want?'], meanings: ['¡Hola! Bienvenida.', '¿Qué quieres?'], consequences: ['Sonríe.', 'Se frena en la puerta.'], answer: 0, phrase: { en: 'Welcome in.', es: 'Bienvenida.' } },
  "fact-check": {"source": "Coffee 2.50\nTOTAL 2.50", "claims": [{"text": "The coffee is two fifty.", "ok": true}, {"text": "The total is five.", "ok": false}]},
  "incomplete-case": {"case": "Describe el caso.", "ask": {"prompt": "¿Qué preguntas?", "options": ["La buena", "Otra"], "answer": 0}, "info": "La respuesta.", "decide": {"prompt": "¿Qué haces?", "options": ["Mal", "Bien"], "answer": 1}},
  "defend": {"situation": "Describe la situación.", "choices": ["Opción buena", "Opción mala"], "answer": 0, "reasons": ["Buen argumento", "Mal argumento"], "reason": 0},
  "teach-bot": {"topic": "el tema", "lines": [{"says": "Nice to meet you.", "ok": true}, {"says": "How many is it?", "ok": false, "fix": {"options": ["How much is it?", "How many it is?"], "answer": 0}}]},
  "transfer": {"learned": {"text": "Can I get a coffee?", "es": "¿Me das un café?"}, "situation": "Ahora pides agua.", "answer": "Can I get a water?", "extra": ["want"]},
  "cumulative": {"items": [{"prompt": "Pregunta 1", "options": ["Bien", "Mal"], "answer": 0}, {"prompt": "Pregunta 2", "options": ["Mal", "Bien"], "answer": 1}, {"prompt": "Pregunta 3", "options": ["Bien", "Mal"], "answer": 0}]},
  "adaptive-exam": {"length": 3, "pool": [{"level": 1, "prompt": "Fácil", "options": ["Bien", "Mal"], "answer": 0}, {"level": 2, "prompt": "Media", "options": ["Bien", "Mal"], "answer": 0}, {"level": 3, "prompt": "Difícil", "options": ["Bien", "Mal"], "answer": 0}, {"level": 3, "prompt": "Difícil 2", "options": ["Mal", "Bien"], "answer": 1}]},
  "mastery-mission": {"briefing": "Tu misión final.", "skills": ["saludar", "pagar"], "contact": {"name": "Cliente", "status": "Misión"}, "meters": [{"id": "ok", "label": "Cliente", "start": 40, "target": 70, "better": "up", "unit": "%"}], "turns": [{"objective": "Saluda 1", "them": "Hi!", "replies": [{"text": "Hi! How can I help?", "quality": "best", "reply": "Great.", "effects": {"ok": 10}}, {"text": "What?", "quality": "bad", "reply": "Hmm.", "effects": {"ok": -10}}]}, {"objective": "Saluda 2", "them": "Hi!", "replies": [{"text": "Hi! How can I help?", "quality": "best", "reply": "Great.", "effects": {"ok": 10}}, {"text": "What?", "quality": "bad", "reply": "Hmm.", "effects": {"ok": -10}}]}, {"objective": "Saluda 3", "them": "Hi!", "replies": [{"text": "Hi! How can I help?", "quality": "best", "reply": "Great.", "effects": {"ok": 10}}, {"text": "What?", "quality": "bad", "reply": "Hmm.", "effects": {"ok": -10}}]}, {"objective": "Saluda 4", "them": "Hi!", "replies": [{"text": "Hi! How can I help?", "quality": "best", "reply": "Great.", "effects": {"ok": 10}}, {"text": "What?", "quality": "bad", "reply": "Hmm.", "effects": {"ok": -10}}]}]},
  "pro-sim": {"role": "Encargado/a", "contact": {"name": "Jefe", "status": "Turno"}, "meters": [{"id": "cli", "label": "Cliente", "start": 50, "target": 60, "better": "up", "unit": "%"}, {"id": "caja", "label": "Caja", "start": 50, "target": 60, "better": "up", "unit": "%"}], "turns": [{"phase": "Recibir", "them": "Hi!", "replies": [{"text": "Hi! How can I help?", "quality": "best", "reply": "Thanks.", "effects": {"cli": 10}}, {"text": "What?", "quality": "bad", "reply": "Hmm.", "effects": {"cli": -10}}]}, {"phase": "Cobrar", "them": "How much?", "replies": [{"text": "It's two fifty.", "quality": "best", "reply": "Here.", "effects": {"caja": 10}}, {"text": "Money.", "quality": "bad", "reply": "Hmm.", "effects": {"caja": -10}}]}]},
  'process-cards': { prompt: 'Ordena los pasos.', steps: ['Saluda', 'Pide', 'Paga'], extra: ['Corre'] },
  'problem-solve': { situation: 'Describe el problema.', stages: [{ prompt: '¿Qué haces primero?', options: ['Bien', 'Mal'], answer: 0 }, { prompt: '¿Y después?', options: ['Mal', 'Bien'], answer: 1 }] },
  'interview-sim': { role: 'Puesto', contact: { name: 'Entrevistador', status: 'Entrevista' }, meters: [{ id: 'imp', label: 'Impresión', start: 40, target: 60, better: 'up', unit: '%' }], turns: [
    { them: 'Tell me about yourself.', replies: [{ text: "I'm Ana, I live in the Bronx.", quality: 'best', reply: 'Nice.', effects: { imp: 20 } }, { text: 'No.', quality: 'bad', reply: 'Okay…', effects: { imp: -10 } }] },
    { them: 'Can you start Monday?', replies: [{ text: 'Yes, I can.', quality: 'best', reply: 'Great.', effects: { imp: 10 } }, { text: 'Maybe.', quality: 'ok', reply: 'Hmm.' }] }] },
  'budget-sim': { prompt: 'Tienes 10 $. Compra lo necesario.', budget: 10, unit: ' $', items: [{ label: 'coffee', price: 2.5, need: true }, { label: 'sandwich', price: 7, need: true }, { label: 'juice', price: 3.5 }] },
  'lab-sim': { goal: 'Pregunta cuánto cuesta', slots: [{ label: 'Pregunta', options: ['How much', 'Where'] }, { label: 'Verbo', options: ['is', 'are'] }, { label: 'Cosa', options: ['it?', 'you?'] }], answer: [0, 0, 0] },
  'pronounce': { say: 'receipt', options: ['ri-SIT', 're-SEIPT'], answer: 0 },
  'voice-answer': { say: "What's your name?", task: 'Di tu nombre', accept: [['my name'], ["i'm"]], model: 'My name is Ana.' },
  'intonation': { items: [{ text: 'Is it far?', tone: 'up' }, { text: "Where's the bank?", tone: 'down' }] },
  'free-chat': { contact: { name: 'Rosa', status: 'en línea' }, min: 1, turns: [{ them: 'Hi! How are you?', accept: [['good'], ['fine'], ['great']], model: "I'm good, thanks!" }, { them: 'See you later?', accept: [['see you'], ['yes']], model: 'Yes, see you!' }] },
};

/** A fresh, valid exercise of `type` with a unique id (`<type>-<n>`). */
export function exerciseTemplate(type, existingIds = []) {
  if (!T[type]) throw Error('Sin plantilla para ' + type);
  let n = 1; while (existingIds.includes(type + '-' + n)) n++;
  return { id: type + '-' + n, type, ...structuredClone(T[type]), explain: 'Explica aquí por qué es la respuesta correcta.' };
}
export const templateTypes = () => Object.keys(T);
/** Registers a starter for a type added later (engines outside this package). */
export function addTemplate(type, data) { T[type] = data; }

export function blankLesson(id = 'nueva-leccion') {
  return { schema: LESSON_SCHEMA, id, course: 'KELO English', section: 'Borrador', title: 'Nueva lección', goal: 'Qué podrá hacer el estudiante al terminar.', lang: 'en-US', minutes: 5, hearts: 5, exercises: [exerciseTemplate('choice')] };
}
