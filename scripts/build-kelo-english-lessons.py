#!/usr/bin/env python3
"""Genera lecciones jugables de KELO English (kelo-learn/lesson@1, pace "rapid") a partir del mapa del curso.

Fuente: content/kelo-english/curriculum.json (capítulo: título, situación, frases núcleo, vocabulario,
gramática, pronunciación, tarea de habla, simulación) + las traducciones y distractores escritos a mano
en CHAPTERS (abajo). Salida: site/academy/learn/lessons/en-cap-NN.json y el índice.

Una lección por capítulo, en micro-pasos de ~3 s que terminan en UNA acción (regla t64u), siguiendo los
6 papeles del mapa: primera victoria → escucha → palabras → frase → oído y boca → simulación, con turnos de
habla en voz alta (shadowing) repartidos.

Capítulos 1–10 (el 10 es el JEFE de la unidad 1: 3 vidas y certificado al dominarlo; el 6 estrena los motores de habla: picture-word, listen-answer, translate,
sentence-transform, build-dialogue y timed-answer).

Uso:  python3 scripts/build-kelo-english-lessons.py           (escribe)
      python3 scripts/build-kelo-english-lessons.py --check   (falla si los JSON no coinciden)
Después: node scripts/visual/collect-speech.mjs && python3 scripts/visual/generate-speech.py
"""
import json, sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
CURRICULUM = ROOT / 'content/kelo-english/curriculum.json'
OUT = ROOT / 'site/academy/learn/lessons'

# Teléfono de ejemplo leído cifra a cifra (así lo dice un nativo y así suena el audio gTTS).
PHONE = 'seven one eight, five five five, zero one four two'
SAY = {"It's 718-555-0142.": "It's " + PHONE + '.'}

def rot(options, answer_text, k):
    """Coloca la respuesta en la posición k % n (variedad sin azar) y devuelve (opciones, índice)."""
    rest = [o for o in options if o != answer_text]
    i = k % (len(rest) + 1)
    return rest[:i] + [answer_text] + rest[i:], i

def reply(text, quality, answer):
    return {'text': text, 'quality': quality, 'reply': answer}

