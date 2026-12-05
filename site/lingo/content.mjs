// KeloLingo seed courses (own content, Spanish speakers). The phonetics course keeps the first KeloLingo lessons;
// its first challenge ids (ph-1..ph-4) are the v1 progress migration targets.
export const COURSES = [
 {
  "id": "english",
  "title": "Inglés desde cero",
  "flag": "us",
  "lang": "en-US",
  "answerLang": "en-US",
  "units": [
   {
    "id": "en-u1",
    "title": "Unidad 1",
    "description": "Personas y saludos",
    "lessons": [
     {
      "id": "en-l1",
      "title": "Personas",
      "challenges": [
       {
        "id": "en-1",
        "type": "SELECT",
        "question": "¿Cuál de estos es «el hombre»?",
        "options": [
         {
          "text": "the man",
          "correct": true,
          "image": "man"
         },
         {
          "text": "the woman",
          "correct": false,
          "image": "woman"
         },
         {
          "text": "the boy",
          "correct": false,
          "image": "boy"
         }
        ]
       },
       {
        "id": "en-2",
        "type": "ASSIST",
        "question": "the woman",
        "options": [
         {
          "text": "el hombre",
          "correct": false
         },
         {
          "text": "la mujer",
          "correct": true
         },
         {
          "text": "el niño",
          "correct": false
         }
        ],
        "say": "the woman"
       },
       {
        "id": "en-3",
        "type": "SELECT",
        "question": "¿Cuál de estos es «el niño»?",
        "options": [
         {
          "text": "the woman",
          "correct": false,
          "image": "woman"
         },
         {
          "text": "the man",
          "correct": false,
          "image": "man"
         },
         {
          "text": "the boy",
          "correct": true,
          "image": "boy"
         }
        ]
       },
       {
        "id": "en-4",
        "type": "ASSIST",
        "question": "the man",
        "options": [
         {
          "text": "el niño",
          "correct": false
         },
         {
          "text": "el hombre",
          "correct": true
         },
         {
          "text": "la mujer",
          "correct": false
         }
        ],
        "say": "the man"
       }
      ]
     },
     {
      "id": "en-l2",
      "title": "Más personas",
      "challenges": [
       {
        "id": "en-5",
        "type": "SELECT",
        "question": "¿Cuál de estos es «la niña»?",
        "options": [
         {
          "text": "the girl",
          "correct": true,
          "image": "girl"
         },
         {
          "text": "the robot",
          "correct": false,
          "image": "robot"
         },
         {
          "text": "the zombie",
          "correct": false,
          "image": "zombie"
         }
        ]
       },
       {
        "id": "en-6",
        "type": "ASSIST",
        "question": "the robot",
        "options": [
         {
          "text": "el zombi",
          "correct": false
         },
         {
          "text": "la niña",
          "correct": false
         },
         {
          "text": "el robot",
          "correct": true
         }
        ],
        "say": "the robot"
       },
       {
        "id": "en-7",
        "type": "SELECT",
        "question": "¿Cuál de estos es «el zombi»?",
        "options": [
         {
          "text": "the robot",
          "correct": false,
          "image": "robot"
         },
         {
          "text": "the zombie",
          "correct": true,
          "image": "zombie"
         },
         {
          "text": "the girl",
          "correct": false,
          "image": "girl"
         }
        ]
       }
      ]
     },
     {
      "id": "en-l3",
      "title": "Saludos",
      "challenges": [
       {
        "id": "en-8",
        "type": "ASSIST",
        "question": "good morning",
        "options": [
         {
          "text": "buenas noches",
          "correct": false
         },
         {
          "text": "buenos días",
          "correct": true
         },
         {
          "text": "hasta luego",
          "correct": false
         }
        ],
        "say": "good morning"
       },
       {
        "id": "en-9",
        "type": "SELECT",
        "question": "¿Cómo se dice «gracias»?",
        "options": [
         {
          "text": "please",
          "correct": false
         },
         {
          "text": "sorry",
          "correct": false
         },
         {
          "text": "thank you",
          "correct": true
         }
        ]
       },
       {
        "id": "en-10",
        "type": "ASSIST",
        "question": "see you later",
        "options": [
         {
          "text": "hasta luego",
          "correct": true
         },
         {
          "text": "mucho gusto",
          "correct": false
         },
         {
          "text": "bienvenido",
          "correct": false
         }
        ],
        "say": "see you later"
       },
       {
        "id": "en-11",
        "type": "SELECT",
        "question": "¿Cómo se dice «mucho gusto»?",
        "options": [
         {
          "text": "nice to meet you",
          "correct": true
         },
         {
          "text": "good night",
          "correct": false
         },
         {
          "text": "excuse me",
          "correct": false
         }
        ]
       }
      ]
     }
    ]
   },
   {
    "id": "en-u2",
    "title": "Unidad 2",
    "description": "Inglés para el trabajo",
    "lessons": [
     {
      "id": "en-l4",
      "title": "En la oficina",
      "challenges": [
       {
        "id": "en-12",
        "type": "ASSIST",
        "question": "customer",
        "options": [
         {
          "text": "cliente",
          "correct": true
         },
         {
          "text": "proveedor",
          "correct": false
         },
         {
          "text": "jefe",
          "correct": false
         }
        ],
        "say": "customer"
       },
       {
        "id": "en-13",
        "type": "SELECT",
        "question": "¿Cómo se dice «reunión»?",
        "options": [
         {
          "text": "meeting",
          "correct": true
         },
         {
          "text": "message",
          "correct": false
         },
         {
          "text": "market",
          "correct": false
         }
        ]
       },
       {
        "id": "en-14",
        "type": "ASSIST",
        "question": "price",
        "options": [
         {
          "text": "premio",
          "correct": false
         },
         {
          "text": "precio",
          "correct": true
         },
         {
          "text": "prisa",
          "correct": false
         }
        ],
        "say": "price"
       },
       {
        "id": "en-15",
        "type": "SELECT",
        "question": "¿Cómo se dice «venta»?",
        "options": [
         {
          "text": "sale",
          "correct": true
         },
         {
          "text": "sail",
          "correct": false
         },
         {
          "text": "sell out",
          "correct": false
         }
        ]
       }
      ]
     },
     {
      "id": "en-l5",
      "title": "Números",
      "challenges": [
       {
        "id": "en-16",
        "type": "ASSIST",
        "question": "seven",
        "options": [
         {
          "text": "seis",
          "correct": false
         },
         {
          "text": "siete",
          "correct": true
         },
         {
          "text": "diecisiete",
          "correct": false
         }
        ],
        "say": "seven"
       },
       {
        "id": "en-17",
        "type": "SELECT",
        "question": "¿Cómo se dice «doce»?",
        "options": [
         {
          "text": "twenty",
          "correct": false
         },
         {
          "text": "twelve",
          "correct": true
         },
         {
          "text": "two",
          "correct": false
         }
        ]
       },
       {
        "id": "en-18",
        "type": "ASSIST",
        "question": "fifty",
        "options": [
         {
          "text": "quince",
          "correct": false
         },
         {
          "text": "cincuenta",
          "correct": true
         },
         {
          "text": "cinco",
          "correct": false
         }
        ],
        "say": "fifty"
       },
       {
        "id": "en-19",
        "type": "SELECT",
        "question": "¿Cómo se dice «cien»?",
        "options": [
         {
          "text": "one hundred",
          "correct": true
         },
         {
          "text": "one thousand",
          "correct": false
         },
         {
          "text": "ten",
          "correct": false
         }
        ]
       }
      ]
     },
     {
      "id": "en-l6",
      "title": "Frases útiles",
      "challenges": [
       {
        "id": "en-20",
        "type": "ASSIST",
        "question": "How can I help you?",
        "options": [
         {
          "text": "¿Cómo te llamas?",
          "correct": false
         },
         {
          "text": "¿En qué te puedo ayudar?",
          "correct": true
         },
         {
          "text": "¿Dónde estás?",
          "correct": false
         }
        ],
        "say": "How can I help you?"
       },
       {
        "id": "en-21",
        "type": "SELECT",
        "question": "¿Cómo se dice «¿cuánto cuesta?»?",
        "options": [
         {
          "text": "How much is it?",
          "correct": true
         },
         {
          "text": "How many are there?",
          "correct": false
         },
         {
          "text": "How old is it?",
          "correct": false
         }
        ]
       },
       {
        "id": "en-22",
        "type": "ASSIST",
        "question": "I'll send you the quote",
        "options": [
         {
          "text": "Te envío la cotización",
          "correct": true
         },
         {
          "text": "Te llamo mañana",
          "correct": false
         },
         {
          "text": "Te espero aquí",
          "correct": false
         }
        ],
        "say": "I'll send you the quote"
       }
      ]
     },
     {
      "id": "en-l-visual",
      "title": "Elige la imagen",
      "challenges": [
       {
        "id": "en-v1",
        "type": "SELECT",
        "question": "¿Cuál de estas imágenes es «the apple»?",
        "options": [
         { "text": "apple", "correct": true, "image": "apple" },
         { "text": "bread", "correct": false, "image": "bread" },
         { "text": "water", "correct": false, "image": "water" }
        ]
       },
       {
        "id": "en-v2",
        "type": "SELECT",
        "question": "¿Cuál de estas imágenes es «the dog»?",
        "options": [
         { "text": "cat", "correct": false, "image": "cat" },
         { "text": "dog", "correct": true, "image": "dog" },
         { "text": "hammer", "correct": false, "image": "hammer" }
        ]
       },
       {
        "id": "en-v3",
        "type": "SELECT",
        "question": "¿Cuál de estas imágenes es «the house»?",
        "options": [
         { "text": "school", "correct": false, "image": "school" },
         { "text": "car", "correct": false, "image": "car" },
         { "text": "house", "correct": true, "image": "house" }
        ]
       },
       {
        "id": "en-v4",
        "type": "ASSIST",
        "question": "the book",
        "say": "the book",
        "options": [
         { "text": "el libro", "correct": true },
         { "text": "el martillo", "correct": false },
         { "text": "correr", "correct": false }
        ]
       }
      ]
     }
    ]
   }
  ]
 },
 {
  "id": "phonetics",
  "title": "Fonética del inglés americano",
  "flag": "us",
  "lang": "en-US",
  "answerLang": "en-US",
  "pronunciation": true,
  "units": [
   {
    "id": "ph-u1",
    "title": "Unidad 1",
    "description": "Los sonidos que no existen en español",
    "lessons": [
     {
      "id": "ph-l1",
      "title": "/ʊ/ · good",
      "tip": "Redondea ligeramente los labios, relaja la mandíbula y retrae la lengua. Sonido corto.",
      "word": "good",
      "challenges": [
       {
        "id": "ph-1",
        "type": "SELECT",
        "question": "¿Qué palabra contiene el sonido /ʊ/?",
        "options": [
         {
          "text": "food",
          "correct": false
         },
         {
          "text": "good",
          "correct": true
         },
         {
          "text": "go",
          "correct": false
         }
        ],
        "say": "good"
       },
       {
        "id": "ph-1b",
        "type": "ASSIST",
        "question": "book",
        "options": [
         {
          "text": "boca",
          "correct": false
         },
         {
          "text": "libro",
          "correct": true
         },
         {
          "text": "bota",
          "correct": false
         }
        ],
        "say": "book"
       }
      ]
     },
     {
      "id": "ph-l2",
      "title": "/z/ · zoo",
      "tip": "Acerca la lengua a los dientes superiores y deja pasar aire con vibración de la voz.",
      "word": "zoo",
      "challenges": [
       {
        "id": "ph-2",
        "type": "SELECT",
        "question": "¿Qué palabra empieza con /z/?",
        "options": [
         {
          "text": "see",
          "correct": false
         },
         {
          "text": "shoe",
          "correct": false
         },
         {
          "text": "zoo",
          "correct": true
         }
        ],
        "say": "zoo"
       },
       {
        "id": "ph-2b",
        "type": "ASSIST",
        "question": "zero",
        "options": [
         {
          "text": "cero",
          "correct": true
         },
         {
          "text": "zorro",
          "correct": false
         },
         {
          "text": "cierre",
          "correct": false
         }
        ],
        "say": "zero"
       }
      ]
     },
     {
      "id": "ph-l3",
      "title": "/θ/ · think",
      "tip": "Coloca suavemente la punta de la lengua entre los dientes y expulsa aire sin voz.",
      "word": "think",
      "challenges": [
       {
        "id": "ph-3",
        "type": "SELECT",
        "question": "¿Qué palabra empieza con /θ/?",
        "options": [
         {
          "text": "think",
          "correct": true
         },
         {
          "text": "sink",
          "correct": false
         },
         {
          "text": "tin",
          "correct": false
         }
        ],
        "say": "think"
       },
       {
        "id": "ph-3b",
        "type": "ASSIST",
        "question": "three",
        "options": [
         {
          "text": "árbol",
          "correct": false
         },
         {
          "text": "tres",
          "correct": true
         },
         {
          "text": "libre",
          "correct": false
         }
        ],
        "say": "three"
       }
      ]
     },
     {
      "id": "ph-l4",
      "title": "/æ/ · cat",
      "tip": "Abre la mandíbula y mantén la lengua baja y hacia delante.",
      "word": "cat",
      "challenges": [
       {
        "id": "ph-4",
        "type": "SELECT",
        "question": "¿Qué palabra contiene /æ/?",
        "options": [
         {
          "text": "cut",
          "correct": false
         },
         {
          "text": "cat",
          "correct": true
         },
         {
          "text": "coat",
          "correct": false
         }
        ],
        "say": "cat"
       },
       {
        "id": "ph-4b",
        "type": "ASSIST",
        "question": "apple",
        "options": [
         {
          "text": "manzana",
          "correct": true
         },
         {
          "text": "aplauso",
          "correct": false
         },
         {
          "text": "abril",
          "correct": false
         }
        ],
        "say": "apple"
       }
      ]
     }
    ]
   }
  ]
 },
 {
  "id": "kelo-atencion",
  "title": "Atención al cliente KELO",
  "flag": "kelo",
  "lang": "es-ES",
  "answerLang": "es-ES",
  "units": [
   {
    "id": "at-u1",
    "title": "Unidad 1",
    "description": "El primer mensaje",
    "lessons": [
     {
      "id": "at-l1",
      "title": "Saludar bien",
      "challenges": [
       {
        "id": "at-1",
        "type": "SELECT",
        "question": "Un cliente escribe «Hola, ¿tienen envío?». ¿Cuál es la mejor primera respuesta?",
        "options": [
         {
          "text": "Sí.",
          "correct": false
         },
         {
          "text": "¡Hola! Sí, enviamos a todo el país. ¿A qué ciudad sería?",
          "correct": true
         },
         {
          "text": "Lea nuestra web.",
          "correct": false
         }
        ]
       },
       {
        "id": "at-2",
        "type": "SELECT",
        "question": "¿Qué hace que una respuesta se sienta personal?",
        "options": [
         {
          "text": "Usar el nombre del cliente y responder su pregunta exacta",
          "correct": true
         },
         {
          "text": "Copiar un texto largo",
          "correct": false
         },
         {
          "text": "Responder solo con emojis",
          "correct": false
         }
        ]
       },
       {
        "id": "at-3",
        "type": "SELECT",
        "question": "El cliente no responde en 24 horas. ¿Qué haces?",
        "options": [
         {
          "text": "Le escribo cada hora",
          "correct": false
         },
         {
          "text": "Un seguimiento amable con una pregunta concreta",
          "correct": true
         },
         {
          "text": "Lo borro de la lista",
          "correct": false
         }
        ]
       }
      ]
     },
     {
      "id": "at-l2",
      "title": "Preguntas que venden",
      "challenges": [
       {
        "id": "at-4",
        "type": "SELECT",
        "question": "¿Cuál es una pregunta abierta?",
        "options": [
         {
          "text": "¿Lo quiere?",
          "correct": false
         },
         {
          "text": "¿Qué es lo más importante para usted al elegir?",
          "correct": true
         },
         {
          "text": "¿Sí o no?",
          "correct": false
         }
        ]
       },
       {
        "id": "at-5",
        "type": "SELECT",
        "question": "El cliente dice «está caro». ¿Mejor respuesta?",
        "options": [
         {
          "text": "Entiendo. ¿Con qué lo está comparando para ver qué incluye cada opción?",
          "correct": true
         },
         {
          "text": "No es caro.",
          "correct": false
         },
         {
          "text": "Entonces no lo compre.",
          "correct": false
         }
        ]
       },
       {
        "id": "at-6",
        "type": "SELECT",
        "question": "¿Cuándo envías la cotización?",
        "options": [
         {
          "text": "Antes de saber qué necesita",
          "correct": false
         },
         {
          "text": "Cuando ya entiendes su necesidad y presupuesto",
          "correct": true
         },
         {
          "text": "Nunca por escrito",
          "correct": false
         }
        ]
       }
      ]
     },
     {
      "id": "at-l3",
      "title": "Cerrar con confianza",
      "challenges": [
       {
        "id": "at-7",
        "type": "SELECT",
        "question": "¿Qué es un buen cierre?",
        "options": [
         {
          "text": "Presionar con urgencia falsa",
          "correct": false
         },
         {
          "text": "Resumir lo acordado y proponer el siguiente paso",
          "correct": true
         },
         {
          "text": "Esperar a que el cliente decida solo",
          "correct": false
         }
        ]
       },
       {
        "id": "at-8",
        "type": "SELECT",
        "question": "El cliente compra. ¿Qué haces después?",
        "options": [
         {
          "text": "Nada más",
          "correct": false
         },
         {
          "text": "Confirmo el pedido, doy fecha de entrega y agradezco",
          "correct": true
         },
         {
          "text": "Le ofrezco otro producto en seguida",
          "correct": false
         }
        ]
       }
      ]
     }
    ]
   }
  ]
 }
];
export const LEGACY_CHALLENGES = ['ph-1', 'ph-2', 'ph-3', 'ph-4'];