CHAPTERS = {
  1: {
    'es': {"Hi! I'm Ana.": '¡Hola! Soy Ana.', 'Nice to meet you.': 'Encantado de conocerte.', "What's your name?": '¿Cómo te llamas?', 'My name is Luis.': 'Me llamo Luis.', 'Bye, see you!': '¡Adiós, nos vemos!'},
    'wrong': ['¿Dónde vives?', 'Buenas noches.', '¿Cuántos años tienes?'],
    'pairs': [['hi', 'hola'], ['name', 'nombre'], ['nice', 'agradable'], ['bye', 'adiós']],
    'fill': {'text': '___ Ana.', 'blanks': [["I'm"]], 'bank': ["I'm", 'I', 'Am'], 'explain': "I'm = I am («yo soy»). En inglés el «yo» (I) nunca se omite."},
    'build': 'My name is Luis.',
    'sounds': {'tip': 'La h de hi/hello es aire suave, como al empañar un cristal. No es jota.', 'rounds': [{'a': 'hi', 'b': 'I', 'play': 'a'}, {'a': 'hold', 'b': 'old', 'play': 'b'}, {'a': 'hear', 'b': 'ear', 'play': 'a'}]},
    'react': ('Rosa te dice: «Hi! I\'m Rosa.» ¿Qué respondes?', ["Hi Rosa! Nice to meet you.", 'Bye, see you!', "What's your number?"], 'Al conocer a alguien: saludo + «Nice to meet you».'),
    'sim': {'type': 'chat-sim', 'contact': {'name': 'Rosa', 'status': 'Vecina · escalera'}, 'turns': [
      {'them': "Hi! I'm Rosa. What's your name?", 'say': "Hi! I'm Rosa. What's your name?", 'replies': [reply("Hi Rosa! My name is Luis.", 'best', 'Nice to meet you, Luis!'), reply('Luis.', 'ok', 'Oh… okay, Luis.'), reply('Bye!', 'bad', 'Oh! Bye…')]},
      {'them': 'Nice to meet you!', 'say': 'Nice to meet you!', 'replies': [reply('Nice to meet you too!', 'best', 'Welcome to the building!'), reply('What?', 'bad', 'Never mind…')]},
      {'them': 'See you later!', 'say': 'See you later!', 'replies': [reply('Bye, see you!', 'best', 'Bye!'), reply('Hello!', 'bad', '…Hello?')]}]},
    'speak': "Hi! I'm Luis. Nice to meet you.",
  },
  2: {
    'es': {'Where are you from?': '¿De dónde eres?', "I'm from Mexico.": 'Soy de México.', 'I live in the Bronx.': 'Vivo en el Bronx.', 'Me too!': '¡Yo también!', 'Really? Cool.': '¿En serio? Genial.'},
    'wrong': ['¿Cómo te llamas?', 'Vivo en México.', 'Nos vemos mañana.'],
    'pairs': [['where', 'dónde'], ['live', 'vivir'], ['city', 'ciudad'], ['country', 'país']],
    'fill': {'text': 'You ___ from Mexico.', 'blanks': [['are']], 'bank': ['are', 'is', 'am'], 'explain': 'Verbo be: I am · you are · he/she is.'},
    'build': 'I live in the Bronx.',
    'sounds': {'tip': 'th de the/three: la punta de la lengua entre los dientes y sopla.', 'rounds': [{'a': 'three', 'b': 'tree', 'play': 'a'}, {'a': 'think', 'b': 'sink', 'play': 'a'}, {'a': 'thank', 'b': 'tank', 'play': 'b'}]},
    'react': ('Danny te pregunta: «Where are you from?» ¿Qué respondes?', ["I'm from Mexico.", 'I live in.', 'My name is Mexico.'], '«I\'m from + país» = soy de…'),
    'sim': {'type': 'chat-sim', 'contact': {'name': 'Danny', 'status': 'Tienda de la esquina'}, 'turns': [
      {'them': 'Hey! Where are you from?', 'say': 'Hey! Where are you from?', 'replies': [reply("I'm from Mexico. And you?", 'best', "I'm from the Dominican Republic!"), reply('Mexico is big.', 'ok', 'Yeah… it is.'), reply('I am Luis.', 'bad', 'Cool, but where are you from?')]},
      {'them': 'Where do you live?', 'say': 'Where do you live?', 'replies': [reply('I live in the Bronx.', 'best', 'Me too!'), reply('I from Bronx.', 'bad', 'Sorry?')]},
      {'them': 'Me too! I live on 3rd Avenue.', 'say': 'Me too! I live on third Avenue.', 'replies': [reply('Really? Cool.', 'best', "See you at the store!"), reply('Bye.', 'bad', 'Oh… okay.')]}]},
    'speak': "I'm from Mexico and I live in the Bronx.",
  },
  3: {
    'es': {"What's your number?": '¿Cuál es tu número?', "It's 718-555-0142.": 'Es el 718-555-0142.', 'Can you repeat that?': '¿Puedes repetirlo?', 'Sorry, one more time.': 'Perdona, una vez más.', 'Got it, thanks.': 'Entendido, gracias.'},
    'wrong': ['¿Cuántos años tienes?', 'Llámame mañana.', 'No tengo teléfono.'],
    'pairs': [['number', 'número'], ['phone', 'teléfono'], ['repeat', 'repetir'], ['sorry', 'perdón']],
    'fill': {'text': '___ you repeat that?', 'blanks': [['Can']], 'bank': ['Can', 'Are', 'Is'], 'explain': '«Can you…?» = ¿puedes…? Es la forma cortés de pedir algo.'},
    'build': 'Can you repeat that?',
    'sounds': {'tip': 'thirTEEN lleva fuerza al final; THIRty al principio.', 'rounds': [{'a': 'thirteen', 'b': 'thirty', 'play': 'a'}, {'a': 'fourteen', 'b': 'forty', 'play': 'b'}, {'a': 'fifteen', 'b': 'fifty', 'play': 'a'}]},
    'react': ('Danny dice su número muy rápido. ¿Qué dices?', ['Sorry, one more time.', 'Got it, thanks.', 'Nice to meet you.'], 'Pedir que repitan es normal y educado: «Sorry, one more time».'),
    'sim': {'type': 'call-sim', 'contact': {'name': 'Danny', 'status': 'Llamada'}, 'turns': [
      {'say': "What's your number?", 'task': 'Dile tu número', 'accept': [["it's", 'seven'], ['my number', 'seven']], 'model': "It's " + PHONE + '.'},
      {'say': 'Sorry, can you repeat that?', 'task': 'Repítelo', 'accept': [['seven', 'two']], 'model': 'Sure. ' + PHONE + '.'},
      {'say': 'Got it, thanks!', 'task': 'Despídete', 'accept': [['bye'], ['see you'], ['thank']], 'model': 'Thanks, bye!'}]},
    'speak': 'My number is ' + PHONE + '.',
  },
  4: {
    'es': {'How do you spell that?': '¿Cómo se escribe?', "It's R-A-M-I-R-E-Z.": 'Es R-A-M-I-R-E-Z.', 'Last name?': '¿Apellido?', 'First name, please.': 'El nombre, por favor.', 'Is that with a Z?': '¿Es con Z?'},
    'wrong': ['¿Cuál es tu número?', '¿De dónde eres?', 'Más despacio, por favor.'],
    'pairs': [['spell', 'deletrear'], ['last', 'último'], ['first', 'primero'], ['letter', 'letra']],
    'fill': {'text': 'How do you ___ that?', 'blanks': [['spell']], 'bank': ['spell', 'say', 'name'], 'explain': '«How do you spell…?» = ¿cómo se escribe…? En EE. UU. te lo preguntarán siempre.'},
    'build': 'How do you spell that?',
    'sounds': {'tip': 'En inglés: A suena «ei», E suena «i», I suena «ai».', 'rounds': [{'a': 'the letter A', 'b': 'the letter E', 'play': 'b'}, {'a': 'the letter I', 'b': 'the letter E', 'play': 'a'}, {'a': 'the letter G', 'b': 'the letter J', 'play': 'a'}]},
    'react': ('No sabes si el apellido es con S o con Z. ¿Qué preguntas?', ['Is that with a Z?', 'Last name?', 'Got it, thanks.'], '«Is that with a Z?» = ¿es con Z?'),
    'sim': {'type': 'call-sim', 'contact': {'name': 'Clínica del barrio', 'status': 'Recepción'}, 'turns': [
      {'say': "What's your last name?", 'task': 'Di tu apellido', 'accept': [['last name'], ["it's"]], 'model': 'My last name is Ramirez.'},
      {'say': 'How do you spell that?', 'task': 'Deletréalo', 'accept': [['r', 'm', 'z']], 'model': "It's R, A, M, I, R, E, Z."},
      {'say': 'First name, please.', 'task': 'Di tu nombre', 'accept': [['first name'], ["it's"]], 'model': 'My first name is Luis.'}]},
    'speak': 'My last name is Ramirez. R, A, M, I, R, E, Z.',
  },
  5: {
    'es': {"Hi! I'm Ana.": '¡Hola! Soy Ana.', "I'm from Mexico.": 'Soy de México.', 'Can you repeat that?': '¿Puedes repetirlo?', 'How do you spell that?': '¿Cómo se escribe?', 'I live in the Bronx.': 'Vivo en el Bronx.'},
    'listen': ["I'm from Mexico.", 'How do you spell that?', 'Can you repeat that?', 'I live in the Bronx.'],
    'wrong': ['¿Cómo te llamas?', 'Nos vemos mañana.', 'Soy de Colombia.'],
    'pairs': [['name', 'nombre'], ['live', 'vivir'], ['number', 'número'], ['spell', 'deletrear']],
    'fill': {'text': 'She ___ from Mexico.', 'blanks': [['is']], 'bank': ['is', 'are', 'am'], 'explain': 'Repaso de be: I am · you are · he/she is.'},
    'build': "Hi! I'm Ana.",
    'sounds': {'tip': 'Mezcla: h suave, th con la lengua, acento de thirteen/thirty.', 'rounds': [{'a': 'hi', 'b': 'I', 'play': 'a'}, {'a': 'three', 'b': 'tree', 'play': 'b'}, {'a': 'thirteen', 'b': 'thirty', 'play': 'b'}, {'a': 'the letter A', 'b': 'the letter I', 'play': 'a'}]},
    'react': ('Un vecino te dice: «Sorry, what\'s your name again?» ¿Qué respondes?', ["I'm Luis. L-U-I-S.", "I'm from Mexico.", 'Got it, thanks.'], 'Si no lo entendieron, repite y deletrea: es lo que hace un nativo.'),
    'error': {'text': 'She are from Mexico.', 'errors': [1], 'fix': 'She is from Mexico.', 'explain': 'Con he/she/it se usa is: she is from Mexico.'},
    'sim': {'type': 'mission', 'briefing': 'Mini-jefe: en la reunión de vecinos de Rosa preséntate a tres vecinos sin ayuda: nombre, origen y número.', 'contact': {'name': 'Reunión de vecinos', 'status': 'Sala del edificio'}, 'turns': [
      {'objective': 'Preséntate a Mr. Diaz', 'them': "Hello! I'm Mr. Diaz, from apartment 2B.", 'replies': [reply("Hi! I'm Luis. Nice to meet you.", 'best', 'Nice to meet you, Luis!'), reply('Apartment.', 'bad', 'Sorry?')]},
      {'objective': 'Dile a Grace de dónde eres', 'them': 'Hi Luis, I\'m Grace. Where are you from?', 'replies': [reply("I'm from Mexico. I live in 4C.", 'best', 'Welcome, neighbor!'), reply('I live from Mexico.', 'ok', 'Oh, from Mexico? Welcome!'), reply('Yes.', 'bad', 'Hmm… okay.')]},
      {'objective': 'Dale tu número a Kevin y deletrea tu nombre', 'them': "I'm Kevin. Can I have your number for the building chat?", 'replies': [reply("Sure. It's " + PHONE + ". I'm Luis, L-U-I-S.", 'best', 'Got it, thanks, Luis!'), reply('No number.', 'bad', 'Oh… okay.')]}],
      'outcome': {'win': '¡Mini-jefe superado! Ya te presentas completo en inglés.', 'lose': 'Casi: repasa la presentación completa y vuelve a la reunión.'}},
    'speak': "Hi, I'm Luis. I'm from Mexico. My number is " + PHONE + '.',
  },
  6: {
    'es': {'Can I get a coffee?': '¿Me pones un café?', 'A bacon egg and cheese, please.': 'Un sándwich de bacon, huevo y queso, por favor.', 'For here or to go?': '¿Para tomar aquí o para llevar?', 'To go, please.': 'Para llevar, por favor.', "That's it, thanks.": 'Eso es todo, gracias.'},
    'listen': ['A bacon egg and cheese, please.', 'For here or to go?', "That's it, thanks."],
    'wrong': ['¿Cuánto cuesta?', '¿Tienes agua?', 'Quiero un té.'],
    'pairs': [['coffee', 'café'], ['water', 'agua'], ['small', 'pequeño'], ['large', 'grande']],
    'fill': {'text': '___ I get a coffee?', 'blanks': [['Can']], 'bank': ['Can', 'Do', 'Am'], 'explain': '«Can I get…?» es la forma natural de pedir en una tienda o cafetería de EE. UU.'},
    'build': 'To go, please.',
    'sounds': {'tip': 'it es corta y relajada; eat es larga: «iit».', 'rounds': [{'a': 'it', 'b': 'eat', 'play': 'b'}, {'a': 'live', 'b': 'leave', 'play': 'a'}, {'a': 'fill', 'b': 'feel', 'play': 'b'}]},
    'react': ('El cajero te pregunta: «Anything else?» y ya terminaste. ¿Qué dices?', ["That's it, thanks.", 'For here or to go?', 'Can I get a coffee?'], '«That\'s it, thanks» = eso es todo, gracias.'),
    'more': [
      {'type': 'picture-word', 'scene': 'PALABRAS', 'title': 'Toca la imagen', 'word': 'coffee', 'pictures': [{'emoji': '🥪', 'label': 'sandwich'}, {'emoji': '☕', 'label': 'coffee'}, {'emoji': '💧', 'label': 'water'}, {'emoji': '🍳', 'label': 'egg'}], 'answer': 1, 'explain': 'coffee = café.'},
      {'type': 'listen-answer', 'scene': 'ESCUCHA Y RESPONDE', 'title': 'En la caja', 'say': 'For here or to go?', 'options': ['To go, please.', "I'm from Mexico.", 'Nice to meet you.'], 'answer': 0, 'speak': True, 'explain': 'A «For here or to go?» se responde «For here» (aquí) o «To go» (para llevar).'},
      {'type': 'translate', 'scene': 'TRADUCE', 'title': 'Pide tú', 'source': '¿Me pones un café?', 'answer': 'Can I get a coffee?', 'alternatives': ['Can I have a coffee?'], 'extra': ['want'], 'explain': '«¿Me pones…?» = «Can I get…?» (o «Can I have…?»). «I want» suena brusco.'},
      {'type': 'sentence-transform', 'scene': 'TRANSFORMA', 'title': 'Más educado', 'base': 'I want water.', 'instruction': 'Pídelo con educación: Can I get…?', 'answer': 'Can I get a water, please?', 'alternatives': ['Can I get a water?', 'Can I get water, please?'], 'extra': ['want'], 'explain': '«I want…» es correcto pero seco; «Can I get…, please?» es lo que dice un nativo.'},
      {'type': 'build-dialogue', 'scene': 'DIÁLOGO', 'title': 'En la bodega', 'prompt': 'Toca las líneas en el orden de la conversación.', 'lines': [{'who': 'Cajero', 'text': "Hey, what can I get you?"}, {'who': 'Tú', 'text': 'Can I get a coffee?'}, {'who': 'Cajero', 'text': 'For here or to go?'}, {'who': 'Tú', 'text': 'To go, please.'}], 'explain': 'Pedir en la bodega: saludo → pides → ¿aquí o para llevar? → respondes.'},
      {'type': 'timed-answer', 'scene': 'CONTRARRELOJ', 'title': 'Como en la fila', 'prompt': 'El cajero: «Anything else?» Ya terminaste. ¡Rápido!', 'say': 'Anything else?', 'seconds': 5, 'options': ["That's it, thanks.", 'Can I get a coffee?', 'For here.'], 'answer': 0, 'explain': 'En la fila de la bodega se responde en 2 segundos: «That\'s it, thanks».'},
    ],
    'sim': {'type': 'service-sim', 'contact': {'name': 'Bodega de la esquina', 'status': 'Cajero · hay fila'}, 'meters': [{'id': 'fila', 'label': 'Paciencia de la fila', 'start': 60, 'target': 60, 'better': 'up', 'unit': ' %'}], 'turns': [
      {'them': 'Next! What can I get you?', 'say': 'Next! What can I get you?', 'replies': [reply('Can I get a coffee and a bacon egg and cheese?', 'best', 'Sure thing.', ) | {'effects': {'fila': 15}}, reply('Ehh… coffee… sandwich…', 'ok', 'Okay… which sandwich?') | {'effects': {'fila': -10}}, reply('I want food.', 'bad', 'Uh… what food?') | {'effects': {'fila': -20}}]},
      {'them': 'For here or to go?', 'say': 'For here or to go?', 'replies': [reply('To go, please.', 'best', 'Got it.') | {'effects': {'fila': 10}}, reply('Yes.', 'bad', 'Yes… what?') | {'effects': {'fila': -15}}]},
      {'them': 'Anything else?', 'say': 'Anything else?', 'replies': [reply("That's it, thanks.", 'best', "That's seven fifty.") | {'effects': {'fila': 10}}, reply('Mmm… let me think…', 'ok', '(la fila suspira)') | {'effects': {'fila': -15}}]}],
      'outcome': {'win': 'Desayuno pedido en 10 segundos. La fila ni se enteró.', 'lose': 'La fila se impacientó: repasa las tres frases y vuelve.'}},
    'speak': "Can I get a coffee and a bacon egg and cheese? To go, please. That's it, thanks.",
  },
  7: {
    'listen': ["It's three fifty.", 'Cash is fine.', "Here's your change."],
    'es': {'How much is it?': '¿Cuánto cuesta?', "It's three fifty.": 'Son tres cincuenta.', 'Do you take cards?': '¿Aceptan tarjeta?', 'Cash is fine.': 'Efectivo está bien.', "Here's your change.": 'Aquí tiene su cambio.'},
    'wrong': ['¿Dónde está la caja?', 'Son trece dólares.', 'No tengo dinero.'],
    'pairs': [['cash', 'efectivo'], ['change', 'cambio'], ['price', 'precio'], ['receipt', 'recibo']],
    'fill': {'text': 'How much is ___ coffee?', 'blanks': [['this']], 'bank': ['this', 'these', 'it'], 'explain': 'this = esto/este (cerca), that = eso/ese (lejos). «How much is this?» señalando el producto.'},
    'build': 'Do you take cards?',
    'sounds': {'tip': 'fifTEEN (15) carga la fuerza al final; FIFty (50) al principio. Un error aquí cuesta 35 dólares.', 'rounds': [{'a': 'fifteen', 'b': 'fifty', 'play': 'b'}, {'a': 'thirteen', 'b': 'thirty', 'play': 'a'}, {'a': 'sixteen', 'b': 'sixty', 'play': 'a'}]},
    'react': ('Pagaste con 5 dólares por algo de 3,50 y te dan 1 dólar. ¿Qué dices?', ["Sorry, I think it's a dollar fifty.", 'Cash is fine.', 'How much is it?'], 'Revisa el cambio siempre y dilo con educación: «Sorry, I think it\'s…».'),
    'more': [
      {'type': 'listen-answer', 'scene': 'ESCUCHA Y RESPONDE', 'title': 'En la caja', 'say': 'Cash or card?', 'options': ['Card, please.', "It's three fifty.", 'Nice to meet you.'], 'answer': 0, 'speak': True, 'explain': '«Cash or card?» = ¿efectivo o tarjeta? Responde con una palabra + please.'},
      {'type': 'picture-word', 'scene': 'PALABRAS', 'title': 'Toca la imagen', 'word': 'receipt', 'pictures': [{'emoji': '💵', 'label': 'cash'}, {'emoji': '💳', 'label': 'card'}, {'emoji': '🧾', 'label': 'receipt'}, {'emoji': '🪙', 'label': 'change'}], 'answer': 2, 'explain': 'receipt = recibo (la p no suena: «ri-SIIT»).'},
      {'type': 'timed-answer', 'scene': 'CONTRARRELOJ', 'title': 'Como en la fila', 'prompt': 'La cajera: «Do you need a bag?» No la necesitas. ¡Rápido!', 'say': 'Do you need a bag?', 'seconds': 5, 'options': ["No, thanks. I'm good.", 'Yes, cash.', 'Fifty, please.'], 'answer': 0, 'explain': '«No, thanks. I\'m good» = no, gracias, así está bien.'},
    ],
    'sim': {'type': 'service-sim', 'contact': {'name': 'Caja del supermercado', 'status': 'Cajera · el total no cuadra'}, 'meters': [{'id': 'dinero', 'label': 'Tu dinero bien contado', 'start': 40, 'target': 70, 'better': 'up', 'unit': ' %'}], 'turns': [
      {'them': "That's fifty dollars.", 'say': "That's fifty dollars.", 'replies': [reply('Sorry, fifteen or fifty?', 'best', 'Oh, sorry! Fifteen. One five.') | {'effects': {'dinero': 30}}, reply('Okay, here you go.', 'bad', '(pagas 35 dólares de más)') | {'effects': {'dinero': -30}}]},
      {'them': 'Cash or card?', 'say': 'Cash or card?', 'replies': [reply('Do you take cards?', 'best', 'Sure, tap here.') | {'effects': {'dinero': 10}}, reply('Money.', 'ok', 'Uh… cash?') | {'effects': {'dinero': -5}}]},
      {'them': "Here's your change and your receipt.", 'say': "Here's your change and your receipt.", 'replies': [reply('Thanks! Have a good day.', 'best', 'You too!') | {'effects': {'dinero': 5}}, reply('…', 'bad', 'Okay… next!') | {'effects': {'dinero': -5}}]}],
      'outcome': {'win': 'Detectaste el error del total y pagaste lo justo.', 'lose': 'Pagaste de más: repasa fifteen/fifty y vuelve a la caja.'}},
    'speak': "How much is it? Fifteen? Do you take cards?",
  },
  8: {
    'es': {"Excuse me, where's the subway?": 'Perdone, ¿dónde está el metro?', 'Go straight.': 'Siga recto.', 'Turn left on 149th Street.': 'Gire a la izquierda en la calle 149.', "It's next to the bank.": 'Está al lado del banco.', 'Is it far?': '¿Está lejos?'},
    'wrong': ['Gire a la derecha.', 'Está cerca de la escuela.', '¿A qué hora abre?'],
    'pairs': [['left', 'izquierda'], ['right', 'derecha'], ['near', 'cerca'], ['far', 'lejos']],
    'fill': {'text': '___ is a pharmacy on the corner.', 'blanks': [['There']], 'bank': ['There', 'It', 'Is'], 'explain': '«There is» = hay (uno). «There are» = hay (varios).'},
    'build': 'Is it far?',
    'sounds': {'tip': 'La r inglesa no vibra: la lengua no toca el paladar.', 'rounds': [{'a': 'right', 'b': 'light', 'play': 'a'}, {'a': 'read', 'b': 'lead', 'play': 'b'}, {'a': 'rock', 'b': 'lock', 'play': 'a'}]},
    'react': ('Te dicen «It\'s two blocks» y no entendiste. ¿Qué dices?', ['Sorry, can you repeat that?', 'Go straight.', "It's next to the bank."], 'Pedir que repitan es lo normal; nadie se molesta.'),
    'more': [
      {'type': 'classify', 'scene': 'ORDENA TU CABEZA', 'title': '¿Indicación o lugar?', 'prompt': 'Toca una expresión y luego su categoría.', 'categories': ['Indicación', 'Lugar'], 'items': [{'text': 'Go straight', 'category': 0}, {'text': 'the bank', 'category': 1}, {'text': 'Turn left', 'category': 0}, {'text': 'the pharmacy', 'category': 1}, {'text': 'next to', 'category': 0}], 'explain': 'Indicaciones: go straight, turn left, next to. Lugares: the bank, the pharmacy.'},
      {'type': 'build-dialogue', 'scene': 'DIÁLOGO', 'title': 'En la esquina', 'prompt': 'Toca las líneas en el orden de la conversación.', 'lines': [{'who': 'Tú', 'text': "Excuse me, where's the subway?"}, {'who': 'Señora', 'text': 'Go straight and turn left on 149th Street.'}, {'who': 'Tú', 'text': 'Is it far?'}, {'who': 'Señora', 'text': "No, it's two blocks. It's next to the bank."}], 'explain': 'Pedir direcciones: excuse me → pregunta → confirma la distancia.'},
      {'type': 'translate', 'scene': 'TRADUCE', 'title': 'Pregunta tú', 'source': 'Perdone, ¿dónde está la farmacia?', 'answer': "Excuse me, where's the pharmacy?", 'alternatives': ['Excuse me, where is the pharmacy?'], 'extra': ['what'], 'explain': '«Excuse me» abre cualquier pregunta a un desconocido.'},
    ],
    'sim': {'type': 'chat-sim', 'contact': {'name': 'Desconocido en la calle', 'status': 'Esquina de la 149'}, 'turns': [
      {'them': 'Hi, can I help you?', 'say': 'Hi, can I help you?', 'replies': [reply("Yes, please. Where's the subway?", 'best', 'Go straight two blocks.'), reply('Subway.', 'ok', 'The subway? Go straight.'), reply('No.', 'bad', 'Okay…')]},
      {'them': 'Then turn left on 149th Street.', 'say': 'Then turn left on 149th Street.', 'replies': [reply('Left on 149th. Is it far?', 'best', "No, it's five minutes."), reply('Right?', 'bad', 'No, LEFT.')]},
      {'them': "It's next to the bank.", 'say': "It's next to the bank.", 'replies': [reply('Next to the bank. Thank you so much!', 'best', "You're welcome!"), reply('Bank?', 'ok', 'Yes, the bank.')]}]},
    'speak': "Excuse me, where's the subway? Is it far?",
  },
  9: {
    'listen': ['We close at 8 p.m.', 'See you at ten.', "It's nine thirty."],
    'es': {'What time is it?': '¿Qué hora es?', "It's nine thirty.": 'Son las nueve y media.', 'What time do you open?': '¿A qué hora abren?', 'We close at 8 p.m.': 'Cerramos a las 8 de la noche.', 'See you at ten.': 'Nos vemos a las diez.'},
    'wrong': ['Son las diez y media.', '¿Dónde está la oficina?', 'Abrimos el lunes.'],
    'pairs': [['early', 'temprano'], ['late', 'tarde'], ['morning', 'mañana'], ['night', 'noche']],
    'fill': {'text': 'The interview is ___ nine.', 'blanks': [['at']], 'bank': ['at', 'in', 'on'], 'explain': 'Con la hora se usa «at»: at nine, at 9:30.'},
    'build': 'What time do you open?',
    'sounds': {'tip': 'thirty empieza con th (lengua entre los dientes), no con t.', 'rounds': [{'a': 'thirty', 'b': 'dirty', 'play': 'a'}, {'a': 'three', 'b': 'tree', 'play': 'a'}, {'a': 'thirteen', 'b': 'thirty', 'play': 'b'}]},
    'react': ('La entrevista es a las 9 y vas a llegar 10 minutos tarde. ¿Qué dices al llamar?', ["Sorry, I'm running ten minutes late.", 'See you at ten.', 'What time is it?'], 'Avisar antes de llegar tarde es lo profesional: «I\'m running X minutes late».'),
    'more': [
      {'type': 'picture-word', 'scene': 'PALABRAS', 'title': 'Toca la imagen', 'word': 'night', 'pictures': [{'emoji': '🌅', 'label': 'morning'}, {'emoji': '🌙', 'label': 'night'}, {'emoji': '☀️', 'label': 'afternoon'}, {'emoji': '⏰', 'label': 'alarm'}], 'answer': 1, 'explain': 'night = noche.'},
      {'type': 'sentence-transform', 'scene': 'TRANSFORMA', 'title': 'Hazla pregunta', 'base': 'You open at nine.', 'instruction': 'Pregunta la hora de apertura: What time…?', 'answer': 'What time do you open?', 'extra': ['are'], 'explain': 'Pregunta con hora: What time + do + you + verbo?'},
      {'type': 'timed-answer', 'scene': 'CONTRARRELOJ', 'title': 'Te paran en la calle', 'prompt': 'Alguien: «Excuse me, what time is it?» Son las 9:30. ¡Rápido!', 'say': 'Excuse me, what time is it?', 'seconds': 5, 'options': ["It's nine thirty.", "It's nineteen.", 'At nine.'], 'answer': 0, 'explain': '9:30 = nine thirty (o half past nine).'},
    ],
    'sim': {'type': 'call-sim', 'contact': {'name': 'Oficina de empleo', 'status': 'Llamada'}, 'turns': [
      {'say': 'Hello, Bronx Works. How can I help you?', 'task': 'Pregunta a qué hora abren', 'accept': [['what time', 'open']], 'model': 'Hi, what time do you open?'},
      {'say': 'We open at nine and close at 8 p.m.', 'task': 'Confirma tu cita a las nueve y media', 'accept': [['nine thirty'], ['9:30'], ['nine', 'thirty']], 'model': 'Great. My interview is at nine thirty.'},
      {'say': 'Perfect. See you tomorrow!', 'task': 'Despídete', 'accept': [['see you'], ['bye'], ['thank']], 'model': 'Thank you, see you tomorrow!'}]},
    'speak': "Hi, what time do you open? My interview is at nine thirty.",
  },
  10: {
    'boss': True,
    'es': {"Hi! I'm Ana.": '¡Hola! Soy Ana.', "I'm from Mexico.": 'Soy de México.', 'Can you repeat that?': '¿Puedes repetirlo?', 'How much is it?': '¿Cuánto cuesta?', "Excuse me, where's the subway?": 'Perdone, ¿dónde está el metro?', "It's nine thirty.": 'Son las nueve y media.'},
    'listen': ['Can you repeat that?', "Excuse me, where's the subway?", "It's nine thirty."],
    'wrong': ['¿Cómo te llamas?', 'Nos vemos mañana.', 'Gire a la derecha.'],
    'pairs': [['cash', 'efectivo'], ['left', 'izquierda'], ['late', 'tarde'], ['spell', 'deletrear']],
    'fill': {'text': 'She ___ from Mexico and she lives in the Bronx.', 'blanks': [['is']], 'bank': ['is', 'are', 'am'], 'explain': 'Repaso de be: he/she is.'},
    'build': 'Can you repeat that?',
    'sounds': {'tip': 'Cuatro voces, todos los sonidos de la unidad: h, th, r, 15/50.', 'rounds': [{'a': 'hi', 'b': 'I', 'play': 'a'}, {'a': 'three', 'b': 'tree', 'play': 'b'}, {'a': 'fifteen', 'b': 'fifty', 'play': 'a'}, {'a': 'right', 'b': 'light', 'play': 'a'}]},
    'react': ('Mrs. Johnson habla muy rápido y no entendiste nada. ¿Qué dices?', ['Sorry, can you speak slowly, please?', 'Bye, see you!', 'How much is it?'], 'Pedir que hablen más despacio te salva cualquier conversación.'),
    'more': [
      {'type': 'listen-answer', 'scene': 'ESCUCHA Y RESPONDE', 'title': 'Repaso de la unidad', 'say': 'Where do you live?', 'options': ['I live in the Bronx.', "I'm nine thirty.", 'Cash is fine.'], 'answer': 0, 'speak': True, 'explain': '«Where do you live?» → «I live in…».'},
      {'type': 'translate', 'scene': 'TRADUCE', 'title': 'Repaso de la unidad', 'source': '¿Aceptan tarjeta?', 'answer': 'Do you take cards?', 'extra': ['have'], 'explain': '«Do you take cards?» = ¿aceptan tarjeta?'},
      {'type': 'timed-answer', 'scene': 'CONTRARRELOJ', 'title': 'Calentamiento del jefe', 'prompt': '«Nice to meet you!» ¡Responde ya!', 'say': 'Nice to meet you!', 'seconds': 4, 'options': ['Nice to meet you too!', "I'm from Mexico.", 'Turn left.'], 'answer': 0, 'explain': 'Respuesta automática: «Nice to meet you too!».'},
    ],
    'sim': {'type': 'mission', 'briefing': 'JEFE DE LA UNIDAD 1: Mrs. Johnson, clienta de la tienda, te para en la calle. Sostén 2 minutos de conversación: decide en cada línea.', 'contact': {'name': 'Mrs. Johnson', 'status': 'Clienta de la tienda · habla rápido'}, 'turns': [
      {'objective': 'Saluda y preséntate', 'them': "Oh hi! You work at the store, right? I'm Mrs. Johnson.", 'say': "Oh hi! You work at the store, right? I'm Mrs. Johnson.", 'replies': [reply("Hi Mrs. Johnson! Yes, I'm Luis. Nice to meet you.", 'best', 'Nice to meet you, Luis!'), reply('Yes.', 'ok', 'Oh… okay.'), reply('Bye!', 'bad', 'Oh! Well…')]},
      {'objective': 'Di de dónde eres', 'them': 'Where are you from, honey?', 'say': 'Where are you from, honey?', 'replies': [reply("I'm from Mexico. I live in the Bronx.", 'best', 'Oh, I love Mexico!'), reply('Mexico Bronx.', 'ok', 'Mexico? Nice.')]},
      {'objective': 'Pide que repita sin perderte', 'them': '(habla rapidísimo) My-son-in-law-lived-in-Guadalajara-for-twenty-years!', 'say': 'My son-in-law lived in Guadalajara for twenty years!', 'replies': [reply('Sorry, can you repeat that, please?', 'best', 'Ha! My son-in-law lived in Guadalajara.'), reply('Yes, yes.', 'bad', '…You understood?')]},
      {'objective': 'Responde a la pregunta de precio', 'them': 'How much is the coffee at the store now?', 'say': 'How much is the coffee at the store now?', 'replies': [reply("It's two fifty.", 'best', 'Still cheap!'), reply('Coffee is coffee.', 'bad', 'Well… okay.')]},
      {'objective': 'Da direcciones', 'them': "Where's the pharmacy around here?", 'say': "Where's the pharmacy around here?", 'replies': [reply("Go straight and turn left. It's next to the bank.", 'best', 'Next to the bank. Got it!'), reply('Far.', 'ok', 'Far? Hmm.')]},
      {'objective': 'Despídete con una hora', 'them': 'What time do you work tomorrow?', 'say': 'What time do you work tomorrow?', 'replies': [reply('At nine. See you at the store!', 'best', 'See you tomorrow, Luis!'), reply('Tomorrow.', 'ok', 'Okay… see you.')]}],
      'outcome': {'win': '¡Jefe superado! Sostuviste tu primera conversación real en inglés.', 'lose': 'Mrs. Johnson te ganó esta vez. Repasa la unidad y vuelve: la conversación te espera.'}},
    'speak': "Hi! I'm Luis. I'm from Mexico. Sorry, can you repeat that? It's two fifty. See you at the store!",
  },
}

def build(ch, data):
    n = ch['n']; es = data['es']; core = [p for p in ch['corePhrases'] if p in es] or list(es)
    say = lambda p: SAY.get(p, p)
    ex, k = [], [0]
    def add(**e):
        k[0] += 1; e.setdefault('id', 'p%02d' % k[0]); ex.append(e)
    def listen(p, scene='ESCUCHA', title='¿Qué significa?'):
        opts, ans = rot([es[p]] + data['wrong'][:2], es[p], k[0])
        add(type='listen-select', scene=scene, title=title, say=say(p), options=opts, answer=ans, explain='«' + p + '» = ' + es[p])
    first = core[0]
    # 1 · primera victoria: oye → entiende → dilo
    listen(first, 'PRIMERA VICTORIA', 'Tu primera frase')
    add(type='shadowing', scene='HABLA', title='Dilo en voz alta', say=say(first), tip='Dilo en voz alta, sin miedo: 2 segundos.', explain='Hablar desde el minuto 1 fija la frase. «' + first + '» = ' + es[first])
    # 2 · escucha
    for p in (data.get('listen') or core[1:3]):
        listen(p)
    # 3 · palabras
    add(type='match', scene='PALABRAS', title='Une cada palabra', prompt='Toca una palabra y luego su traducción.', pairs=data['pairs'], explain=' · '.join(a + ' = ' + b for a, b in data['pairs']))
    # 4 · frase y gramática
    f = data['fill']; add(type='fill-blanks', scene='GRAMÁTICA', title=ch['grammar'], prompt='Completa la frase.', text=f['text'], blanks=f['blanks'], bank=f['bank'], explain=f['explain'])
    add(type='reconstruct', scene='ARMA LA FRASE', title='Toca las palabras en orden', prompt='Arma: «' + es.get(data['build'], data['build']) + '»', answer=data['build'], speak=True, explain='«' + data['build'] + '» = ' + es.get(data['build'], ''))
    if data.get('error'):
        e = data['error']; add(type='error-spot', scene='ERROR TÍPICO', title='Encuentra el error', prompt='Toca la palabra incorrecta.', text=e['text'], errors=e['errors'], fix=e['fix'], explain=e['explain'])
    # 5 · oído y boca
    s = data['sounds']; add(type='minimal-pairs', scene='OÍDO', title=ch['pronunciation'], prompt='¿Qué palabra oíste?', tip=s['tip'], rounds=s['rounds'], explain=s['tip'])
    q, opts, why = data['react']; o2, a2 = rot(opts, opts[0], k[0] + 1)
    add(type='choice', scene='DECIDE RÁPIDO', title='¿Qué dices?', prompt=q, options=o2, answer=a2, speak=True, explain=why)
    fast = (data.get('listen') or core)[-1]
    o3, a3 = rot([es[fast]] + data['wrong'][1:3], es[fast], k[0])
    add(type='speed-listening', scene='VELOCIDAD REAL', title='Como en la calle', say=say(fast), rate=1.25, options=o3, answer=a3, explain='A velocidad real: «' + fast + '» = ' + es[fast])
    add(type='shadowing', scene='HABLA', title='Repite después de mí', say=say(core[min(2, len(core) - 1)]), tip='Repite al mismo ritmo, aunque no salga perfecto.', explain='Repetir en voz alta entrena la boca y el oído a la vez.')
    # Pasos propios del capítulo (motores de habla y retención: traducir, transformar, contrarreloj…)
    for e in data.get('more', []): add(**e)
    # 6 · simulación (misión del capítulo) y turno final de habla
    sim = dict(data['sim']); t = sim.pop('type')
    extra = {'prompt': ch['situation'] + '.'} if t != 'mission' else {}
    add(id='sim', type=t, scene='SIMULACIÓN', title=ch['speakingTask'], **extra, **sim, explain='Misión del capítulo: ' + ch['mission'] + '. ' + ch['canDo'])
    add(id='habla-final', type='shadowing', scene='TU TURNO', title=ch['speakingTask'], prompt='Ahora tú: ' + ch['speakingTask'][0].lower() + ch['speakingTask'][1:] + '.', say=data['speak'], tip=ch['canDo'], explain='Cerrar cada capítulo hablando es lo que más se recuerda al día siguiente.')
    for i, e in enumerate(ex): e.setdefault('difficulty', 1 if i < 3 else 2)
    return {
        'schema': 'kelo-learn/lesson@1', 'id': 'en-cap-%02d' % n, 'course': 'KELO English',
        'section': 'Capítulo %d · %s' % (n, ch['title']), 'title': ch['title'], 'goal': ch['canDo'],
        'lang': 'en-US', 'minutes': max(4, round(len(ex) * 0.4)), 'hearts': 5, 'passMastery': 0.8, 'pace': 'rapid',
        'chapter': {'n': n, 'id': ch['id'], 'situation': ch['situation'], 'next': ch['cliffhanger'], 'source': 'content/kelo-english/curriculum.json'},
        **({'hearts': 3, 'certificate': {'id': 'kelo-english-unidad-1', 'title': 'Certificado KELO English · Unidad 1', 'skill': ch.get('milestone') or ch['canDo']}} if data.get('boss') else {}),
        'exercises': ex,
    }

def main():
    cur = json.loads(CURRICULUM.read_text())
    lessons = [build(c, CHAPTERS[c['n']]) for c in cur['chapters'] if c['n'] in CHAPTERS]
    check = '--check' in sys.argv; bad = []
    for l in lessons:
        path = OUT / (l['id'] + '.json'); text = json.dumps(l, ensure_ascii=False, indent=2) + '\n'
        if check:
            if not path.exists() or path.read_text() != text: bad.append(path.name)
        else: path.write_text(text)
    idx_path = OUT / 'index.json'; idx = json.loads(idx_path.read_text())
    ids = [i for i in idx['lessons'] if not i.startswith('en-cap-')]
    new = {'lessons': [l['id'] for l in lessons] + ids}
    if check:
        if idx != new: bad.append('index.json')
        if bad: sys.exit('Desincronizado: ' + ', '.join(bad) + '. Ejecuta python3 scripts/build-kelo-english-lessons.py')
        print('OK %d lecciones en sincronía' % len(lessons)); return
    idx_path.write_text(json.dumps(new))
    print('wrote %d lessons: %s' % (len(lessons), ', '.join(l['id'] for l in lessons)))

if __name__ == '__main__':
    main()
