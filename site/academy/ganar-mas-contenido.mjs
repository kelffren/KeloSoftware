// «Inglés para Ganar Más» — CONTENIDO ESTRUCTURADO DE LOS 30 DÍAS Y 5 UNIDADES.
// Módulo puro de datos (sin DOM ni CSS). Documentación del esquema: docs/GANAR-MAS-CONTENIDO-SCHEMA.md
// Exports: UNIDADES, DIAS, OFICIOS_CONTENIDO, getDia(n, oficio), getUnidad(n), getUnidadDeDia(dia).

export const OFICIOS_CONTENIDO = Object.freeze(["construccion","restaurante","delivery","limpieza","tienda","cuidado","almacen","belleza","otro"]);

export const UNIDADES = Object.freeze([
  {
    "id": "unidad-1",
    "numero": 1,
    "nombre": "Unidad 1 · Presentarte y empezar en el trabajo",
    "objetivo": "Saludar clientes, presentarte con seguridad, manejar precios, pedir comida, preguntar direcciones y confirmar tu horario.",
    "resultado": "Te defiendes en tu primera semana de trabajo y en la calle en EE. UU. sin quedarte callado.",
    "dias": [
      1,
      2,
      3,
      4,
      5,
      6
    ]
  },
  {
    "id": "unidad-2",
    "numero": 2,
    "nombre": "Unidad 2 · Conseguir trabajo y entender a tu jefe",
    "objetivo": "Sostener tu primera conversación completa, preguntar por empleo, responder una entrevista corta, integrarte al equipo, seguir tareas y pedir ayuda.",
    "resultado": "Puedes buscar trabajo, pasar una entrevista básica y cumplir instrucciones en tu turno con claridad.",
    "dias": [
      7,
      8,
      9,
      10,
      11,
      12
    ]
  },
  {
    "id": "unidad-3",
    "numero": 3,
    "nombre": "Unidad 3 · Tu pago, tu vivienda y tu salud",
    "objetivo": "Revisar tus horas y tu cheque, hablar con tu jefe, reportar arreglos al casero, hacer cambios en tiendas, explicar síntomas en la clínica y atender llamadas.",
    "resultado": "Resuelves tu pago, tu apartamento, tu salud y tus llamadas diarias en inglés por tu cuenta.",
    "dias": [
      13,
      14,
      15,
      16,
      17,
      18
    ]
  },
  {
    "id": "unidad-4",
    "numero": 4,
    "nombre": "Unidad 4 · Resolver problemas y ganar más",
    "objetivo": "Reclamar un error con calma, contar tu experiencia en pasado, recomendar y vender mejor, negociar precios y pedir aumento o mejores horas.",
    "resultado": "Pasas de sobrevivir en el trabajo a mostrar tu valor y negociar mejores ingresos.",
    "dias": [
      19,
      20,
      21,
      22,
      23,
      24
    ]
  },
  {
    "id": "unidad-5",
    "numero": 5,
    "nombre": "Unidad 5 · Dominar el trabajo y hablar con seguridad",
    "objetivo": "Manejar clientes difíciles, dar tu opinión con respeto, acordar planes futuros, atender llamadas clave y sostener una conversación completa.",
    "resultado": "Respondes con calma y seguridad en situaciones exigentes del trabajo y la vida real en EE. UU.",
    "dias": [
      25,
      26,
      27,
      28,
      29,
      30
    ]
  }
].map(u => Object.freeze({
  ...u,
  dias: Object.freeze([...u.dias]),
})));

export const DIAS = Object.freeze([
  {
    "dia": 1,
    "unidadId": "unidad-1",
    "titulo": "Saludar y atender a un cliente",
    "escena": {
      "lugar": "La tienda en Nueva York",
      "situacion": "Entra tu primer cliente del día y solo habla inglés. Lo recibes con buena actitud, preguntas qué busca y le ofreces ayuda sin congelarte."
    },
    "frases": [
      {
        "en": "Hello! How can I help you today?",
        "es": "¡Hola! ¿Cómo puedo ayudarle hoy?"
      },
      {
        "en": "What are you looking for?",
        "es": "¿Qué está buscando?"
      },
      {
        "en": "Could you tell me your budget?",
        "es": "¿Podría decirme su presupuesto?"
      },
      {
        "en": "Let me show you our best options.",
        "es": "Déjeme mostrarle nuestras mejores opciones."
      },
      {
        "en": "Take your time, I am right here.",
        "es": "Tómese su tiempo, aquí estoy."
      }
    ],
    "vocabulario": {
      "general": [
        {
          "en": "customer",
          "es": "cliente"
        },
        {
          "en": "welcome",
          "es": "bienvenido / bienvenida"
        },
        {
          "en": "budget",
          "es": "presupuesto"
        },
        {
          "en": "option",
          "es": "opción"
        }
      ],
      "porOficio": {
        "construccion": [
          {
            "en": "job site",
            "es": "obra / sitio de trabajo"
          },
          {
            "en": "foreman",
            "es": "capataz / encargado"
          }
        ],
        "restaurante": [
          {
            "en": "table for two",
            "es": "mesa para dos"
          },
          {
            "en": "menu",
            "es": "menú / carta"
          }
        ],
        "delivery": [
          {
            "en": "order pickup",
            "es": "recogida del pedido"
          },
          {
            "en": "front desk",
            "es": "recepción"
          }
        ],
        "limpieza": [
          {
            "en": "client home",
            "es": "casa del cliente"
          },
          {
            "en": "supplies",
            "es": "productos de limpieza"
          }
        ],
        "tienda": [
          {
            "en": "aisle",
            "es": "pasillo"
          },
          {
            "en": "display",
            "es": "vitrina / exhibidor"
          }
        ],
        "cuidado": [
          {
            "en": "parents",
            "es": "padres"
          },
          {
            "en": "routine",
            "es": "rutina del día"
          }
        ],
        "almacen": [
          {
            "en": "loading dock",
            "es": "muelle de carga"
          },
          {
            "en": "supervisor",
            "es": "supervisor"
          }
        ],
        "belleza": [
          {
            "en": "appointment",
            "es": "cita"
          },
          {
            "en": "walk-in client",
            "es": "cliente sin cita"
          }
        ],
        "otro": [
          {
            "en": "front office",
            "es": "recepción / oficina"
          },
          {
            "en": "service",
            "es": "servicio"
          }
        ]
      }
    },
    "consejo": {
      "titulo": "Qué decir al cliente en los primeros 5 segundos",
      "texto": "En EE. UU. se valora mucho el saludo inmediato con contacto visual y tono amable. Aunque aún estés aprendiendo inglés, decir «Hello! How can I help you today?» con una sonrisa genera confianza al instante y evita silencios incómodos."
    },
    "dialogo": [
      {
        "quien": "Tú",
        "en": "Good morning! Welcome. How can I help you today?",
        "es": "¡Buenos días! Bienvenida. ¿Cómo puedo ayudarle hoy?"
      },
      {
        "quien": "Mrs. Johnson",
        "en": "Hi! I am looking for a birthday gift.",
        "es": "¡Hola! Estoy buscando un regalo de cumpleaños."
      },
      {
        "quien": "Tú",
        "en": "Great. Could you tell me your budget?",
        "es": "Genial. ¿Podría decirme su presupuesto?"
      },
      {
        "quien": "Mrs. Johnson",
        "en": "Around forty dollars.",
        "es": "Alrededor de cuarenta dólares."
      },
      {
        "quien": "Tú",
        "en": "Let me show you two great options right here.",
        "es": "Déjeme mostrarle dos muy buenas opciones aquí mismo."
      }
    ],
    "podras": "Saludar a un cliente en inglés, preguntarle qué busca y ofrecerle ayuda con seguridad."
  },
  {
    "dia": 2,
    "unidadId": "unidad-1",
    "titulo": "Presentarte sin miedo",
    "escena": {
      "lugar": "Tu primer día en el trabajo",
      "situacion": "Tu encargado Mr. Carter reúne al equipo antes de abrir y te pide que te presentes en diez segundos: tu nombre, de dónde vienes y tu puesto."
    },
    "frases": [
      {
        "en": "Hi everyone, my name is Carlos.",
        "es": "Hola a todos, me llamo Carlos."
      },
      {
        "en": "I am from Mexico and I live in New York.",
        "es": "Soy de México y vivo en Nueva York."
      },
      {
        "en": "I am happy to be on the team.",
        "es": "Estoy contento de estar en el equipo."
      },
      {
        "en": "I work here full time.",
        "es": "Trabajo aquí a tiempo completo."
      },
      {
        "en": "Nice to meet you all.",
        "es": "Mucho gusto en conocerlos a todos."
      }
    ],
    "vocabulario": {
      "general": [
        {
          "en": "team",
          "es": "equipo"
        },
        {
          "en": "coworker",
          "es": "compañero de trabajo"
        },
        {
          "en": "full time",
          "es": "tiempo completo"
        },
        {
          "en": "part time",
          "es": "medio tiempo"
        }
      ],
      "porOficio": {
        "construccion": [
          {
            "en": "crew",
            "es": "cuadrilla / equipo de obra"
          },
          {
            "en": "helper",
            "es": "ayudante"
          }
        ],
        "restaurante": [
          {
            "en": "kitchen staff",
            "es": "personal de cocina"
          },
          {
            "en": "server",
            "es": "mesero / mesera"
          }
        ],
        "delivery": [
          {
            "en": "driver",
            "es": "repartidor / conductor"
          },
          {
            "en": "route",
            "es": "ruta de entregas"
          }
        ],
        "limpieza": [
          {
            "en": "housekeeper",
            "es": "encargada de limpieza"
          },
          {
            "en": "team lead",
            "es": "líder de equipo"
          }
        ],
        "tienda": [
          {
            "en": "sales associate",
            "es": "vendedor de tienda"
          },
          {
            "en": "cashier",
            "es": "cajero / cajera"
          }
        ],
        "cuidado": [
          {
            "en": "caregiver",
            "es": "cuidador / cuidadora"
          },
          {
            "en": "babysitter",
            "es": "niñera"
          }
        ],
        "almacen": [
          {
            "en": "warehouse worker",
            "es": "operario de almacén"
          },
          {
            "en": "shift",
            "es": "turno"
          }
        ],
        "belleza": [
          {
            "en": "stylist",
            "es": "estilista"
          },
          {
            "en": "nail tech",
            "es": "técnica de uñas"
          }
        ],
        "otro": [
          {
            "en": "new hire",
            "es": "nuevo empleado"
          },
          {
            "en": "department",
            "es": "departamento"
          }
        ]
      }
    },
    "consejo": {
      "titulo": "Presentación corta y firme en el trabajo",
      "texto": "En ambientes laborales de EE. UU. basta con 3 frases claras: nombre, puesto o ganas de aportar, y «Nice to meet you». No hace falta disculparse por tu acento: hablar despacio y claro se percibe profesional."
    },
    "dialogo": [
      {
        "quien": "Mr. Carter",
        "en": "Team, this is our new coworker. Please introduce yourself.",
        "es": "Equipo, este es nuestro nuevo compañero. Por favor, preséntate."
      },
      {
        "quien": "Tú",
        "en": "Hi everyone! My name is Carlos. I am from Mexico.",
        "es": "¡Hola a todos! Me llamo Carlos. Soy de México."
      },
      {
        "quien": "Ana",
        "en": "Welcome, Carlos! Nice to meet you.",
        "es": "¡Bienvenido, Carlos! Mucho gusto."
      },
      {
        "quien": "Tú",
        "en": "Nice to meet you too. I am happy to be on the team.",
        "es": "Mucho gusto también. Estoy contento de estar en el equipo."
      },
      {
        "quien": "Mr. Carter",
        "en": "Great, Ana will show you around.",
        "es": "Excelente, Ana te mostrará el lugar."
      }
    ],
    "podras": "Presentarte frente a tu jefe y compañeros diciendo tu nombre, origen y disposición para trabajar."
  },
  {
    "dia": 3,
    "unidadId": "unidad-1",
    "titulo": "Números, precios y el total",
    "escena": {
      "lugar": "La caja registradora",
      "situacion": "Un cliente coloca dos artículos en el mostrador y pregunta cuánto cuesta cada uno y cuál es el total con impuestos."
    },
    "frases": [
      {
        "en": "How much is this one?",
        "es": "¿Cuánto cuesta este?"
      },
      {
        "en": "It is twenty dollars.",
        "es": "Cuesta veinte dólares."
      },
      {
        "en": "Your total is fifty-four dollars with tax.",
        "es": "Su total es cincuenta y cuatro dólares con impuesto."
      },
      {
        "en": "Would you like to pay with cash or card?",
        "es": "¿Desea pagar en efectivo o con tarjeta?"
      },
      {
        "en": "Here is your change and your receipt.",
        "es": "Aquí tiene su cambio y su recibo."
      }
    ],
    "vocabulario": {
      "general": [
        {
          "en": "price",
          "es": "precio"
        },
        {
          "en": "tax",
          "es": "impuesto"
        },
        {
          "en": "cash",
          "es": "efectivo"
        },
        {
          "en": "receipt",
          "es": "recibo"
        }
      ],
      "porOficio": {
        "construccion": [
          {
            "en": "estimate",
            "es": "presupuesto de obra"
          },
          {
            "en": "materials cost",
            "es": "costo de materiales"
          }
        ],
        "restaurante": [
          {
            "en": "check / bill",
            "es": "la cuenta"
          },
          {
            "en": "tip",
            "es": "propina"
          }
        ],
        "delivery": [
          {
            "en": "delivery fee",
            "es": "tarifa de entrega"
          },
          {
            "en": "cash on delivery",
            "es": "pago contra entrega"
          }
        ],
        "limpieza": [
          {
            "en": "hourly rate",
            "es": "tarifa por hora"
          },
          {
            "en": "flat rate",
            "es": "tarifa fija"
          }
        ],
        "tienda": [
          {
            "en": "barcode",
            "es": "código de barras"
          },
          {
            "en": "discount",
            "es": "descuento"
          }
        ],
        "cuidado": [
          {
            "en": "weekly pay",
            "es": "pago semanal"
          },
          {
            "en": "extra hours",
            "es": "horas extra"
          }
        ],
        "almacen": [
          {
            "en": "quantity",
            "es": "cantidad"
          },
          {
            "en": "unit count",
            "es": "conteo por unidad"
          }
        ],
        "belleza": [
          {
            "en": "service price",
            "es": "precio del servicio"
          },
          {
            "en": "deposit",
            "es": "depósito / adelanto"
          }
        ],
        "otro": [
          {
            "en": "invoice",
            "es": "factura"
          },
          {
            "en": "balance",
            "es": "saldo"
          }
        ]
      }
    },
    "consejo": {
      "titulo": "Ojo con el impuesto (sales tax) al dar precios",
      "texto": "En la mayoría de estados de EE. UU. el precio en la etiqueta no incluye el impuesto. Aclarar «before tax» (antes de impuesto) o «with tax» (con impuesto) evita malentendidos con el cliente en la caja."
    },
    "dialogo": [
      {
        "quien": "Mrs. Johnson",
        "en": "Excuse me, how much is this box?",
        "es": "Disculpe, ¿cuánto cuesta esta caja?"
      },
      {
        "quien": "Tú",
        "en": "It is twenty dollars before tax.",
        "es": "Son veinte dólares antes de impuesto."
      },
      {
        "quien": "Mrs. Johnson",
        "en": "I will take two, please.",
        "es": "Me llevo dos, por favor."
      },
      {
        "quien": "Tú",
        "en": "Your total is forty-three dollars and fifty cents. Cash or card?",
        "es": "Su total es cuarenta y tres dólares con cincuenta centavos. ¿Efectivo o tarjeta?"
      },
      {
        "quien": "Mrs. Johnson",
        "en": "Card, please. Thank you.",
        "es": "Tarjeta, por favor. Gracias."
      }
    ],
    "podras": "Dar precios en inglés, cobrar el total con claridad y entregar cambio y recibo sin confundir números."
  },
  {
    "dia": 4,
    "unidadId": "unidad-1",
    "titulo": "Pedir comida y bebida",
    "escena": {
      "lugar": "El deli de la esquina a la hora del almuerzo",
      "situacion": "Hay fila larga y el cajero habla rápido. Pides tu café y tu sándwich exactos sin señalar con el dedo."
    },
    "frases": [
      {
        "en": "Can I have a medium coffee, please?",
        "es": "¿Me da un café mediano, por favor?"
      },
      {
        "en": "I would like a turkey sandwich.",
        "es": "Quisiera un sándwich de pavo."
      },
      {
        "en": "No ice and light sugar, please.",
        "es": "Sin hielo y poca azúcar, por favor."
      },
      {
        "en": "To go, please.",
        "es": "Para llevar, por favor."
      },
      {
        "en": "That is all, thank you.",
        "es": "Eso es todo, gracias."
      }
    ],
    "vocabulario": {
      "general": [
        {
          "en": "for here",
          "es": "para comer aquí"
        },
        {
          "en": "to go",
          "es": "para llevar"
        },
        {
          "en": "napkins",
          "es": "servilletas"
        },
        {
          "en": "side order",
          "es": "acompañamiento"
        }
      ],
      "porOficio": {
        "construccion": [
          {
            "en": "lunch break",
            "es": "descanso de almuerzo"
          },
          {
            "en": "water cooler",
            "es": "garrafón de agua"
          }
        ],
        "restaurante": [
          {
            "en": "no onions",
            "es": "sin cebolla"
          },
          {
            "en": "refill",
            "es": "relleno de bebida"
          }
        ],
        "delivery": [
          {
            "en": "sealed bag",
            "es": "bolsa sellada"
          },
          {
            "en": "drink carrier",
            "es": "portavasos"
          }
        ],
        "limpieza": [
          {
            "en": "break room",
            "es": "sala de descanso"
          },
          {
            "en": "microwave",
            "es": "microondas"
          }
        ],
        "tienda": [
          {
            "en": "quick lunch",
            "es": "almuerzo rápido"
          },
          {
            "en": "shift break",
            "es": "descanso de turno"
          }
        ],
        "cuidado": [
          {
            "en": "snack",
            "es": "merienda"
          },
          {
            "en": "food allergy",
            "es": "alergia alimentaria"
          }
        ],
        "almacen": [
          {
            "en": "cafeteria",
            "es": "cafetería"
          },
          {
            "en": "thirty-minute break",
            "es": "descanso de treinta minutos"
          }
        ],
        "belleza": [
          {
            "en": "water or tea",
            "es": "agua o té"
          },
          {
            "en": "between clients",
            "es": "entre clientes"
          }
        ],
        "otro": [
          {
            "en": "coffee shop",
            "es": "cafetería"
          },
          {
            "en": "order number",
            "es": "número de pedido"
          }
        ]
      }
    },
    "consejo": {
      "titulo": "Usa «Can I have…» en vez de «Give me…»",
      "texto": "En español decimos «dame un café», pero traducirlo directo como «Give me a coffee» suena brusco en inglés. Usar «Can I have…» o «I would like…» con «please» al final suena natural y educado."
    },
    "dialogo": [
      {
        "quien": "Cajero",
        "en": "Next! What can I get for you?",
        "es": "¡Siguiente! ¿Qué le puedo servir?"
      },
      {
        "quien": "Tú",
        "en": "Hi, can I have a medium coffee and a chicken sandwich, please?",
        "es": "Hola, ¿me da un café mediano y un sándwich de pollo, por favor?"
      },
      {
        "quien": "Cajero",
        "en": "For here or to go?",
        "es": "¿Para aquí o para llevar?"
      },
      {
        "quien": "Tú",
        "en": "To go, please. And no mayo on the sandwich.",
        "es": "Para llevar, por favor. Y sin mayonesa en el sándwich."
      },
      {
        "quien": "Cajero",
        "en": "Got it. Anything else?",
        "es": "Entendido. ¿Algo más?"
      },
      {
        "quien": "Tú",
        "en": "That is all, thank you.",
        "es": "Eso es todo, gracias."
      }
    ],
    "podras": "Pedir tu comida y bebida exactamente como la quieres en un deli, cafetería o restaurante."
  },
  {
    "dia": 5,
    "unidadId": "unidad-1",
    "titulo": "Direcciones y el subway",
    "escena": {
      "lugar": "Una esquina en la ciudad rumbo a un trabajo nuevo",
      "situacion": "Te quedas sin batería en el teléfono camino a una dirección nueva. Preguntas en la calle cómo llegar a la estación y entiendes las indicaciones."
    },
    "frases": [
      {
        "en": "Excuse me, where is the nearest subway station?",
        "es": "Disculpe, ¿dónde está la estación de metro más cercana?"
      },
      {
        "en": "How do I get to Fifth Avenue?",
        "es": "¿Cómo llego a la Quinta Avenida?"
      },
      {
        "en": "Go straight for two blocks and turn left.",
        "es": "Siga recto dos cuadras y gire a la izquierda."
      },
      {
        "en": "Is it far from here?",
        "es": "¿Está lejos de aquí?"
      },
      {
        "en": "Does this train go uptown or downtown?",
        "es": "¿Este tren va hacia el norte o hacia el centro?"
      }
    ],
    "vocabulario": {
      "general": [
        {
          "en": "block",
          "es": "cuadra"
        },
        {
          "en": "corner",
          "es": "esquina"
        },
        {
          "en": "straight ahead",
          "es": "todo recto"
        },
        {
          "en": "crosswalk",
          "es": "cruce peatonal"
        }
      ],
      "porOficio": {
        "construccion": [
          {
            "en": "main entrance",
            "es": "entrada principal"
          },
          {
            "en": "site address",
            "es": "dirección de la obra"
          }
        ],
        "restaurante": [
          {
            "en": "back door",
            "es": "puerta trasera"
          },
          {
            "en": "nearby parking",
            "es": "estacionamiento cercano"
          }
        ],
        "delivery": [
          {
            "en": "apartment building",
            "es": "edificio de apartamentos"
          },
          {
            "en": "drop-off point",
            "es": "punto de entrega"
          }
        ],
        "limpieza": [
          {
            "en": "building lobby",
            "es": "vestíbulo del edificio"
          },
          {
            "en": "service elevator",
            "es": "elevador de servicio"
          }
        ],
        "tienda": [
          {
            "en": "shopping center",
            "es": "centro comercial"
          },
          {
            "en": "bus stop",
            "es": "parada de autobús"
          }
        ],
        "cuidado": [
          {
            "en": "school pickup",
            "es": "recogida en la escuela"
          },
          {
            "en": "playground",
            "es": "parque infantil"
          }
        ],
        "almacen": [
          {
            "en": "warehouse gate",
            "es": "portón del almacén"
          },
          {
            "en": "exit ramp",
            "es": "salida de autopista"
          }
        ],
        "belleza": [
          {
            "en": "salon location",
            "es": "ubicación del salón"
          },
          {
            "en": "second floor",
            "es": "segundo piso"
          }
        ],
        "otro": [
          {
            "en": "main street",
            "es": "calle principal"
          },
          {
            "en": "transfer",
            "es": "transbordo"
          }
        ]
      }
    },
    "consejo": {
      "titulo": "Confirma la dirección repitiendo el punto clave",
      "texto": "Cuando alguien te dé una dirección rápido, repite solo lo esencial: «Two blocks straight, then left?». La persona te dirá «Yes» o te corregirá al momento, y evitarás caminar en sentido contrario."
    },
    "dialogo": [
      {
        "quien": "Tú",
        "en": "Excuse me, how do I get to the subway station?",
        "es": "Disculpe, ¿cómo llego a la estación del metro?"
      },
      {
        "quien": "Vecina",
        "en": "Go straight two blocks and turn left at the corner.",
        "es": "Siga recto dos cuadras y gire a la izquierda en la esquina."
      },
      {
        "quien": "Tú",
        "en": "Two blocks straight, then left. Is it far?",
        "es": "Dos cuadras recto y luego a la izquierda. ¿Está lejos?"
      },
      {
        "quien": "Vecina",
        "en": "No, it is about three minutes walking.",
        "es": "No, son unos tres minutos caminando."
      },
      {
        "quien": "Tú",
        "en": "Thank you so much. Have a good day!",
        "es": "Muchas gracias. ¡Que tenga un buen día!"
      }
    ],
    "podras": "Pedir direcciones en la calle, entender indicaciones básicas y ubicarte en el metro o autobús."
  },
  {
    "dia": 6,
    "unidadId": "unidad-1",
    "titulo": "La hora y tu horario",
    "escena": {
      "lugar": "La oficina de tu encargado al cierre del turno",
      "situacion": "Mr. Carter publica el horario nuevo de la semana y cambia tu turno. Confirmas a qué hora entras, a qué hora sales y qué días trabajas."
    },
    "frases": [
      {
        "en": "What time do I start tomorrow?",
        "es": "¿A qué hora empiezo mañana?"
      },
      {
        "en": "I start at eight in the morning.",
        "es": "Empiezo a las ocho de la mañana."
      },
      {
        "en": "What time does my shift end?",
        "es": "¿A qué hora termina mi turno?"
      },
      {
        "en": "Can I work on Saturday too?",
        "es": "¿Puedo trabajar también el sábado?"
      },
      {
        "en": "Got it, see you on Monday at nine.",
        "es": "Entendido, nos vemos el lunes a las nueve."
      }
    ],
    "vocabulario": {
      "general": [
        {
          "en": "schedule",
          "es": "horario"
        },
        {
          "en": "shift",
          "es": "turno"
        },
        {
          "en": "day off",
          "es": "día libre"
        },
        {
          "en": "on time",
          "es": "a tiempo / puntual"
        }
      ],
      "porOficio": {
        "construccion": [
          {
            "en": "early call",
            "es": "entrada temprana"
          },
          {
            "en": "overtime",
            "es": "horas extra"
          }
        ],
        "restaurante": [
          {
            "en": "opening shift",
            "es": "turno de apertura"
          },
          {
            "en": "closing shift",
            "es": "turno de cierre"
          }
        ],
        "delivery": [
          {
            "en": "peak hours",
            "es": "horas pico"
          },
          {
            "en": "dinner rush",
            "es": "hora fuerte de cena"
          }
        ],
        "limpieza": [
          {
            "en": "morning route",
            "es": "ruta de la mañana"
          },
          {
            "en": "weekly visit",
            "es": "visita semanal"
          }
        ],
        "tienda": [
          {
            "en": "weekend shift",
            "es": "turno de fin de semana"
          },
          {
            "en": "clock in",
            "es": "marcar entrada"
          }
        ],
        "cuidado": [
          {
            "en": "drop-off time",
            "es": "hora de llegada"
          },
          {
            "en": "bedtime",
            "es": "hora de dormir"
          }
        ],
        "almacen": [
          {
            "en": "night shift",
            "es": "turno nocturno"
          },
          {
            "en": "clock out",
            "es": "marcar salida"
          }
        ],
        "belleza": [
          {
            "en": "first booking",
            "es": "primera cita"
          },
          {
            "en": "last client",
            "es": "último cliente"
          }
        ],
        "otro": [
          {
            "en": "workweek",
            "es": "semana laboral"
          },
          {
            "en": "availability",
            "es": "disponibilidad"
          }
        ]
      }
    },
    "consejo": {
      "titulo": "La puntualidad en EE. UU. significa llegar antes",
      "texto": "Si tu turno empieza a las 8:00 a. m., llegar 10 minutos antes para estar listo a las 8:00 en punto te hace destacar rápido. Si algún día vas a llegar tarde por tráfico o tren, avisa por mensaje antes de la hora de entrada."
    },
    "dialogo": [
      {
        "quien": "Mr. Carter",
        "en": "Here is the schedule for next week.",
        "es": "Aquí está el horario de la próxima semana."
      },
      {
        "quien": "Tú",
        "en": "Thank you. What time do I start tomorrow?",
        "es": "Gracias. ¿A qué hora empiezo mañana?"
      },
      {
        "quien": "Mr. Carter",
        "en": "You start at nine and finish at five.",
        "es": "Empiezas a las nueve y terminas a las cinco."
      },
      {
        "quien": "Tú",
        "en": "Sounds good. Can I also work on Saturday?",
        "es": "Perfecto. ¿También puedo trabajar el sábado?"
      },
      {
        "quien": "Mr. Carter",
        "en": "Yes, I can put you on the morning shift.",
        "es": "Sí, puedo ponerte en el turno de la mañana."
      }
    ],
    "podras": "Confirmar tu horario de entrada y salida, pedir turnos adicionales y acordar tus días libres."
  },
  {
    "dia": 7,
    "unidadId": "unidad-2",
    "titulo": "HITO 1 · Tu primera conversación completa",
    "escena": {
      "lugar": "La tienda en hora pico",
      "situacion": "Primera prueba completa: saludas a Mrs. Johnson, te presentas, le das el total, le indicas dónde queda la estación y confirmas tu turno de mañana con Mr. Carter."
    },
    "frases": [
      {
        "en": "Hello! My name is Carlos. How can I help you today?",
        "es": "¡Hola! Me llamo Carlos. ¿Cómo puedo ayudarle hoy?"
      },
      {
        "en": "The total is twenty-five dollars.",
        "es": "El total es veinticinco dólares."
      },
      {
        "en": "The station is two blocks straight ahead.",
        "es": "La estación está dos cuadras todo recto."
      },
      {
        "en": "Yes, I will be here tomorrow at nine.",
        "es": "Sí, estaré aquí mañana a las nueve."
      },
      {
        "en": "Thank you very much. Have a great day!",
        "es": "Muchas gracias. ¡Que tenga un excelente día!"
      }
    ],
    "vocabulario": {
      "general": [
        {
          "en": "conversation",
          "es": "conversación"
        },
        {
          "en": "greeting",
          "es": "saludo"
        },
        {
          "en": "total",
          "es": "total"
        },
        {
          "en": "tomorrow",
          "es": "mañana"
        }
      ],
      "porOficio": {
        "construccion": [
          {
            "en": "job finished",
            "es": "trabajo terminado"
          },
          {
            "en": "safe area",
            "es": "zona segura"
          }
        ],
        "restaurante": [
          {
            "en": "order ready",
            "es": "pedido listo"
          },
          {
            "en": "enjoy your meal",
            "es": "buen provecho"
          }
        ],
        "delivery": [
          {
            "en": "delivered on time",
            "es": "entregado a tiempo"
          },
          {
            "en": "thank you for your order",
            "es": "gracias por su pedido"
          }
        ],
        "limpieza": [
          {
            "en": "all clean",
            "es": "todo limpio"
          },
          {
            "en": "next visit",
            "es": "próxima visita"
          }
        ],
        "tienda": [
          {
            "en": "bagged and ready",
            "es": "embolsado y listo"
          },
          {
            "en": "come back soon",
            "es": "vuelva pronto"
          }
        ],
        "cuidado": [
          {
            "en": "good day",
            "es": "buen día"
          },
          {
            "en": "everything went well",
            "es": "todo salió bien"
          }
        ],
        "almacen": [
          {
            "en": "shift complete",
            "es": "turno completado"
          },
          {
            "en": "checklist done",
            "es": "lista revisada"
          }
        ],
        "belleza": [
          {
            "en": "ready to go",
            "es": "listo para salir"
          },
          {
            "en": "see you next month",
            "es": "nos vemos el próximo mes"
          }
        ],
        "otro": [
          {
            "en": "all set",
            "es": "todo listo"
          },
          {
            "en": "great work",
            "es": "buen trabajo"
          }
        ]
      }
    },
    "consejo": {
      "titulo": "No busques perfección: busca continuidad",
      "texto": "En una conversación real casi nadie recuerda si fallaste una palabra pequeña, pero sí recuerda si te quedaste en silencio. Si te trabas, respira y usa una frase corta que ya dominas como «Let me check» o «One moment, please»."
    },
    "dialogo": [
      {
        "quien": "Tú",
        "en": "Hello! My name is Carlos. How can I help you today?",
        "es": "¡Hola! Me llamo Carlos. ¿Cómo puedo ayudarle hoy?"
      },
      {
        "quien": "Mrs. Johnson",
        "en": "Hi Carlos! I will take this gift box. How much is it?",
        "es": "¡Hola Carlos! Me llevo esta caja de regalo. ¿Cuánto cuesta?"
      },
      {
        "quien": "Tú",
        "en": "The total is twenty-five dollars.",
        "es": "El total es veinticinco dólares."
      },
      {
        "quien": "Mrs. Johnson",
        "en": "Here is twenty-five dollars in cash. By the way, is the subway close?",
        "es": "Aquí tiene veinticinco dólares en efectivo. Por cierto, ¿el metro está cerca?"
      },
      {
        "quien": "Tú",
        "en": "Thank you. Here is your receipt. Yes, the subway is two blocks straight ahead; then turn left. Have a great day!",
        "es": "Gracias. Aquí tiene su recibo. Sí, el metro está dos cuadras todo recto; luego gire a la izquierda. ¡Que tenga un gran día!"
      }
    ],
    "podras": "Sostener una conversación completa de principio a fin uniendo saludo, precio, direcciones y despedida."
  },
  {
    "dia": 8,
    "unidadId": "unidad-2",
    "titulo": "Buscar trabajo: ¿están contratando?",
    "escena": {
      "lugar": "Un negocio local con letrero de empleo",
      "situacion": "Entras a preguntar si están contratando, cuentas brevemente que tienes experiencia y dejas tu nombre y número de teléfono."
    },
    "frases": [
      {
        "en": "Excuse me, are you hiring right now?",
        "es": "Disculpe, ¿están contratando ahora mismo?"
      },
      {
        "en": "I am looking for a full-time or part-time job.",
        "es": "Estoy buscando un trabajo de tiempo completo o medio tiempo."
      },
      {
        "en": "I have experience and I can start right away.",
        "es": "Tengo experiencia y puedo empezar de inmediato."
      },
      {
        "en": "Can I leave my name and phone number?",
        "es": "¿Puedo dejar mi nombre y número de teléfono?"
      },
      {
        "en": "Who should I ask for when I follow up?",
        "es": "¿Por quién debo preguntar cuando dé seguimiento?"
      }
    ],
    "vocabulario": {
      "general": [
        {
          "en": "hiring",
          "es": "contratando"
        },
        {
          "en": "application",
          "es": "solicitud de empleo"
        },
        {
          "en": "experience",
          "es": "experiencia"
        },
        {
          "en": "manager",
          "es": "gerente / encargado"
        }
      ],
      "porOficio": {
        "construccion": [
          {
            "en": "general labor",
            "es": "trabajo general de obra"
          },
          {
            "en": "OSHA card",
            "es": "tarjeta de seguridad OSHA"
          }
        ],
        "restaurante": [
          {
            "en": "dishwasher",
            "es": "lavaplatos"
          },
          {
            "en": "line cook",
            "es": "cocinero de línea"
          }
        ],
        "delivery": [
          {
            "en": "driver license",
            "es": "licencia de conducir"
          },
          {
            "en": "own bike",
            "es": "bicicleta propia"
          }
        ],
        "limpieza": [
          {
            "en": "commercial cleaning",
            "es": "limpieza comercial"
          },
          {
            "en": "references",
            "es": "referencias"
          }
        ],
        "tienda": [
          {
            "en": "stock clerk",
            "es": "acomodador de mercancía"
          },
          {
            "en": "customer service",
            "es": "atención al cliente"
          }
        ],
        "cuidado": [
          {
            "en": "childcare experience",
            "es": "experiencia cuidando niños"
          },
          {
            "en": "first aid",
            "es": "primeros auxilios"
          }
        ],
        "almacen": [
          {
            "en": "forklift",
            "es": "montacargas"
          },
          {
            "en": "packing",
            "es": "empaque"
          }
        ],
        "belleza": [
          {
            "en": "salon assistant",
            "es": "asistente de salón"
          },
          {
            "en": "portfolio",
            "es": "portafolio de trabajos"
          }
        ],
        "otro": [
          {
            "en": "open position",
            "es": "puesto disponible"
          },
          {
            "en": "resume",
            "es": "currículum"
          }
        ]
      }
    },
    "consejo": {
      "titulo": "Llega en horas tranquilas cuando pidas trabajo en persona",
      "texto": "Si vas a un restaurante o tienda a preguntar por empleo, evita la hora pico del almuerzo o la cena. Ir entre las 2:00 y las 4:00 p. m. aumenta mucho la probabilidad de que el manager tenga tiempo para escucharte."
    },
    "dialogo": [
      {
        "quien": "Tú",
        "en": "Good afternoon. Excuse me, are you hiring right now?",
        "es": "Buenas tardes. Disculpe, ¿están contratando ahora mismo?"
      },
      {
        "quien": "Encargado",
        "en": "Yes, we need someone for the morning shift. Do you have experience?",
        "es": "Sí, necesitamos a alguien para el turno de la mañana. ¿Tienes experiencia?"
      },
      {
        "quien": "Tú",
        "en": "Yes, I have two years of experience and I can start right away.",
        "es": "Sí, tengo dos años de experiencia y puedo empezar de inmediato."
      },
      {
        "quien": "Encargado",
        "en": "Great. Write down your name and phone number here.",
        "es": "Genial. Anota tu nombre y número de teléfono aquí."
      },
      {
        "quien": "Tú",
        "en": "Thank you. When is a good day to follow up?",
        "es": "Gracias. ¿Qué día es bueno para dar seguimiento?"
      }
    ],
    "podras": "Entrar a un negocio, preguntar si están contratando, destacar tu experiencia y dejar tu contacto."
  },
  {
    "dia": 9,
    "unidadId": "unidad-2",
    "titulo": "La entrevista corta",
    "escena": {
      "lugar": "La oficina pequeña del manager",
      "situacion": "Te llamaron para una entrevista de cinco minutos. Respondes las preguntas más frecuentes sobre tu experiencia, disponibilidad y forma de trabajar."
    },
    "frases": [
      {
        "en": "Tell me a little about your work experience.",
        "es": "Cuéntame un poco sobre tu experiencia laboral."
      },
      {
        "en": "I worked in a busy place for two years.",
        "es": "Trabajé en un lugar con mucho movimiento durante dos años."
      },
      {
        "en": "I am punctual, responsible, and a fast learner.",
        "es": "Soy puntual, responsable y aprendo rápido."
      },
      {
        "en": "I can work weekends and early shifts.",
        "es": "Puedo trabajar fines de semana y turnos tempranos."
      },
      {
        "en": "Thank you for your time and this opportunity.",
        "es": "Gracias por su tiempo y por esta oportunidad."
      }
    ],
    "vocabulario": {
      "general": [
        {
          "en": "interview",
          "es": "entrevista"
        },
        {
          "en": "reliable",
          "es": "confiable"
        },
        {
          "en": "fast learner",
          "es": "aprende rápido"
        },
        {
          "en": "availability",
          "es": "disponibilidad"
        }
      ],
      "porOficio": {
        "construccion": [
          {
            "en": "power tools",
            "es": "herramientas eléctricas"
          },
          {
            "en": "safety gear",
            "es": "equipo de seguridad"
          }
        ],
        "restaurante": [
          {
            "en": "food prep",
            "es": "preparación de alimentos"
          },
          {
            "en": "fast-paced kitchen",
            "es": "cocina rápida"
          }
        ],
        "delivery": [
          {
            "en": "on-time record",
            "es": "historial puntual"
          },
          {
            "en": "GPS navigation",
            "es": "navegación con GPS"
          }
        ],
        "limpieza": [
          {
            "en": "detail-oriented",
            "es": "detallista"
          },
          {
            "en": "deep cleaning",
            "es": "limpieza profunda"
          }
        ],
        "tienda": [
          {
            "en": "cash handling",
            "es": "manejo de caja"
          },
          {
            "en": "inventory",
            "es": "inventario"
          }
        ],
        "cuidado": [
          {
            "en": "patient",
            "es": "paciente"
          },
          {
            "en": "homework help",
            "es": "ayuda con tareas"
          }
        ],
        "almacen": [
          {
            "en": "heavy lifting",
            "es": "levantar carga pesada"
          },
          {
            "en": "order picking",
            "es": "surtido de pedidos"
          }
        ],
        "belleza": [
          {
            "en": "client care",
            "es": "trato al cliente"
          },
          {
            "en": "hygiene standards",
            "es": "normas de higiene"
          }
        ],
        "otro": [
          {
            "en": "team player",
            "es": "trabaja bien en equipo"
          },
          {
            "en": "strong work ethic",
            "es": "buena ética laboral"
          }
        ]
      }
    },
    "consejo": {
      "titulo": "En la entrevista habla de lo que resuelves, no solo de tu necesidad",
      "texto": "Muchos candidatos dicen «I need a job». Lo que convence a un manager en EE. UU. es escuchar qué problema le resuelves: llegar puntual, aprender rápido, trabajar bien bajo presión y cuidar a los clientes."
    },
    "dialogo": [
      {
        "quien": "Manager",
        "en": "Thanks for coming in. Tell me about your past work.",
        "es": "Gracias por venir. Cuéntame sobre tu trabajo anterior."
      },
      {
        "quien": "Tú",
        "en": "I worked two years in a busy kitchen. I did prep and helped with orders.",
        "es": "Trabajé dos años en una cocina con mucho movimiento. Hacía preparación y ayudaba con pedidos."
      },
      {
        "quien": "Manager",
        "en": "Can you work weekends?",
        "es": "¿Puedes trabajar fines de semana?"
      },
      {
        "quien": "Tú",
        "en": "Yes, I can work weekends and early mornings. I am punctual and learn fast.",
        "es": "Sí, puedo trabajar fines de semana y temprano en la mañana. Soy puntual y aprendo rápido."
      },
      {
        "quien": "Manager",
        "en": "That is what we need. I will call you tomorrow.",
        "es": "Eso es lo que necesitamos. Te llamo mañana."
      }
    ],
    "podras": "Responder las preguntas clave de una entrevista corta destacando tu experiencia y confiabilidad."
  },
  {
    "dia": 10,
    "unidadId": "unidad-2",
    "titulo": "Tu primer día: conocer al equipo",
    "escena": {
      "lugar": "El área de trabajo antes de abrir",
      "situacion": "Empiezas tu primer turno oficial. Rompes el hielo con tus compañeros, preguntas sus nombres y ofreces una mano desde el minuto uno."
    },
    "frases": [
      {
        "en": "Hi, I am new here. This is my first day.",
        "es": "Hola, soy nuevo aquí. Este es mi primer día."
      },
      {
        "en": "What is your name?",
        "es": "¿Cómo te llamas?"
      },
      {
        "en": "How long have you worked here?",
        "es": "¿Cuánto tiempo llevas trabajando aquí?"
      },
      {
        "en": "Where do we keep the extra supplies?",
        "es": "¿Dónde guardamos los materiales extra?"
      },
      {
        "en": "Let me help you with that.",
        "es": "Déjame ayudarte con eso."
      }
    ],
    "vocabulario": {
      "general": [
        {
          "en": "first day",
          "es": "primer día"
        },
        {
          "en": "locker",
          "es": "casillero"
        },
        {
          "en": "break room",
          "es": "sala de descanso"
        },
        {
          "en": "restroom",
          "es": "baño"
        }
      ],
      "porOficio": {
        "construccion": [
          {
            "en": "tool bag",
            "es": "bolsa de herramientas"
          },
          {
            "en": "hard hat",
            "es": "casco"
          }
        ],
        "restaurante": [
          {
            "en": "apron",
            "es": "delantal"
          },
          {
            "en": "walk-in cooler",
            "es": "cuarto frío"
          }
        ],
        "delivery": [
          {
            "en": "dispatch",
            "es": "despacho"
          },
          {
            "en": "insulated bag",
            "es": "bolsa térmica"
          }
        ],
        "limpieza": [
          {
            "en": "supply closet",
            "es": "clóset de limpieza"
          },
          {
            "en": "cart",
            "es": "carrito"
          }
        ],
        "tienda": [
          {
            "en": "stockroom",
            "es": "bodega trasera"
          },
          {
            "en": "name tag",
            "es": "gafete con nombre"
          }
        ],
        "cuidado": [
          {
            "en": "emergency numbers",
            "es": "números de emergencia"
          },
          {
            "en": "play area",
            "es": "zona de juegos"
          }
        ],
        "almacen": [
          {
            "en": "scanner",
            "es": "escáner"
          },
          {
            "en": "pallet jack",
            "es": "patín hidráulico"
          }
        ],
        "belleza": [
          {
            "en": "station",
            "es": "estación de trabajo"
          },
          {
            "en": "towel cabinet",
            "es": "gabinete de toallas"
          }
        ],
        "otro": [
          {
            "en": "badge",
            "es": "identificación"
          },
          {
            "en": "handbook",
            "es": "manual del empleado"
          }
        ]
      }
    },
    "consejo": {
      "titulo": "Ofrecer ayuda te integra más rápido que hablar perfecto",
      "texto": "En tu primer día, frases cortas como «Let me help you with that» o «Where should I put this?» muestran iniciativa. En EE. UU. los compañeros valoran muchísimo a quien no espera de brazos cruzados."
    },
    "dialogo": [
      {
        "quien": "Tú",
        "en": "Hi! I am new here. This is my first day. What is your name?",
        "es": "¡Hola! Soy nuevo aquí. Este es mi primer día. ¿Cómo te llamas?"
      },
      {
        "quien": "Sam",
        "en": "I am Sam. Welcome! How is it going so far?",
        "es": "Soy Sam. ¡Bienvenido! ¿Cómo vas hasta ahora?"
      },
      {
        "quien": "Tú",
        "en": "Great, thank you. How long have you worked here?",
        "es": "Muy bien, gracias. ¿Cuánto tiempo llevas trabajando aquí?"
      },
      {
        "quien": "Sam",
        "en": "Almost three years. Let me grab these boxes.",
        "es": "Casi tres años. Déjame agarrar estas cajas."
      },
      {
        "quien": "Tú",
        "en": "Let me help you with that. Where do they go?",
        "es": "Déjame ayudarte con eso. ¿Dónde van?"
      }
    ],
    "podras": "Romper el hielo con tus compañeros en tu primer día, ubicar tus cosas y ofrecer ayuda."
  },
  {
    "dia": 11,
    "unidadId": "unidad-2",
    "titulo": "Entender a tu jefe: las tareas",
    "escena": {
      "lugar": "El almacén y área de trabajo",
      "situacion": "Tu supervisor te da tres tareas seguidas y rápido. Confirmas el orden de prioridades, pides que repita si hace falta y avisas cuando terminas."
    },
    "frases": [
      {
        "en": "What do you want me to do first?",
        "es": "¿Qué quiere que haga primero?"
      },
      {
        "en": "Can you repeat that slowly, please?",
        "es": "¿Puede repetir eso despacio, por favor?"
      },
      {
        "en": "Do I finish this before my break?",
        "es": "¿Termino esto antes de mi descanso?"
      },
      {
        "en": "I am done with this task. What is next?",
        "es": "Ya terminé esta tarea. ¿Qué sigue?"
      },
      {
        "en": "Everything is clean and ready.",
        "es": "Todo está limpio y listo."
      }
    ],
    "vocabulario": {
      "general": [
        {
          "en": "priority",
          "es": "prioridad"
        },
        {
          "en": "checklist",
          "es": "lista de tareas"
        },
        {
          "en": "done",
          "es": "terminado"
        },
        {
          "en": "next task",
          "es": "siguiente tarea"
        }
      ],
      "porOficio": {
        "construccion": [
          {
            "en": "measure twice",
            "es": "medir dos veces"
          },
          {
            "en": "clear the debris",
            "es": "recoger escombros"
          }
        ],
        "restaurante": [
          {
            "en": "prep station",
            "es": "estación de preparación"
          },
          {
            "en": "wipe the counter",
            "es": "limpiar el mostrador"
          }
        ],
        "delivery": [
          {
            "en": "priority order",
            "es": "pedido prioritario"
          },
          {
            "en": "check the address",
            "es": "revisar la dirección"
          }
        ],
        "limpieza": [
          {
            "en": "sanitize",
            "es": "desinfectar"
          },
          {
            "en": "vacuum",
            "es": "pasar la aspiradora"
          }
        ],
        "tienda": [
          {
            "en": "restock shelves",
            "es": "rellenar estantes"
          },
          {
            "en": "price tags",
            "es": "etiquetas de precio"
          }
        ],
        "cuidado": [
          {
            "en": "nap time",
            "es": "hora de la siesta"
          },
          {
            "en": "tidy up toys",
            "es": "recoger juguetes"
          }
        ],
        "almacen": [
          {
            "en": "label the boxes",
            "es": "etiquetar las cajas"
          },
          {
            "en": "stack pallets",
            "es": "apilar tarimas"
          }
        ],
        "belleza": [
          {
            "en": "sanitize tools",
            "es": "esterilizar herramientas"
          },
          {
            "en": "prep the chair",
            "es": "preparar la silla"
          }
        ],
        "otro": [
          {
            "en": "deadline",
            "es": "hora límite"
          },
          {
            "en": "update",
            "es": "aviso de avance"
          }
        ]
      }
    },
    "consejo": {
      "titulo": "Nunca digas «Yes» si no entendiste la instrucción",
      "texto": "Un error muy común por pena es decir «Yes, yes» y luego hacer otra cosa. Los jefes prefieren mil veces escuchar «Just to be sure, first X and then Y?» antes de empezar que corregir un trabajo mal hecho."
    },
    "dialogo": [
      {
        "quien": "Mr. Carter",
        "en": "Please unpack these boxes, check the list, and wipe the counter.",
        "es": "Por favor desempaca estas cajas, revisa la lista y limpia el mostrador."
      },
      {
        "quien": "Tú",
        "en": "Just to be sure, what do you want me to do first?",
        "es": "Solo para asegurarme, ¿qué quiere que haga primero?"
      },
      {
        "quien": "Mr. Carter",
        "en": "Clean the counter first, then unpack the boxes.",
        "es": "Limpia el mostrador primero, luego desempaca las cajas."
      },
      {
        "quien": "Tú",
        "en": "Got it. Counter first, then boxes.",
        "es": "Entendido. Mostrador primero, luego cajas."
      },
      {
        "quien": "Mr. Carter",
        "en": "The counter looks great. Are the boxes ready too?",
        "es": "El mostrador se ve muy bien. ¿Las cajas también están listas?"
      },
      {
        "quien": "Tú",
        "en": "Mr. Carter, it is all ready. What is next?",
        "es": "Mr. Carter, ya está todo listo. ¿Qué sigue?"
      }
    ],
    "podras": "Confirmar instrucciones de tu supervisor, ordenar prioridades y avisar cuando termines cada tarea."
  },
  {
    "dia": 12,
    "unidadId": "unidad-2",
    "titulo": "Pedir ayuda y aclarar dudas",
    "escena": {
      "lugar": "Junto a tu compañero en medio del turno",
      "situacion": "Te toca usar una máquina o hacer un paso nuevo y no quieres equivocarte. Pides que te muestren una vez y confirmas si lo estás haciendo bien."
    },
    "frases": [
      {
        "en": "Can you help me for a second, please?",
        "es": "¿Puedes ayudarme un segundo, por favor?"
      },
      {
        "en": "I do not understand this part yet.",
        "es": "Todavía no entiendo esta parte."
      },
      {
        "en": "Can you show me how to do it once?",
        "es": "¿Puedes mostrarme cómo hacerlo una vez?"
      },
      {
        "en": "How do you say this in English?",
        "es": "¿Cómo se dice esto en inglés?"
      },
      {
        "en": "Am I doing it right like this?",
        "es": "¿Lo estoy haciendo bien así?"
      }
    ],
    "vocabulario": {
      "general": [
        {
          "en": "step",
          "es": "paso"
        },
        {
          "en": "mistake",
          "es": "error"
        },
        {
          "en": "example",
          "es": "ejemplo"
        },
        {
          "en": "careful",
          "es": "con cuidado"
        }
      ],
      "porOficio": {
        "construccion": [
          {
            "en": "level",
            "es": "nivel"
          },
          {
            "en": "safety lock",
            "es": "seguro de seguridad"
          }
        ],
        "restaurante": [
          {
            "en": "portion size",
            "es": "tamaño de porción"
          },
          {
            "en": "ticket",
            "es": "comanda / orden"
          }
        ],
        "delivery": [
          {
            "en": "gate code",
            "es": "código de entrada"
          },
          {
            "en": "support chat",
            "es": "chat de soporte"
          }
        ],
        "limpieza": [
          {
            "en": "wood cleaner",
            "es": "limpiador para madera"
          },
          {
            "en": "delicate surface",
            "es": "superficie delicada"
          }
        ],
        "tienda": [
          {
            "en": "register code",
            "es": "código de caja"
          },
          {
            "en": "return button",
            "es": "botón de devolución"
          }
        ],
        "cuidado": [
          {
            "en": "car seat",
            "es": "silla de auto"
          },
          {
            "en": "medicine dose",
            "es": "dosis indicada por los padres"
          }
        ],
        "almacen": [
          {
            "en": "barcode error",
            "es": "error de código"
          },
          {
            "en": "shelf number",
            "es": "número de estante"
          }
        ],
        "belleza": [
          {
            "en": "color formula",
            "es": "fórmula de tinte"
          },
          {
            "en": "timer",
            "es": "temporizador"
          }
        ],
        "otro": [
          {
            "en": "procedure",
            "es": "procedimiento"
          },
          {
            "en": "training",
            "es": "capacitación"
          }
        ]
      }
    },
    "consejo": {
      "titulo": "Pedir que te muestren una vez te hace subir más rápido",
      "texto": "Decir «Can you show me once? Then I will do it» demuestra responsabilidad y ganas de aprender bien. Anota en tu teléfono las 2 o 3 palabras nuevas que aprendas cada semana en tu puesto."
    },
    "dialogo": [
      {
        "quien": "Tú",
        "en": "Hey Ana, can you help me for a second, please?",
        "es": "Oye Ana, ¿puedes ayudarme un segundo, por favor?"
      },
      {
        "quien": "Ana",
        "en": "Sure! What do you need?",
        "es": "¡Claro! ¿Qué necesitas?"
      },
      {
        "quien": "Tú",
        "en": "I do not understand how to print this label. Can you show me once?",
        "es": "No entiendo cómo imprimir esta etiqueta. ¿Puedes mostrarme una vez?"
      },
      {
        "quien": "Ana",
        "en": "Easy. Press here, then hold this button.",
        "es": "Fácil. Presiona aquí y luego mantén este botón."
      },
      {
        "quien": "Tú",
        "en": "Like this? Great, now I got it. Thank you!",
        "es": "¿Así? Genial, ya lo entendí. ¡Gracias!"
      }
    ],
    "podras": "Pedir ayuda sin pena, solicitar una demostración rápida y verificar que estás haciendo bien el trabajo."
  },
  {
    "dia": 13,
    "unidadId": "unidad-3",
    "titulo": "Dinero: tu pago y tus horas",
    "escena": {
      "lugar": "La oficina de nómina / con tu encargado",
      "situacion": "Recibes tu cheque semanal y notas que faltan unas horas. Pides revisarlo con respeto y datos claros."
    },
    "frases": [
      {
        "en": "Excuse me, can we check my hours for this week?",
        "es": "Disculpe, ¿podemos revisar mis horas de esta semana?"
      },
      {
        "en": "I worked forty hours, including Saturday.",
        "es": "Trabajé cuarenta horas, incluido el sábado."
      },
      {
        "en": "I think there might be a small mistake on my paycheck.",
        "es": "Creo que podría haber un pequeño error en mi cheque."
      },
      {
        "en": "When do we receive direct deposit?",
        "es": "¿Cuándo recibimos el depósito directo?"
      },
      {
        "en": "Thank you for checking and fixing it.",
        "es": "Gracias por revisarlo y corregirlo."
      }
    ],
    "vocabulario": {
      "general": [
        {
          "en": "paycheck",
          "es": "cheque de pago"
        },
        {
          "en": "pay stub",
          "es": "talón de pago"
        },
        {
          "en": "hours worked",
          "es": "horas trabajadas"
        },
        {
          "en": "direct deposit",
          "es": "depósito directo"
        }
      ],
      "porOficio": {
        "construccion": [
          {
            "en": "daily rate",
            "es": "pago por día"
          },
          {
            "en": "timesheet",
            "es": "hoja de horas"
          }
        ],
        "restaurante": [
          {
            "en": "tip pool",
            "es": "reparto de propinas"
          },
          {
            "en": "hourly wage",
            "es": "salario por hora"
          }
        ],
        "delivery": [
          {
            "en": "base pay",
            "es": "pago base"
          },
          {
            "en": "mileage",
            "es": "millaje / distancia"
          }
        ],
        "limpieza": [
          {
            "en": "extra room",
            "es": "cuarto adicional"
          },
          {
            "en": "weekly invoice",
            "es": "cobro semanal"
          }
        ],
        "tienda": [
          {
            "en": "holiday pay",
            "es": "pago de feriado"
          },
          {
            "en": "time clock",
            "es": "reloj checador"
          }
        ],
        "cuidado": [
          {
            "en": "overtime hours",
            "es": "horas adicionales"
          },
          {
            "en": "agreed rate",
            "es": "tarifa acordada"
          }
        ],
        "almacen": [
          {
            "en": "shift differential",
            "es": "bono por turno nocturno"
          },
          {
            "en": "payroll",
            "es": "nómina"
          }
        ],
        "belleza": [
          {
            "en": "commission",
            "es": "comisión"
          },
          {
            "en": "booth rent",
            "es": "renta de silla"
          }
        ],
        "otro": [
          {
            "en": "deductions",
            "es": "descuentos"
          },
          {
            "en": "gross pay",
            "es": "pago bruto"
          }
        ]
      }
    },
    "consejo": {
      "titulo": "Cómo preguntar por tu cheque sin pelea",
      "texto": "Anota siempre tus horas de entrada y salida en tu teléfono cada día. Al revisar un cheque, hablar en tono tranquilo («Can we check my hours together?») con tus fechas anotadas suele resolver errores rápido. Las reglas de salario y horas extra varían según el estado y el tipo de empleo, así que conviene guardar tus talones de pago."
    },
    "dialogo": [
      {
        "quien": "Tú",
        "en": "Hi Mr. Carter, do you have a minute to check my paycheck?",
        "es": "Hola Mr. Carter, ¿tiene un minuto para revisar mi cheque?"
      },
      {
        "quien": "Mr. Carter",
        "en": "Sure. What is the issue?",
        "es": "Claro. ¿Cuál es el problema?"
      },
      {
        "quien": "Tú",
        "en": "I think there is a small mistake. I worked forty hours, including Saturday.",
        "es": "Creo que hay un pequeño error. Trabajé cuarenta horas, incluido el sábado."
      },
      {
        "quien": "Mr. Carter",
        "en": "Let me check the timesheet. You are right, Saturday is missing.",
        "es": "Déjame revisar la hoja de horas. Tienes razón, falta el sábado."
      },
      {
        "quien": "Tú",
        "en": "Thank you for checking. Will it be added to the next check?",
        "es": "Gracias por revisar. ¿Se agregará en el próximo pago?"
      }
    ],
    "podras": "Revisar tus horas trabajadas, señalar un error en tu pago con respeto y confirmar cuándo se corrige."
  },
  {
    "dia": 14,
    "unidadId": "unidad-3",
    "titulo": "HITO 2 · Hablar con tu jefe sin miedo",
    "escena": {
      "lugar": "La oficina de tu jefe al cierre de la segunda semana",
      "situacion": "Reunión corta con Mr. Carter: confirmas tus prioridades del día, pides aclaración en una tarea nueva y revisas tus horas de la semana con seguridad."
    },
    "frases": [
      {
        "en": "Good morning. What is the main priority today?",
        "es": "Buenos días. ¿Cuál es la prioridad principal hoy?"
      },
      {
        "en": "I can finish this before three o’clock.",
        "es": "Puedo terminar esto antes de las tres."
      },
      {
        "en": "Could you show me the new machine for a minute?",
        "es": "¿Podría mostrarme la máquina nueva un minuto?"
      },
      {
        "en": "I also wanted to confirm my hours for Friday.",
        "es": "También quería confirmar mis horas del viernes."
      },
      {
        "en": "Thank you for your time and feedback.",
        "es": "Gracias por su tiempo y sus comentarios."
      }
    ],
    "vocabulario": {
      "general": [
        {
          "en": "feedback",
          "es": "comentarios / retroalimentación"
        },
        {
          "en": "goal",
          "es": "meta"
        },
        {
          "en": "confirm",
          "es": "confirmar"
        },
        {
          "en": "progress",
          "es": "avance"
        }
      ],
      "porOficio": {
        "construccion": [
          {
            "en": "inspection",
            "es": "inspección"
          },
          {
            "en": "project timeline",
            "es": "calendario de obra"
          }
        ],
        "restaurante": [
          {
            "en": "inventory list",
            "es": "lista de insumos"
          },
          {
            "en": "specials",
            "es": "especiales del día"
          }
        ],
        "delivery": [
          {
            "en": "zone coverage",
            "es": "cobertura de zona"
          },
          {
            "en": "weekly summary",
            "es": "resumen semanal"
          }
        ],
        "limpieza": [
          {
            "en": "client notes",
            "es": "notas del cliente"
          },
          {
            "en": "quality check",
            "es": "revisión de calidad"
          }
        ],
        "tienda": [
          {
            "en": "sales goal",
            "es": "meta de ventas"
          },
          {
            "en": "floor plan",
            "es": "distribución de tienda"
          }
        ],
        "cuidado": [
          {
            "en": "weekly plan",
            "es": "plan semanal"
          },
          {
            "en": "parent update",
            "es": "resumen para los padres"
          }
        ],
        "almacen": [
          {
            "en": "shipping target",
            "es": "meta de envíos"
          },
          {
            "en": "safety check",
            "es": "revisión de seguridad"
          }
        ],
        "belleza": [
          {
            "en": "booking schedule",
            "es": "agenda de citas"
          },
          {
            "en": "product stock",
            "es": "inventario de productos"
          }
        ],
        "otro": [
          {
            "en": "check-in",
            "es": "reunión breve"
          },
          {
            "en": "next steps",
            "es": "próximos pasos"
          }
        ]
      }
    },
    "consejo": {
      "titulo": "Pide feedback antes de que te llamen la atención",
      "texto": "Preguntar de vez en cuando «Is there anything I can do better?» demuestra madurez profesional. En EE. UU. los jefes promueven antes a quien pregunta y mejora que a quien se esconde cuando duda."
    },
    "dialogo": [
      {
        "quien": "Tú",
        "en": "Good morning, Mr. Carter. What is the main priority today?",
        "es": "Buenos días, Mr. Carter. ¿Cuál es la prioridad principal hoy?"
      },
      {
        "quien": "Mr. Carter",
        "en": "Start with the new delivery, then check the front display.",
        "es": "Empieza con el pedido nuevo y luego revisa la vitrina del frente."
      },
      {
        "quien": "Tú",
        "en": "Got it. I can finish that before lunch. Could you show me the new scanner first?",
        "es": "Entendido. Puedo terminar antes del almuerzo. ¿Podría mostrarme el escáner nuevo primero?"
      },
      {
        "quien": "Mr. Carter",
        "en": "Of course. Also, your Friday hours are already updated.",
        "es": "Por supuesto. Además, tus horas del viernes ya están actualizadas."
      },
      {
        "quien": "Tú",
        "en": "Thank you very much. I appreciate it.",
        "es": "Muchas gracias. Lo aprecio mucho."
      }
    ],
    "podras": "Hablar con tu jefe con seguridad sobre tareas, dudas y horas en una conversación laboral completa."
  },
  {
    "dia": 15,
    "unidadId": "unidad-3",
    "titulo": "El landlord y la renta",
    "escena": {
      "lugar": "Tu apartamento",
      "situacion": "Hay una fuga de agua en el baño y se acerca el día de pagar la renta. Llamas o escribes al casero (landlord) para reportar el arreglo y pedir tu recibo."
    },
    "frases": [
      {
        "en": "Hello, there is a leak under the sink in apartment 3B.",
        "es": "Hola, hay una fuga debajo del lavamanos en el apartamento 3B."
      },
      {
        "en": "When can someone come to fix it?",
        "es": "¿Cuándo puede venir alguien a arreglarlo?"
      },
      {
        "en": "The front door lock is not working well.",
        "es": "La cerradura de la puerta principal no funciona bien."
      },
      {
        "en": "I am ready to pay the rent for this month.",
        "es": "Estoy listo para pagar la renta de este mes."
      },
      {
        "en": "Could you please give me a receipt?",
        "es": "¿Podría darme un recibo, por favor?"
      }
    ],
    "vocabulario": {
      "general": [
        {
          "en": "landlord",
          "es": "casero / propietario"
        },
        {
          "en": "lease",
          "es": "contrato de renta"
        },
        {
          "en": "leak",
          "es": "fuga / gotera"
        },
        {
          "en": "maintenance",
          "es": "mantenimiento"
        }
      ],
      "porOficio": {
        "construccion": [
          {
            "en": "pipe",
            "es": "tubería"
          },
          {
            "en": "wall damage",
            "es": "daño en la pared"
          }
        ],
        "restaurante": [
          {
            "en": "drain",
            "es": "desagüe"
          },
          {
            "en": "hot water",
            "es": "agua caliente"
          }
        ],
        "delivery": [
          {
            "en": "buzzer / intercom",
            "es": "timbre / intercomunicador"
          },
          {
            "en": "mailbox",
            "es": "buzón"
          }
        ],
        "limpieza": [
          {
            "en": "mold",
            "es": "moho"
          },
          {
            "en": "ventilation",
            "es": "ventilación"
          }
        ],
        "tienda": [
          {
            "en": "money order",
            "es": "giro postal"
          },
          {
            "en": "payment receipt",
            "es": "recibo de pago"
          }
        ],
        "cuidado": [
          {
            "en": "heating",
            "es": "calefacción"
          },
          {
            "en": "window lock",
            "es": "seguro de ventana"
          }
        ],
        "almacen": [
          {
            "en": "breaker box",
            "es": "caja de fusibles"
          },
          {
            "en": "lights out",
            "es": "sin luz"
          }
        ],
        "belleza": [
          {
            "en": "sink faucet",
            "es": "llave del lavabo"
          },
          {
            "en": "water pressure",
            "es": "presión de agua"
          }
        ],
        "otro": [
          {
            "en": "repair request",
            "es": "solicitud de reparación"
          },
          {
            "en": "due date",
            "es": "fecha límite"
          }
        ]
      }
    },
    "consejo": {
      "titulo": "Reporta los daños por mensaje y pide recibo de renta",
      "texto": "Aunque llames al landlord, conviene mandar también un mensaje breve con foto y fecha del daño para que quede constancia. Si pagas en efectivo o money order, pedir siempre un recibo te protege ante cualquier confusión; las normas de alquiler cambian según la ciudad o el estado."
    },
    "dialogo": [
      {
        "quien": "Tú",
        "en": "Hello Mr. Brooks, this is Carlos from apartment 3B.",
        "es": "Hola Mr. Brooks, soy Carlos del apartamento 3B."
      },
      {
        "quien": "Mr. Brooks",
        "en": "Hi Carlos. Everything okay?",
        "es": "Hola Carlos. ¿Todo bien?"
      },
      {
        "quien": "Tú",
        "en": "There is a water leak under the bathroom sink. Can someone fix it this week?",
        "es": "Hay una fuga de agua debajo del lavamanos del baño. ¿Puede alguien arreglarlo esta semana?"
      },
      {
        "quien": "Mr. Brooks",
        "en": "Yes, I will send the plumber on Thursday morning.",
        "es": "Sí, mandaré al plomero el jueves por la mañana."
      },
      {
        "quien": "Tú",
        "en": "Thank you. Also, I have the rent ready—could I get a receipt when I pay?",
        "es": "Gracias. También tengo lista la renta; ¿podría darme un recibo cuando pague?"
      }
    ],
    "podras": "Reportar problemas en tu apartamento al landlord, coordinar una reparación y pedir recibo de renta."
  },
  {
    "dia": 16,
    "unidadId": "unidad-3",
    "titulo": "En la tienda: tallas y cambios",
    "escena": {
      "lugar": "Una tienda de ropa y calzado",
      "situacion": "Compras botas de trabajo o ropa para tu familia. Preguntas por otra talla, pides probártelo y gestionas un cambio con recibo."
    },
    "frases": [
      {
        "en": "Do you have this in a medium size?",
        "es": "¿Tiene esto en talla mediana?"
      },
      {
        "en": "Can I try it on, please?",
        "es": "¿Puedo probármelo, por favor?"
      },
      {
        "en": "It is a little too tight for me.",
        "es": "Me queda un poco ajustado."
      },
      {
        "en": "I would like to exchange this for a larger size.",
        "es": "Quisiera cambiar esto por una talla más grande."
      },
      {
        "en": "Here is my receipt. What is the return policy?",
        "es": "Aquí está mi recibo. ¿Cuál es la política de devolución?"
      }
    ],
    "vocabulario": {
      "general": [
        {
          "en": "size",
          "es": "talla"
        },
        {
          "en": "fitting room",
          "es": "probador"
        },
        {
          "en": "exchange",
          "es": "cambio"
        },
        {
          "en": "refund",
          "es": "reembolso"
        }
      ],
      "porOficio": {
        "construccion": [
          {
            "en": "steel-toe boots",
            "es": "botas con punta de acero"
          },
          {
            "en": "work gloves",
            "es": "guantes de trabajo"
          }
        ],
        "restaurante": [
          {
            "en": "non-slip shoes",
            "es": "zapatos antideslizantes"
          },
          {
            "en": "black pants",
            "es": "pantalón negro"
          }
        ],
        "delivery": [
          {
            "en": "rain jacket",
            "es": "chaqueta para lluvia"
          },
          {
            "en": "thermal gloves",
            "es": "guantes térmicos"
          }
        ],
        "limpieza": [
          {
            "en": "comfortable sneakers",
            "es": "tenis cómodos"
          },
          {
            "en": "uniform shirt",
            "es": "camisa de uniforme"
          }
        ],
        "tienda": [
          {
            "en": "store credit",
            "es": "crédito de tienda"
          },
          {
            "en": "gift receipt",
            "es": "recibo de regalo"
          }
        ],
        "cuidado": [
          {
            "en": "kids size",
            "es": "talla infantil"
          },
          {
            "en": "winter coat",
            "es": "abrigo de invierno"
          }
        ],
        "almacen": [
          {
            "en": "back support belt",
            "es": "faja lumbar"
          },
          {
            "en": "safety vest",
            "es": "chaleco de seguridad"
          }
        ],
        "belleza": [
          {
            "en": "apron pocket",
            "es": "bolsillo de delantal"
          },
          {
            "en": "smock",
            "es": "bata de salón"
          }
        ],
        "otro": [
          {
            "en": "tag",
            "es": "etiqueta"
          },
          {
            "en": "warranty",
            "es": "garantía"
          }
        ]
      }
    },
    "consejo": {
      "titulo": "Guarda el recibo y pregunta por el plazo de devolución",
      "texto": "En la mayoría de tiendas en EE. UU. cambiar una talla es sencillo si conservas la etiqueta y el recibo dentro del plazo (a menudo 30 días, según la tienda). Preguntar «Can I exchange it if it does not fit?» antes de pagar te ahorra sorpresas."
    },
    "dialogo": [
      {
        "quien": "Tú",
        "en": "Excuse me, do you have these work boots in size nine?",
        "es": "Disculpe, ¿tiene estas botas de trabajo en talla nueve?"
      },
      {
        "quien": "Vendedora",
        "en": "Let me check in the back. Yes, here is a size nine.",
        "es": "Déjeme revisar atrás. Sí, aquí tiene talla nueve."
      },
      {
        "quien": "Tú",
        "en": "Thank you. Can I try them on?",
        "es": "Gracias. ¿Me las puedo probar?"
      },
      {
        "quien": "Vendedora",
        "en": "Of course. How do they feel?",
        "es": "Claro. ¿Cómo las siente?"
      },
      {
        "quien": "Tú",
        "en": "They fit great. I will take them, thank you.",
        "es": "Me quedan muy bien. Me las llevo, gracias."
      }
    ],
    "podras": "Pedir tallas, probarte ropa o calzado de trabajo y hacer cambios o devoluciones en inglés."
  },
  {
    "dia": 17,
    "unidadId": "unidad-3",
    "titulo": "El médico y la farmacia",
    "escena": {
      "lugar": "La clínica comunitaria y la farmacia",
      "situacion": "Te sientes mal o te lastimaste en el turno. Explicas tus síntomas con claridad, pides un intérprete si lo necesitas y recoges tu medicina."
    },
    "frases": [
      {
        "en": "I do not feel well. I need to see a doctor.",
        "es": "No me siento bien. Necesito ver a un médico."
      },
      {
        "en": "My back hurts since yesterday.",
        "es": "Me duele la espalda desde ayer."
      },
      {
        "en": "I hurt my hand at work and need to report it.",
        "es": "Me lastimé la mano en el trabajo y necesito reportarlo."
      },
      {
        "en": "Do you have a Spanish interpreter available?",
        "es": "¿Tienen un intérprete de español disponible?"
      },
      {
        "en": "How many times a day should I take this medicine?",
        "es": "¿Cuántas veces al día debo tomar esta medicina?"
      }
    ],
    "vocabulario": {
      "general": [
        {
          "en": "pain",
          "es": "dolor"
        },
        {
          "en": "fever",
          "es": "fiebre"
        },
        {
          "en": "prescription",
          "es": "receta médica"
        },
        {
          "en": "pharmacy",
          "es": "farmacia"
        }
      ],
      "porOficio": {
        "construccion": [
          {
            "en": "work injury",
            "es": "lesión laboral"
          },
          {
            "en": "first-aid kit",
            "es": "botiquín de primeros auxilios"
          }
        ],
        "restaurante": [
          {
            "en": "burn",
            "es": "quemadura"
          },
          {
            "en": "cut",
            "es": "cortadura"
          }
        ],
        "delivery": [
          {
            "en": "sprained ankle",
            "es": "tobillo torcido"
          },
          {
            "en": "accident report",
            "es": "reporte de accidente"
          }
        ],
        "limpieza": [
          {
            "en": "skin irritation",
            "es": "irritación en la piel"
          },
          {
            "en": "allergic reaction",
            "es": "reacción alérgica"
          }
        ],
        "tienda": [
          {
            "en": "sore feet",
            "es": "dolor de pies"
          },
          {
            "en": "sick day",
            "es": "día por enfermedad"
          }
        ],
        "cuidado": [
          {
            "en": "thermometer",
            "es": "termómetro"
          },
          {
            "en": "pediatrician",
            "es": "pediatra"
          }
        ],
        "almacen": [
          {
            "en": "lower back pain",
            "es": "dolor lumbar"
          },
          {
            "en": "incident form",
            "es": "formulario de incidente"
          }
        ],
        "belleza": [
          {
            "en": "wrist pain",
            "es": "dolor de muñeca"
          },
          {
            "en": "ventilation mask",
            "es": "mascarilla"
          }
        ],
        "otro": [
          {
            "en": "clinic",
            "es": "clínica"
          },
          {
            "en": "appointment",
            "es": "cita médica"
          }
        ]
      }
    },
    "consejo": {
      "titulo": "Reportar una lesión y pedir intérprete en la clínica",
      "texto": "Si te lastimas trabajando, suele ser recomendable avisar a tu supervisor cuanto antes y pedir que quede registrado el incidente. En muchas clínicas y hospitales en EE. UU. puedes pedir un intérprete en español («Spanish interpreter, please») para entender bien tu diagnóstico y cómo tomar la medicina; ante cualquier emergencia médica, busca atención profesional de inmediato."
    },
    "dialogo": [
      {
        "quien": "Recepcionista",
        "en": "Hello, how can I help you today?",
        "es": "Hola, ¿cómo puedo ayudarle hoy?"
      },
      {
        "quien": "Tú",
        "en": "Hi, I hurt my wrist at work yesterday and it still hurts.",
        "es": "Hola, me lastimé la muñeca en el trabajo ayer y todavía me duele."
      },
      {
        "quien": "Recepcionista",
        "en": "Okay, please fill out this form. Do you need a Spanish interpreter?",
        "es": "De acuerdo, llene este formulario. ¿Necesita un intérprete de español?"
      },
      {
        "quien": "Tú",
        "en": "Yes, please, that would help a lot.",
        "es": "Sí, por favor, eso ayudaría mucho."
      },
      {
        "quien": "Recepcionista",
        "en": "No problem, the doctor will see you soon.",
        "es": "Sin problema, el médico lo atenderá pronto."
      }
    ],
    "podras": "Explicar dónde te duele, reportar una lesión laboral básica, pedir intérprete y entender indicaciones de farmacia."
  },
  {
    "dia": 18,
    "unidadId": "unidad-3",
    "titulo": "Hablar por teléfono",
    "escena": {
      "lugar": "Una llamada telefónica sin poder ver la cara del otro",
      "situacion": "Suena el teléfono y hablan rápido. Contestas con seguridad, pides que hablen más despacio, confirmas el mensaje y devuelves la llamada."
    },
    "frases": [
      {
        "en": "Hello, this is Carlos speaking.",
        "es": "Hola, habla Carlos."
      },
      {
        "en": "Could you speak a little more slowly, please?",
        "es": "¿Podría hablar un poco más despacio, por favor?"
      },
      {
        "en": "Sorry, the signal is bad. Could you repeat that?",
        "es": "Disculpe, la señal está mala. ¿Podría repetir eso?"
      },
      {
        "en": "Can I take a message for him?",
        "es": "¿Puedo tomar un mensaje para él?"
      },
      {
        "en": "I will call you back in ten minutes.",
        "es": "Le devuelvo la llamada en diez minutos."
      }
    ],
    "vocabulario": {
      "general": [
        {
          "en": "voicemail",
          "es": "buzón de voz"
        },
        {
          "en": "callback",
          "es": "llamada de vuelta"
        },
        {
          "en": "extension",
          "es": "extensión"
        },
        {
          "en": "spell it",
          "es": "deletrearlo"
        }
      ],
      "porOficio": {
        "construccion": [
          {
            "en": "material delivery",
            "es": "entrega de materiales"
          },
          {
            "en": "site contact",
            "es": "contacto de obra"
          }
        ],
        "restaurante": [
          {
            "en": "phone order",
            "es": "pedido por teléfono"
          },
          {
            "en": "reservation",
            "es": "reservación"
          }
        ],
        "delivery": [
          {
            "en": "customer call",
            "es": "llamada al cliente"
          },
          {
            "en": "I am outside",
            "es": "estoy afuera"
          }
        ],
        "limpieza": [
          {
            "en": "reschedule",
            "es": "reprogramar cita"
          },
          {
            "en": "key pickup",
            "es": "recoger llave"
          }
        ],
        "tienda": [
          {
            "en": "in stock",
            "es": "disponible en tienda"
          },
          {
            "en": "store hours",
            "es": "horario de la tienda"
          }
        ],
        "cuidado": [
          {
            "en": "running late",
            "es": "llegar tarde"
          },
          {
            "en": "parent call",
            "es": "llamada de los padres"
          }
        ],
        "almacen": [
          {
            "en": "truck arrival",
            "es": "llegada del camión"
          },
          {
            "en": "tracking number",
            "es": "número de rastreo"
          }
        ],
        "belleza": [
          {
            "en": "confirm appointment",
            "es": "confirmar cita"
          },
          {
            "en": "cancelation",
            "es": "cancelación"
          }
        ],
        "otro": [
          {
            "en": "hold on",
            "es": "espere un momento"
          },
          {
            "en": "wrong number",
            "es": "número equivocado"
          }
        ]
      }
    },
    "consejo": {
      "titulo": "Pide que deletreen o manden texto si es un dato importante",
      "texto": "Por teléfono todos nos ponemos nerviosos al principio porque no hay gestos. Decir «Could you please text me the address so I get it right?» es completamente normal y profesional en EE. UU."
    },
    "dialogo": [
      {
        "quien": "Tú",
        "en": "Hello, this is Carlos speaking. How can I help you?",
        "es": "Hola, habla Carlos. ¿Cómo puedo ayudarle?"
      },
      {
        "quien": "Cliente",
        "en": "Hi, is Mr. Carter there? I need to confirm tomorrow’s order.",
        "es": "Hola, ¿está Mr. Carter? Necesito confirmar el pedido de mañana."
      },
      {
        "quien": "Tú",
        "en": "He is busy right now. Could you speak slowly? I can take a message.",
        "es": "Está ocupado ahora mismo. ¿Podría hablar despacio? Puedo tomar un mensaje."
      },
      {
        "quien": "Cliente",
        "en": "Sure. Tell him Mark called about order 204.",
        "es": "Claro. Dígale que llamó Mark por el pedido 204."
      },
      {
        "quien": "Tú",
        "en": "Got it, Mark, order 204. He will call you back shortly.",
        "es": "Entendido, Mark, pedido 204. Le devolverá la llamada pronto."
      }
    ],
    "podras": "Contestar llamadas en inglés, pedir que hablen más despacio, anotar un mensaje y devolver una llamada."
  },
  {
    "dia": 19,
    "unidadId": "unidad-4",
    "titulo": "Problemas: quejarte y resolver",
    "escena": {
      "lugar": "Atención al cliente (cuando el problema te pasa a ti)",
      "situacion": "Te cobraron de más o un pedido llegó incompleto. Explicas el error con calma, pides una solución concreta y consigues que lo corrijan."
    },
    "frases": [
      {
        "en": "Excuse me, there is a problem with my order.",
        "es": "Disculpe, hay un problema con mi pedido."
      },
      {
        "en": "I was charged twice on my card.",
        "es": "Me cobraron dos veces en mi tarjeta."
      },
      {
        "en": "This item arrived damaged.",
        "es": "Este artículo llegó dañado."
      },
      {
        "en": "Could you replace it or give me a refund?",
        "es": "¿Podrían reemplazarlo o darme un reembolso?"
      },
      {
        "en": "Thank you for helping me solve this.",
        "es": "Gracias por ayudarme a resolver esto."
      }
    ],
    "vocabulario": {
      "general": [
        {
          "en": "damaged",
          "es": "dañado"
        },
        {
          "en": "missing item",
          "es": "artículo faltante"
        },
        {
          "en": "replacement",
          "es": "reemplazo"
        },
        {
          "en": "double charge",
          "es": "doble cobro"
        }
      ],
      "porOficio": {
        "construccion": [
          {
            "en": "wrong material",
            "es": "material equivocado"
          },
          {
            "en": "supplier",
            "es": "proveedor"
          }
        ],
        "restaurante": [
          {
            "en": "wrong dish",
            "es": "platillo equivocado"
          },
          {
            "en": "cold food",
            "es": "comida fría"
          }
        ],
        "delivery": [
          {
            "en": "missing bag",
            "es": "bolsa faltante"
          },
          {
            "en": "wrong address",
            "es": "dirección incorrecta"
          }
        ],
        "limpieza": [
          {
            "en": "broken bottle",
            "es": "botella rota"
          },
          {
            "en": "equipment issue",
            "es": "falla de equipo"
          }
        ],
        "tienda": [
          {
            "en": "price mismatch",
            "es": "diferencia de precio"
          },
          {
            "en": "defective",
            "es": "defectuoso"
          }
        ],
        "cuidado": [
          {
            "en": "billing error",
            "es": "error de cobro"
          },
          {
            "en": "schedule mix-up",
            "es": "confusión de horario"
          }
        ],
        "almacen": [
          {
            "en": "damaged pallet",
            "es": "tarima dañada"
          },
          {
            "en": "claim",
            "es": "reclamo"
          }
        ],
        "belleza": [
          {
            "en": "wrong shade",
            "es": "tono equivocado"
          },
          {
            "en": "vendor",
            "es": "distribuidor"
          }
        ],
        "otro": [
          {
            "en": "case number",
            "es": "número de caso"
          },
          {
            "en": "solution",
            "es": "solución"
          }
        ]
      }
    },
    "consejo": {
      "titulo": "Firme y educado consigue más que molesto",
      "texto": "En servicio al cliente en EE. UU., el empleado que te atiende suele poder aprobarte un cambio o reembolso rápido si explicas el problema con hechos y sin levantar la voz: «I know it was a mistake, how can we fix it today?»."
    },
    "dialogo": [
      {
        "quien": "Tú",
        "en": "Hi, excuse me. There is a problem with my order.",
        "es": "Hola, disculpe. Hay un problema con mi pedido."
      },
      {
        "quien": "Agente",
        "en": "I am sorry to hear that. What happened?",
        "es": "Lamento escuchar eso. ¿Qué pasó?"
      },
      {
        "quien": "Tú",
        "en": "I ordered two jackets, but only one came in the box. Here is the receipt.",
        "es": "Pedí dos chaquetas, pero solo vino una en la caja. Aquí está el recibo."
      },
      {
        "quien": "Agente",
        "en": "Let me check. I can send the second one or refund it today.",
        "es": "Déjeme revisar. Puedo enviar la segunda o reembolsarla hoy."
      },
      {
        "quien": "Tú",
        "en": "Please send the second one. Thank you for fixing it so fast.",
        "es": "Por favor envíe la segunda. Gracias por resolverlo tan rápido."
      }
    ],
    "podras": "Reportar un cobro incorrecto o un pedido incompleto y pedir reemplazo o reembolso con claridad."
  },
  {
    "dia": 20,
    "unidadId": "unidad-4",
    "titulo": "Contar tu día: el pasado",
    "escena": {
      "lugar": "En el descanso o al salir del turno con compañeros",
      "situacion": "Un compañero te pregunta cómo estuvo tu día o qué hiciste ayer. Cuentas acciones en pasado de forma natural para conectar con la gente."
    },
    "frases": [
      {
        "en": "Yesterday I worked a ten-hour shift.",
        "es": "Ayer trabajé un turno de diez horas."
      },
      {
        "en": "We finished early and cleaned everything.",
        "es": "Terminamos temprano y limpiamos todo."
      },
      {
        "en": "After work, I went to the supermarket.",
        "es": "Después del trabajo fui al supermercado."
      },
      {
        "en": "I was tired, but it was a productive day.",
        "es": "Estaba cansado, pero fue un día productivo."
      },
      {
        "en": "How was your weekend?",
        "es": "¿Cómo estuvo tu fin de semana?"
      }
    ],
    "vocabulario": {
      "general": [
        {
          "en": "yesterday",
          "es": "ayer"
        },
        {
          "en": "last week",
          "es": "la semana pasada"
        },
        {
          "en": "busy",
          "es": "ocupado / movido"
        },
        {
          "en": "productive",
          "es": "productivo"
        }
      ],
      "porOficio": {
        "construccion": [
          {
            "en": "finished the framing",
            "es": "terminé el armado"
          },
          {
            "en": "poured concrete",
            "es": "echamos concreto"
          }
        ],
        "restaurante": [
          {
            "en": "packed house",
            "es": "local lleno"
          },
          {
            "en": "good tips",
            "es": "buenas propinas"
          }
        ],
        "delivery": [
          {
            "en": "twenty deliveries",
            "es": "veinte entregas"
          },
          {
            "en": "heavy traffic",
            "es": "tráfico pesado"
          }
        ],
        "limpieza": [
          {
            "en": "cleaned three houses",
            "es": "limpié tres casas"
          },
          {
            "en": "spotless",
            "es": "impecable"
          }
        ],
        "tienda": [
          {
            "en": "big sale",
            "es": "gran venta"
          },
          {
            "en": "closed the register",
            "es": "cerré la caja"
          }
        ],
        "cuidado": [
          {
            "en": "went to the park",
            "es": "fuimos al parque"
          },
          {
            "en": "read a story",
            "es": "leímos un cuento"
          }
        ],
        "almacen": [
          {
            "en": "loaded two trucks",
            "es": "cargamos dos camiones"
          },
          {
            "en": "cleared the dock",
            "es": "despejamos el muelle"
          }
        ],
        "belleza": [
          {
            "en": "booked all day",
            "es": "agenda llena todo el día"
          },
          {
            "en": "happy client",
            "es": "clienta feliz"
          }
        ],
        "otro": [
          {
            "en": "long day",
            "es": "día largo"
          },
          {
            "en": "good progress",
            "es": "buen avance"
          }
        ]
      }
    },
    "consejo": {
      "titulo": "La charla corta («small talk») abre puertas en EE. UU.",
      "texto": "Preguntar «How was your weekend?» o responder en 2 frases sobre tu día crea cercanía con compañeros y jefes. Esa confianza diaria muchas veces es la que hace que piensen en ti cuando surge un puesto mejor."
    },
    "dialogo": [
      {
        "quien": "Ana",
        "en": "Hey Carlos! How was your shift yesterday?",
        "es": "¡Hola Carlos! ¿Cómo estuvo tu turno ayer?"
      },
      {
        "quien": "Tú",
        "en": "It was very busy! I worked ten hours, but we finished everything on time.",
        "es": "¡Estuvo muy movido! Trabajé diez horas, pero terminamos todo a tiempo."
      },
      {
        "quien": "Ana",
        "en": "Nice! What did you do after work?",
        "es": "¡Bien! ¿Qué hiciste después del trabajo?"
      },
      {
        "quien": "Tú",
        "en": "I went to the store, cooked dinner, and rested. How was your weekend?",
        "es": "Fui a la tienda, cociné la cena y descansé. ¿Cómo estuvo tu fin de semana?"
      },
      {
        "quien": "Ana",
        "en": "Pretty good, I spent time with my family.",
        "es": "Bastante bien, pasé tiempo con mi familia."
      }
    ],
    "podras": "Contar cómo estuvo tu día o tu semana pasada en inglés y mantener una charla natural con tu equipo."
  },
  {
    "dia": 21,
    "unidadId": "unidad-4",
    "titulo": "HITO 3 · Contar tu historia",
    "escena": {
      "lugar": "Una conversación real con un cliente o posible empleador",
      "situacion": "Cuentas en cinco frases claras de dónde eres, qué experiencia traes, qué haces hoy y cuál es tu meta para crecer."
    },
    "frases": [
      {
        "en": "I am from Mexico and I moved here to build a better future.",
        "es": "Soy de México y me mudé aquí para construir un mejor futuro."
      },
      {
        "en": "Before this, I worked in a restaurant for two years.",
        "es": "Antes de esto, trabajé en un restaurante durante dos años."
      },
      {
        "en": "Now I work hard and I am learning English every day.",
        "es": "Ahora trabajo duro y estoy aprendiendo inglés todos los días."
      },
      {
        "en": "My goal is to grow and take on more responsibility.",
        "es": "Mi meta es crecer y asumir más responsabilidad."
      },
      {
        "en": "I am proud of how far I have come.",
        "es": "Estoy orgulloso de lo lejos que he llegado."
      }
    ],
    "vocabulario": {
      "general": [
        {
          "en": "background",
          "es": "trayectoria / origen"
        },
        {
          "en": "responsibility",
          "es": "responsabilidad"
        },
        {
          "en": "proud",
          "es": "orgulloso"
        },
        {
          "en": "future",
          "es": "futuro"
        }
      ],
      "porOficio": {
        "construccion": [
          {
            "en": "skilled trade",
            "es": "oficio especializado"
          },
          {
            "en": "crew leader",
            "es": "líder de cuadrilla"
          }
        ],
        "restaurante": [
          {
            "en": "shift manager",
            "es": "encargado de turno"
          },
          {
            "en": "hospitality",
            "es": "hospitalidad"
          }
        ],
        "delivery": [
          {
            "en": "own business",
            "es": "negocio propio"
          },
          {
            "en": "commercial driver",
            "es": "chofer comercial"
          }
        ],
        "limpieza": [
          {
            "en": "own clients",
            "es": "clientes propios"
          },
          {
            "en": "cleaning company",
            "es": "empresa de limpieza"
          }
        ],
        "tienda": [
          {
            "en": "assistant manager",
            "es": "subgerente"
          },
          {
            "en": "top seller",
            "es": "mejor vendedor"
          }
        ],
        "cuidado": [
          {
            "en": "trusted caregiver",
            "es": "cuidador de confianza"
          },
          {
            "en": "certification",
            "es": "certificación"
          }
        ],
        "almacen": [
          {
            "en": "inventory lead",
            "es": "encargado de inventario"
          },
          {
            "en": "logistics",
            "es": "logística"
          }
        ],
        "belleza": [
          {
            "en": "own chair",
            "es": "propia estación / silla"
          },
          {
            "en": "regular clients",
            "es": "clientes fijos"
          }
        ],
        "otro": [
          {
            "en": "career goal",
            "es": "meta profesional"
          },
          {
            "en": "growth",
            "es": "crecimiento"
          }
        ]
      }
    },
    "consejo": {
      "titulo": "Tu historia de esfuerzo es una fortaleza",
      "texto": "Cuando cuentes tu historia en entrevistas o con clientes, enfócate en tu constancia: aprender inglés mientras trabajas habla de disciplina y empuje. Cuatro o cinco frases sinceras causan una impresión excelente."
    },
    "dialogo": [
      {
        "quien": "Cliente",
        "en": "You speak really clear English! Where are you from?",
        "es": "¡Hablas un inglés muy claro! ¿De dónde eres?"
      },
      {
        "quien": "Tú",
        "en": "Thank you! I am from Mexico. I moved here to build a better future for my family.",
        "es": "¡Gracias! Soy de México. Me mudé aquí para construir un mejor futuro para mi familia."
      },
      {
        "quien": "Cliente",
        "en": "Have you worked here long?",
        "es": "¿Llevas mucho tiempo trabajando aquí?"
      },
      {
        "quien": "Tú",
        "en": "Before this I worked in a kitchen for two years. Now I study English every day to grow.",
        "es": "Antes de esto trabajé en una cocina dos años. Ahora estudio inglés cada día para crecer."
      },
      {
        "quien": "Cliente",
        "en": "That is awesome. Keep going!",
        "es": "Eso es genial. ¡Sigue adelante!"
      }
    ],
    "podras": "Contar tu historia personal y laboral en inglés en menos de un minuto con orgullo y claridad."
  },
  {
    "dia": 22,
    "unidadId": "unidad-4",
    "titulo": "Atender y vender: recomendar",
    "escena": {
      "lugar": "Frente a un cliente indeciso",
      "situacion": "Un cliente duda entre dos opciones. Le recomiendas la que mejor se ajusta a su necesidad y explicas el beneficio en inglés."
    },
    "frases": [
      {
        "en": "What do you recommend for daily use?",
        "es": "¿Qué recomienda para uso diario?"
      },
      {
        "en": "I recommend this one because it lasts much longer.",
        "es": "Le recomiendo este porque dura mucho más."
      },
      {
        "en": "This option is very popular with our customers.",
        "es": "Esta opción es muy popular entre nuestros clientes."
      },
      {
        "en": "If you want better value, this pack saves you money.",
        "es": "Si busca mejor valor, este paquete le ahorra dinero."
      },
      {
        "en": "Would you like to add anything else today?",
        "es": "¿Le gustaría agregar algo más hoy?"
      }
    ],
    "vocabulario": {
      "general": [
        {
          "en": "recommend",
          "es": "recomendar"
        },
        {
          "en": "quality",
          "es": "calidad"
        },
        {
          "en": "best seller",
          "es": "más vendido"
        },
        {
          "en": "value",
          "es": "valor / rendimiento"
        }
      ],
      "porOficio": {
        "construccion": [
          {
            "en": "durable finish",
            "es": "acabado duradero"
          },
          {
            "en": "waterproof",
            "es": "impermeable"
          }
        ],
        "restaurante": [
          {
            "en": "house special",
            "es": "especial de la casa"
          },
          {
            "en": "freshly made",
            "es": "recién hecho"
          }
        ],
        "delivery": [
          {
            "en": "faster route",
            "es": "ruta más rápida"
          },
          {
            "en": "extra care",
            "es": "cuidado extra"
          }
        ],
        "limpieza": [
          {
            "en": "eco-friendly",
            "es": "ecológico / suave"
          },
          {
            "en": "deep clean package",
            "es": "paquete de limpieza profunda"
          }
        ],
        "tienda": [
          {
            "en": "bundle deal",
            "es": "oferta en paquete"
          },
          {
            "en": "new arrival",
            "es": "recién llegado"
          }
        ],
        "cuidado": [
          {
            "en": "educational activity",
            "es": "actividad educativa"
          },
          {
            "en": "healthy snack",
            "es": "merienda saludable"
          }
        ],
        "almacen": [
          {
            "en": "bulk order",
            "es": "pedido al mayoreo"
          },
          {
            "en": "priority shipping",
            "es": "envío prioritario"
          }
        ],
        "belleza": [
          {
            "en": "hair treatment",
            "es": "tratamiento capilar"
          },
          {
            "en": "long-lasting",
            "es": "de larga duración"
          }
        ],
        "otro": [
          {
            "en": "upgrade",
            "es": "mejora de servicio"
          },
          {
            "en": "benefit",
            "es": "beneficio"
          }
        ]
      }
    },
    "consejo": {
      "titulo": "Recomendar bien sube tus propinas y tus ventas",
      "texto": "En vez de decir solo «It is good», da una razón concreta: «It is fresh», «It lasts longer» o «It saves you ten dollars». El cliente siente que lo estás cuidando, no presionando."
    },
    "dialogo": [
      {
        "quien": "Cliente",
        "en": "I cannot decide between these two. What do you recommend?",
        "es": "No me decido entre estos dos. ¿Qué recomienda?"
      },
      {
        "quien": "Tú",
        "en": "I recommend this one. It is very popular and lasts much longer.",
        "es": "Le recomiendo este. Es muy popular y dura mucho más."
      },
      {
        "quien": "Cliente",
        "en": "Is it worth the extra five dollars?",
        "es": "¿Vale la pena los cinco dólares extra?"
      },
      {
        "quien": "Tú",
        "en": "Yes, the quality is much better for daily use.",
        "es": "Sí, la calidad es mucho mejor para uso diario."
      },
      {
        "quien": "Cliente",
        "en": "Great, I will take that one. Thanks for the advice!",
        "es": "Genial, me llevo ese. ¡Gracias por el consejo!"
      }
    ],
    "podras": "Recomendar productos o servicios explicando beneficios reales para ayudar al cliente a decidir."
  },
  {
    "dia": 23,
    "unidadId": "unidad-4",
    "titulo": "Negociar el precio",
    "escena": {
      "lugar": "Acordando un precio o presupuesto por un trabajo",
      "situacion": "Un cliente te pide rebaja o tú negocias un presupuesto. Escuchas la oferta, defiendes tu valor y cierras un acuerdo justo."
    },
    "frases": [
      {
        "en": "That is a little outside my budget.",
        "es": "Eso se sale un poco de mi presupuesto."
      },
      {
        "en": "Can you do a better price if I buy two?",
        "es": "¿Puede hacer un mejor precio si llevo dos?"
      },
      {
        "en": "My regular price is one hundred, including materials.",
        "es": "Mi precio normal es cien, incluidos los materiales."
      },
      {
        "en": "I can meet you in the middle at eighty-five.",
        "es": "Podemos quedar a mitad de camino en ochenta y cinco."
      },
      {
        "en": "That works for me. We have a deal.",
        "es": "Eso me funciona. Trato hecho."
      }
    ],
    "vocabulario": {
      "general": [
        {
          "en": "offer",
          "es": "oferta"
        },
        {
          "en": "fair price",
          "es": "precio justo"
        },
        {
          "en": "deal",
          "es": "trato / acuerdo"
        },
        {
          "en": "included",
          "es": "incluido"
        }
      ],
      "porOficio": {
        "construccion": [
          {
            "en": "labor and materials",
            "es": "mano de obra y materiales"
          },
          {
            "en": "written quote",
            "es": "cotización escrita"
          }
        ],
        "restaurante": [
          {
            "en": "catering quote",
            "es": "presupuesto de catering"
          },
          {
            "en": "group menu",
            "es": "menú para grupo"
          }
        ],
        "delivery": [
          {
            "en": "flat delivery fee",
            "es": "tarifa fija de entrega"
          },
          {
            "en": "extra stop",
            "es": "parada adicional"
          }
        ],
        "limpieza": [
          {
            "en": "recurring discount",
            "es": "descuento por servicio semanal"
          },
          {
            "en": "add-on service",
            "es": "servicio extra"
          }
        ],
        "tienda": [
          {
            "en": "price match",
            "es": "igualación de precio"
          },
          {
            "en": "wholesale",
            "es": "mayoreo"
          }
        ],
        "cuidado": [
          {
            "en": "two-child rate",
            "es": "tarifa por dos niños"
          },
          {
            "en": "late fee",
            "es": "cargo por retraso"
          }
        ],
        "almacen": [
          {
            "en": "freight cost",
            "es": "costo de flete"
          },
          {
            "en": "volume discount",
            "es": "descuento por volumen"
          }
        ],
        "belleza": [
          {
            "en": "combo package",
            "es": "paquete combinado"
          },
          {
            "en": "touch-up",
            "es": "retoque"
          }
        ],
        "otro": [
          {
            "en": "terms",
            "es": "condiciones"
          },
          {
            "en": "agreement",
            "es": "acuerdo"
          }
        ]
      }
    },
    "consejo": {
      "titulo": "Defiende tu precio explicando lo que incluye",
      "texto": "Si trabajas por tu cuenta o vendes, no bajes el precio al primer «It is too expensive». Responde calmado qué incluye tu trabajo (materiales, puntualidad, garantía). Si ajustas el precio, ajusta también el alcance para que siga siendo justo para ti."
    },
    "dialogo": [
      {
        "quien": "Cliente",
        "en": "One hundred twenty dollars is a bit high for me. Can you do eighty?",
        "es": "Ciento veinte dólares es un poco alto para mí. ¿Puede hacer ochenta?"
      },
      {
        "quien": "Tú",
        "en": "That price includes all materials and a deep clean of the area.",
        "es": "Ese precio incluye todos los materiales y limpieza profunda del área."
      },
      {
        "quien": "Cliente",
        "en": "I understand. Could we meet in the middle at one hundred?",
        "es": "Entiendo. ¿Podríamos quedar a la mitad en cien?"
      },
      {
        "quien": "Tú",
        "en": "One hundred works for me if we schedule it for Friday morning.",
        "es": "Cien me funciona si lo programamos para el viernes por la mañana."
      },
      {
        "quien": "Cliente",
        "en": "Perfect. We have a deal!",
        "es": "Perfecto. ¡Trato hecho!"
      }
    ],
    "podras": "Negociar un precio o presupuesto con calma, explicar qué incluye tu trabajo y cerrar un acuerdo justo."
  },
  {
    "dia": 24,
    "unidadId": "unidad-4",
    "titulo": "Pedir un aumento y mejores horas",
    "escena": {
      "lugar": "Una conversación uno a uno con tu encargado",
      "situacion": "Llevas meses cumpliendo sin fallar y asumiendo más tareas. Pides un momento privado con tu jefe para hablar de un aumento o mejores turnos."
    },
    "frases": [
      {
        "en": "Do you have five minutes to talk about my role and pay?",
        "es": "¿Tiene cinco minutos para hablar sobre mi puesto y mi pago?"
      },
      {
        "en": "I have been here for a year and I am always on time.",
        "es": "Llevo un año aquí y siempre llego puntual."
      },
      {
        "en": "I now handle opening, inventory, and training new coworkers.",
        "es": "Ahora me encargo de abrir, el inventario y entrenar a compañeros nuevos."
      },
      {
        "en": "Based on my work, could we discuss a raise?",
        "es": "Con base en mi trabajo, ¿podríamos hablar de un aumento?"
      },
      {
        "en": "If not right now, what goals should I reach in the next 60 days?",
        "es": "Si no es posible ahora mismo, ¿qué metas debo cumplir en los próximos 60 días?"
      }
    ],
    "vocabulario": {
      "general": [
        {
          "en": "raise",
          "es": "aumento de sueldo"
        },
        {
          "en": "performance",
          "es": "desempeño"
        },
        {
          "en": "promotion",
          "es": "ascenso"
        },
        {
          "en": "review",
          "es": "evaluación"
        }
      ],
      "porOficio": {
        "construccion": [
          {
            "en": "lead installer",
            "es": "instalador principal"
          },
          {
            "en": "new skills",
            "es": "nuevas habilidades"
          }
        ],
        "restaurante": [
          {
            "en": "station lead",
            "es": "jefe de estación"
          },
          {
            "en": "weekend shifts",
            "es": "turnos de fin de semana"
          }
        ],
        "delivery": [
          {
            "en": "top rating",
            "es": "alta calificación"
          },
          {
            "en": "preferred route",
            "es": "ruta preferida"
          }
        ],
        "limpieza": [
          {
            "en": "supervisor role",
            "es": "puesto de supervisora"
          },
          {
            "en": "client retention",
            "es": "clientes que repiten"
          }
        ],
        "tienda": [
          {
            "en": "key holder",
            "es": "encargado con llaves"
          },
          {
            "en": "bilingual service",
            "es": "atención bilingüe"
          }
        ],
        "cuidado": [
          {
            "en": "annual review",
            "es": "revisión anual"
          },
          {
            "en": "extra duties",
            "es": "tareas adicionales"
          }
        ],
        "almacen": [
          {
            "en": "certified operator",
            "es": "operador certificado"
          },
          {
            "en": "zero errors",
            "es": "cero errores"
          }
        ],
        "belleza": [
          {
            "en": "higher commission",
            "es": "mayor comisión"
          },
          {
            "en": "booked solid",
            "es": "agenda llena"
          }
        ],
        "otro": [
          {
            "en": "contribution",
            "es": "aporte"
          },
          {
            "en": "growth path",
            "es": "camino de crecimiento"
          }
        ]
      }
    },
    "consejo": {
      "titulo": "Cómo pedir un aumento con hechos",
      "texto": "Pide un momento tranquilo (nunca en medio de la hora pico) y lleva 3 hechos concretos: tu puntualidad, las tareas extra que ya haces y cómo ayudas al negocio. Si el jefe dice que todavía no puede, pregunta qué necesita ver en los próximos 60 días para aprobarlo: eso convierte un «no» en un plan claro."
    },
    "dialogo": [
      {
        "quien": "Tú",
        "en": "Hi Mr. Carter, do you have five minutes after the rush to talk about my pay?",
        "es": "Hola Mr. Carter, ¿tiene cinco minutos después de la hora pico para hablar de mi pago?"
      },
      {
        "quien": "Mr. Carter",
        "en": "Sure, let us talk now. What is on your mind?",
        "es": "Claro, hablemos ahora. ¿Qué tienes en mente?"
      },
      {
        "quien": "Tú",
        "en": "I have worked here for one year, I am always on time, and I now help train new staff.",
        "es": "Llevo un año trabajando aquí, siempre soy puntual y ahora ayudo a entrenar personal nuevo."
      },
      {
        "quien": "Mr. Carter",
        "en": "I appreciate that. What did you want to discuss?",
        "es": "Lo aprecio. ¿Qué querías conversar?"
      },
      {
        "quien": "Tú",
        "en": "Based on my work, could we talk about a two-dollar raise?",
        "es": "Con base en mi trabajo, ¿podríamos hablar de un aumento de dos dólares?"
      },
      {
        "quien": "Mr. Carter",
        "en": "You have done great work. Let me review the numbers and give you an answer on Friday.",
        "es": "Has hecho un gran trabajo. Déjame revisar los números y te doy respuesta el viernes."
      }
    ],
    "podras": "Pedir un aumento o mejores turnos presentando hechos concretos y sin perder la calma."
  },
  {
    "dia": 25,
    "unidadId": "unidad-5",
    "titulo": "Clientes difíciles",
    "escena": {
      "lugar": "El mostrador frente a un cliente molesto",
      "situacion": "Un cliente levanta la voz por una demora o un error. Mantienes la calma, validas su molestia y pasas directo a la solución."
    },
    "frases": [
      {
        "en": "I understand why you are frustrated.",
        "es": "Entiendo por qué está frustrado."
      },
      {
        "en": "I am sorry for the delay. Let me fix this right now.",
        "es": "Lamento la demora. Déjeme arreglar esto ahora mismo."
      },
      {
        "en": "Please give me one minute to check with my manager.",
        "es": "Por favor deme un minuto para revisar con mi encargado."
      },
      {
        "en": "Here is what I can do for you today.",
        "es": "Esto es lo que puedo hacer por usted hoy."
      },
      {
        "en": "Thank you for your patience.",
        "es": "Gracias por su paciencia."
      }
    ],
    "vocabulario": {
      "general": [
        {
          "en": "patience",
          "es": "paciencia"
        },
        {
          "en": "delay",
          "es": "demora / retraso"
        },
        {
          "en": "apology",
          "es": "disculpa"
        },
        {
          "en": "calm",
          "es": "calma"
        }
      ],
      "porOficio": {
        "construccion": [
          {
            "en": "punch list",
            "es": "lista de detalles finales"
          },
          {
            "en": "touch-up work",
            "es": "retoque de obra"
          }
        ],
        "restaurante": [
          {
            "en": "remake the dish",
            "es": "volver a preparar el plato"
          },
          {
            "en": "on the house",
            "es": "cortesía de la casa"
          }
        ],
        "delivery": [
          {
            "en": "weather delay",
            "es": "retraso por clima"
          },
          {
            "en": "contact support",
            "es": "contactar soporte"
          }
        ],
        "limpieza": [
          {
            "en": "re-clean spot",
            "es": "volver a limpiar un punto"
          },
          {
            "en": "walkthrough",
            "es": "revisión final juntos"
          }
        ],
        "tienda": [
          {
            "en": "store manager",
            "es": "gerente de tienda"
          },
          {
            "en": "quick exchange",
            "es": "cambio rápido"
          }
        ],
        "cuidado": [
          {
            "en": "clear update",
            "es": "explicación clara"
          },
          {
            "en": "safety first",
            "es": "seguridad primero"
          }
        ],
        "almacen": [
          {
            "en": "urgent shipment",
            "es": "envío urgente"
          },
          {
            "en": "priority fix",
            "es": "corrección prioritaria"
          }
        ],
        "belleza": [
          {
            "en": "adjust the style",
            "es": "ajustar el estilo"
          },
          {
            "en": "make it right",
            "es": "dejarlo perfecto"
          }
        ],
        "otro": [
          {
            "en": "follow-up",
            "es": "seguimiento"
          },
          {
            "en": "resolution",
            "es": "solución"
          }
        ]
      }
    },
    "consejo": {
      "titulo": "Baja la tensión diciendo «Thank you for your patience»",
      "texto": "Cuando alguien está enojado, discutir quién tuvo la culpa empeora todo. Decir «I understand, let me fix this for you» y agradecer su paciencia suele desactivar el enojo en segundos y te hace ver como líder."
    },
    "dialogo": [
      {
        "quien": "Cliente",
        "en": "I have been waiting twenty minutes and my order is still not here!",
        "es": "¡Llevo veinte minutos esperando y mi pedido todavía no llega!"
      },
      {
        "quien": "Tú",
        "en": "I am really sorry for the wait. I understand why you are frustrated.",
        "es": "Lamento mucho la espera. Entiendo por qué está frustrado."
      },
      {
        "quien": "Cliente",
        "en": "Well, what can you do about it?",
        "es": "Bueno, ¿qué puede hacer al respecto?"
      },
      {
        "quien": "Tú",
        "en": "Let me check right now and bring it out first.",
        "es": "Déjeme revisar ahora mismo y sacarlo primero."
      },
      {
        "quien": "Cliente",
        "en": "Okay, thank you. I am in a hurry.",
        "es": "Está bien, gracias. Llevo prisa."
      },
      {
        "quien": "Tú",
        "en": "Here it is, fresh and ready. Thank you very much for your patience.",
        "es": "Aquí está, recién hecho y listo. Muchas gracias por su paciencia."
      }
    ],
    "podras": "Mantener la calma ante un cliente molesto, mostrar empatía y resolver el problema con profesionalismo."
  },
  {
    "dia": 26,
    "unidadId": "unidad-5",
    "titulo": "Opiniones: estar de acuerdo (y no)",
    "escena": {
      "lugar": "Una reunión de equipo o charla en el trabajo",
      "situacion": "El equipo decide cómo organizar una tarea o un cambio. Das tu opinión con respeto, apoyas buenas ideas y propones mejoras sin chocar."
    },
    "frases": [
      {
        "en": "I think that is a very good idea.",
        "es": "Creo que esa es una muy buena idea."
      },
      {
        "en": "I agree with you on that point.",
        "es": "Estoy de acuerdo contigo en ese punto."
      },
      {
        "en": "I see your point, but it might take more time.",
        "es": "Entiendo tu punto, pero podría tomar más tiempo."
      },
      {
        "en": "In my opinion, starting early works better.",
        "es": "En mi opinión, empezar temprano funciona mejor."
      },
      {
        "en": "What do you think if we try it this way?",
        "es": "¿Qué piensas si lo intentamos de esta manera?"
      }
    ],
    "vocabulario": {
      "general": [
        {
          "en": "opinion",
          "es": "opinión"
        },
        {
          "en": "suggestion",
          "es": "sugerencia"
        },
        {
          "en": "agree",
          "es": "estar de acuerdo"
        },
        {
          "en": "better way",
          "es": "mejor manera"
        }
      ],
      "porOficio": {
        "construccion": [
          {
            "en": "safer method",
            "es": "método más seguro"
          },
          {
            "en": "work order",
            "es": "orden de trabajo"
          }
        ],
        "restaurante": [
          {
            "en": "faster prep",
            "es": "preparación más rápida"
          },
          {
            "en": "table setup",
            "es": "acomodo de mesas"
          }
        ],
        "delivery": [
          {
            "en": "shortcut",
            "es": "atajo"
          },
          {
            "en": "better zone",
            "es": "mejor zona"
          }
        ],
        "limpieza": [
          {
            "en": "cleaning order",
            "es": "orden de limpieza"
          },
          {
            "en": "better product",
            "es": "mejor producto"
          }
        ],
        "tienda": [
          {
            "en": "front display",
            "es": "vitrina principal"
          },
          {
            "en": "restock plan",
            "es": "plan de surtido"
          }
        ],
        "cuidado": [
          {
            "en": "daily schedule",
            "es": "rutina diaria"
          },
          {
            "en": "outdoor time",
            "es": "tiempo al aire libre"
          }
        ],
        "almacen": [
          {
            "en": "layout",
            "es": "distribución"
          },
          {
            "en": "faster packing",
            "es": "empaque más rápido"
          }
        ],
        "belleza": [
          {
            "en": "booking flow",
            "es": "orden de citas"
          },
          {
            "en": "client comfort",
            "es": "comodidad del cliente"
          }
        ],
        "otro": [
          {
            "en": "proposal",
            "es": "propuesta"
          },
          {
            "en": "teamwork",
            "es": "trabajo en equipo"
          }
        ]
      }
    },
    "consejo": {
      "titulo": "Cómo discrepar sin sonar rudo en inglés",
      "texto": "En vez de decir «You are wrong» o «No, that is bad», usa la fórmula suave: «I see your point, and what if we also…?». Así cuidas la relación con tus compañeros mientras tu idea sí se escucha."
    },
    "dialogo": [
      {
        "quien": "Mr. Carter",
        "en": "I think we should move the boxes to the back room tonight so tomorrow morning is easier.",
        "es": "Creo que deberíamos mover las cajas a la bodega de atrás esta noche; así mañana por la mañana será más fácil."
      },
      {
        "quien": "Tú",
        "en": "I see your point, but tonight we close late and the floor is still wet.",
        "es": "Entiendo su punto, pero hoy cerramos tarde y el piso todavía está mojado."
      },
      {
        "quien": "Mr. Carter",
        "en": "That is a fair concern. What do you suggest?",
        "es": "Es una preocupación razonable. ¿Qué sugieres?"
      },
      {
        "quien": "Tú",
        "en": "In my opinion, doing it tomorrow at eight is faster and safer.",
        "es": "En mi opinión, hacerlo mañana a las ocho es más rápido y seguro."
      },
      {
        "quien": "Ana",
        "en": "I agree with Carlos. Two of us can finish it in twenty minutes.",
        "es": "Estoy de acuerdo con Carlos. Entre dos lo terminamos en veinte minutos."
      },
      {
        "quien": "Mr. Carter",
        "en": "That is a good point. Let us do it tomorrow morning.",
        "es": "Buen punto. Hagámoslo mañana por la mañana."
      }
    ],
    "podras": "Expresar tu opinión, apoyar una idea o proponer una alternativa con respeto en tu trabajo."
  },
  {
    "dia": 27,
    "unidadId": "unidad-5",
    "titulo": "Planes y promesas: el futuro",
    "escena": {
      "lugar": "Planificando la próxima semana con tu jefe y tu familia",
      "situacion": "Hablas de lo que vas a hacer mañana, el próximo mes y tus compromisos en el trabajo para que confíen en tu palabra."
    },
    "frases": [
      {
        "en": "Tomorrow I will arrive fifteen minutes early.",
        "es": "Mañana llegaré quince minutos antes."
      },
      {
        "en": "I am going to practice English every morning.",
        "es": "Voy a practicar inglés cada mañana."
      },
      {
        "en": "Next week I will take the extra training.",
        "es": "La próxima semana tomaré la capacitación extra."
      },
      {
        "en": "I promise I will have it ready by noon.",
        "es": "Prometo que lo tendré listo para el mediodía."
      },
      {
        "en": "Are you going to work the holiday weekend?",
        "es": "¿Vas a trabajar el fin de semana feriado?"
      }
    ],
    "vocabulario": {
      "general": [
        {
          "en": "next week",
          "es": "la próxima semana"
        },
        {
          "en": "plan",
          "es": "plan"
        },
        {
          "en": "promise",
          "es": "promesa"
        },
        {
          "en": "ready by",
          "es": "listo para"
        }
      ],
      "porOficio": {
        "construccion": [
          {
            "en": "next phase",
            "es": "siguiente fase"
          },
          {
            "en": "finish by Friday",
            "es": "terminar para el viernes"
          }
        ],
        "restaurante": [
          {
            "en": "weekend menu",
            "es": "menú de fin de semana"
          },
          {
            "en": "cover a shift",
            "es": "cubrir un turno"
          }
        ],
        "delivery": [
          {
            "en": "new schedule",
            "es": "horario nuevo"
          },
          {
            "en": "bike tune-up",
            "es": "ajuste de bicicleta"
          }
        ],
        "limpieza": [
          {
            "en": "next appointment",
            "es": "próxima cita"
          },
          {
            "en": "new client",
            "es": "cliente nuevo"
          }
        ],
        "tienda": [
          {
            "en": "holiday season",
            "es": "temporada alta"
          },
          {
            "en": "open the store",
            "es": "abrir la tienda"
          }
        ],
        "cuidado": [
          {
            "en": "school break",
            "es": "vacaciones escolares"
          },
          {
            "en": "summer plan",
            "es": "plan de verano"
          }
        ],
        "almacen": [
          {
            "en": "next shipment",
            "es": "próximo envío"
          },
          {
            "en": "certification test",
            "es": "examen de certificación"
          }
        ],
        "belleza": [
          {
            "en": "next booking",
            "es": "próxima reserva"
          },
          {
            "en": "new course",
            "es": "curso nuevo"
          }
        ],
        "otro": [
          {
            "en": "commitment",
            "es": "compromiso"
          },
          {
            "en": "next month",
            "es": "el próximo mes"
          }
        ]
      }
    },
    "consejo": {
      "titulo": "Promete un plazo realista y cúmplelo siempre",
      "texto": "En el trabajo en EE. UU., cumplir lo que dices («I will have it ready by 2 p. m.») construye reputación muy rápido. Si algo cambia, avisa antes de la hora prometida, no después."
    },
    "dialogo": [
      {
        "quien": "Mr. Carter",
        "en": "Can you help open the store next Monday?",
        "es": "¿Puedes ayudar a abrir la tienda el próximo lunes?"
      },
      {
        "quien": "Tú",
        "en": "Yes, I will be here at seven-thirty sharp.",
        "es": "Sí, estaré aquí a las siete y media en punto."
      },
      {
        "quien": "Mr. Carter",
        "en": "Awesome. Are you also going to take the supervisor training?",
        "es": "Genial. ¿También vas a tomar la capacitación de supervisor?"
      },
      {
        "quien": "Tú",
        "en": "Yes! I am going to study this week so I will be ready.",
        "es": "¡Sí! Voy a estudiar esta semana para estar listo."
      },
      {
        "quien": "Mr. Carter",
        "en": "Great attitude. Count on me if you have questions.",
        "es": "Gran actitud. Cuenta conmigo si tienes preguntas."
      }
    ],
    "podras": "Hablar de tus planes, comprometerte con horarios y metas futuras y coordinar la próxima semana."
  },
  {
    "dia": 28,
    "unidadId": "unidad-5",
    "titulo": "La llamada importante",
    "escena": {
      "lugar": "Una llamada que puede cambiar tu ingreso",
      "situacion": "Recibes o haces una llamada clave por una oferta de trabajo, una entrevista o un cliente grande. Confirmas fecha, hora y dirección sin errores."
    },
    "frases": [
      {
        "en": "Hello, this is Carlos speaking. Thank you for calling.",
        "es": "Hola, habla Carlos. Gracias por llamar."
      },
      {
        "en": "I am calling to follow up on my job application.",
        "es": "Llamo para dar seguimiento a mi solicitud de empleo."
      },
      {
        "en": "Yes, I am available to meet on Friday at ten.",
        "es": "Sí, estoy disponible para reunirnos el viernes a las diez."
      },
      {
        "en": "Could you please text me the exact address and contact name?",
        "es": "¿Podría enviarme por mensaje la dirección exacta y el nombre de contacto?"
      },
      {
        "en": "I look forward to meeting you. Have a great day!",
        "es": "Espero conocerlo pronto. ¡Que tenga un excelente día!"
      }
    ],
    "vocabulario": {
      "general": [
        {
          "en": "follow up",
          "es": "dar seguimiento"
        },
        {
          "en": "available",
          "es": "disponible"
        },
        {
          "en": "exact address",
          "es": "dirección exacta"
        },
        {
          "en": "confirm",
          "es": "confirmar"
        }
      ],
      "porOficio": {
        "construccion": [
          {
            "en": "contractor",
            "es": "contratista"
          },
          {
            "en": "start date",
            "es": "fecha de inicio"
          }
        ],
        "restaurante": [
          {
            "en": "trial shift",
            "es": "turno de prueba"
          },
          {
            "en": "head chef",
            "es": "chef principal"
          }
        ],
        "delivery": [
          {
            "en": "fleet manager",
            "es": "encargado de flotilla"
          },
          {
            "en": "onboarding",
            "es": "incorporación"
          }
        ],
        "limpieza": [
          {
            "en": "walkthrough quote",
            "es": "visita para cotizar"
          },
          {
            "en": "property manager",
            "es": "administrador de propiedad"
          }
        ],
        "tienda": [
          {
            "en": "store director",
            "es": "director de tienda"
          },
          {
            "en": "second interview",
            "es": "segunda entrevista"
          }
        ],
        "cuidado": [
          {
            "en": "family interview",
            "es": "entrevista con la familia"
          },
          {
            "en": "trial day",
            "es": "día de prueba"
          }
        ],
        "almacen": [
          {
            "en": "HR office",
            "es": "recursos humanos"
          },
          {
            "en": "orientation",
            "es": "orientación"
          }
        ],
        "belleza": [
          {
            "en": "salon owner",
            "es": "dueña del salón"
          },
          {
            "en": "booth tour",
            "es": "visita al salón"
          }
        ],
        "otro": [
          {
            "en": "job offer",
            "es": "oferta laboral"
          },
          {
            "en": "appointment",
            "es": "cita"
          }
        ]
      }
    },
    "consejo": {
      "titulo": "Prepárate 30 segundos antes de devolver una llamada importante",
      "texto": "Si te llaman cuando hay ruido, deja pasar al buzón o pide 2 minutos, muévete a un lugar tranquilo y ten lápiz o notas abiertas en el teléfono. Repetir «Friday at 10 a. m., right?» al final evita confusiones."
    },
    "dialogo": [
      {
        "quien": "Reclutadora",
        "en": "Hello, may I speak with Carlos? I am calling about the position.",
        "es": "Hola, ¿puedo hablar con Carlos? Llamo por el puesto."
      },
      {
        "quien": "Tú",
        "en": "Hello, this is Carlos speaking. Thank you for calling!",
        "es": "Hola, habla Carlos. ¡Gracias por llamar!"
      },
      {
        "quien": "Reclutadora",
        "en": "Can you come in for an interview on Friday at ten?",
        "es": "¿Puedes venir a una entrevista el viernes a las diez?"
      },
      {
        "quien": "Tú",
        "en": "Yes, Friday at ten works great. Could you please text me the exact address?",
        "es": "Sí, el viernes a las diez me queda perfecto. ¿Podría enviarme la dirección exacta por mensaje?"
      },
      {
        "quien": "Reclutadora",
        "en": "Of course, sending it now. See you Friday!",
        "es": "Claro, la envío ahora. ¡Nos vemos el viernes!"
      }
    ],
    "podras": "Atender o hacer una llamada importante de trabajo y confirmar cita, hora y dirección con precisión."
  },
  {
    "dia": 29,
    "unidadId": "unidad-5",
    "titulo": "Repaso general contra el reloj",
    "escena": {
      "lugar": "La víspera de tu prueba final",
      "situacion": "Pones a prueba tus reflejos mezclando situaciones reales: atender un cliente, confirmar una tarea, revisar un pago y hablar por teléfono."
    },
    "frases": [
      {
        "en": "Hello! How can I help you today?",
        "es": "¡Hola! ¿Cómo puedo ayudarle hoy?"
      },
      {
        "en": "Just to be sure, what should I do first?",
        "es": "Solo para asegurarme, ¿qué debo hacer primero?"
      },
      {
        "en": "Could we check my hours for this week?",
        "es": "¿Podríamos revisar mis horas de esta semana?"
      },
      {
        "en": "Could you speak a little more slowly, please?",
        "es": "¿Podría hablar un poco más despacio, por favor?"
      },
      {
        "en": "I am ready to take on more responsibility.",
        "es": "Estoy listo para asumir más responsabilidad."
      }
    ],
    "vocabulario": {
      "general": [
        {
          "en": "review",
          "es": "repaso"
        },
        {
          "en": "confidence",
          "es": "confianza"
        },
        {
          "en": "fluency",
          "es": "fluidez"
        },
        {
          "en": "ready",
          "es": "listo"
        }
      ],
      "porOficio": {
        "construccion": [
          {
            "en": "full checklist",
            "es": "lista completa"
          },
          {
            "en": "safe finish",
            "es": "cierre seguro"
          }
        ],
        "restaurante": [
          {
            "en": "smooth service",
            "es": "servicio fluido"
          },
          {
            "en": "full section",
            "es": "sección completa"
          }
        ],
        "delivery": [
          {
            "en": "zero issues",
            "es": "cero incidencias"
          },
          {
            "en": "five-star service",
            "es": "servicio cinco estrellas"
          }
        ],
        "limpieza": [
          {
            "en": "final check",
            "es": "revisión final"
          },
          {
            "en": "happy homeowner",
            "es": "cliente satisfecho"
          }
        ],
        "tienda": [
          {
            "en": "smooth checkout",
            "es": "cobro ágil"
          },
          {
            "en": "repeat customer",
            "es": "cliente frecuente"
          }
        ],
        "cuidado": [
          {
            "en": "calm routine",
            "es": "rutina tranquila"
          },
          {
            "en": "clear communication",
            "es": "comunicación clara"
          }
        ],
        "almacen": [
          {
            "en": "accurate count",
            "es": "conteo exacto"
          },
          {
            "en": "on-time dispatch",
            "es": "despacho puntual"
          }
        ],
        "belleza": [
          {
            "en": "smooth booking",
            "es": "cita sin contratiempos"
          },
          {
            "en": "loyal client",
            "es": "cliente fiel"
          }
        ],
        "otro": [
          {
            "en": "daily practice",
            "es": "práctica diaria"
          },
          {
            "en": "real results",
            "es": "resultados reales"
          }
        ]
      }
    },
    "consejo": {
      "titulo": "Repite en voz alta las 5 frases que más usas en tu trabajo",
      "texto": "Tu boca necesita memoria muscular igual que tus manos en tu oficio. Decir tus 5 frases favoritas en voz alta camino al trabajo hace que salgan solas cuando estás frente a un jefe o cliente."
    },
    "dialogo": [
      {
        "quien": "Kelffren",
        "en": "Quick check! A customer walks in. What do you say?",
        "es": "¡Prueba rápida! Entra un cliente. ¿Qué dices?"
      },
      {
        "quien": "Tú",
        "en": "Hello! Welcome. How can I help you today?",
        "es": "¡Hola! Bienvenido. ¿Cómo puedo ayudarle hoy?"
      },
      {
        "quien": "Kelffren",
        "en": "Great! Now your boss gives three tasks fast.",
        "es": "¡Genial! Ahora tu jefe da tres tareas rápido."
      },
      {
        "quien": "Tú",
        "en": "Just to be sure, what do you want me to do first?",
        "es": "Solo para asegurarme, ¿qué quiere que haga primero?"
      },
      {
        "quien": "Kelffren",
        "en": "Perfect. You are ready for Day 30!",
        "es": "Perfecto. ¡Estás listo para el Día 30!"
      }
    ],
    "podras": "Responder con agilidad en situaciones mezcladas de clientes, jefe, dinero y llamadas."
  },
  {
    "dia": 30,
    "unidadId": "unidad-5",
    "titulo": "HITO FINAL · Tu conversación de 10 minutos",
    "escena": {
      "lugar": "El mundo real en Estados Unidos",
      "situacion": "Gran final de los 30 días: unes todo lo aprendido en una conversación real sin guion — saludo, historia, trabajo, negociación y planes futuros."
    },
    "frases": [
      {
        "en": "Hello! My name is Carlos and I am glad to meet you.",
        "es": "¡Hola! Me llamo Carlos y me alegra conocerle."
      },
      {
        "en": "I have strong experience and I always finish my work on time.",
        "es": "Tengo sólida experiencia y siempre termino mi trabajo a tiempo."
      },
      {
        "en": "I understand the issue and I can fix it right away.",
        "es": "Entiendo el problema y puedo solucionarlo de inmediato."
      },
      {
        "en": "Based on my results, I would like to discuss my growth and pay.",
        "es": "Con base en mis resultados, quisiera hablar sobre mi crecimiento y mi pago."
      },
      {
        "en": "I am going to keep practicing English every day.",
        "es": "Voy a seguir practicando inglés todos los días."
      }
    ],
    "vocabulario": {
      "general": [
        {
          "en": "milestone",
          "es": "hito / logro"
        },
        {
          "en": "opportunity",
          "es": "oportunidad"
        },
        {
          "en": "independence",
          "es": "independencia"
        },
        {
          "en": "growth",
          "es": "crecimiento"
        }
      ],
      "porOficio": {
        "construccion": [
          {
            "en": "lead role",
            "es": "puesto líder"
          },
          {
            "en": "own crew",
            "es": "propia cuadrilla"
          }
        ],
        "restaurante": [
          {
            "en": "shift lead",
            "es": "líder de turno"
          },
          {
            "en": "higher tips",
            "es": "mejores propinas"
          }
        ],
        "delivery": [
          {
            "en": "steady clients",
            "es": "clientes fijos"
          },
          {
            "en": "better routes",
            "es": "mejores rutas"
          }
        ],
        "limpieza": [
          {
            "en": "own schedule",
            "es": "horario propio"
          },
          {
            "en": "better rate",
            "es": "mejor tarifa"
          }
        ],
        "tienda": [
          {
            "en": "assistant manager",
            "es": "subgerente"
          },
          {
            "en": "bilingual bonus",
            "es": "valor bilingüe"
          }
        ],
        "cuidado": [
          {
            "en": "long-term family",
            "es": "familia a largo plazo"
          },
          {
            "en": "full trust",
            "es": "confianza total"
          }
        ],
        "almacen": [
          {
            "en": "team lead",
            "es": "líder de equipo"
          },
          {
            "en": "better shift",
            "es": "mejor turno"
          }
        ],
        "belleza": [
          {
            "en": "own clientele",
            "es": "clientela propia"
          },
          {
            "en": "premium service",
            "es": "servicio premium"
          }
        ],
        "otro": [
          {
            "en": "next level",
            "es": "siguiente nivel"
          },
          {
            "en": "better income",
            "es": "mejores ingresos"
          }
        ]
      }
    },
    "consejo": {
      "titulo": "El inglés que te hace ganar más es el que usas cada semana",
      "texto": "Terminar los 30 días es tu base real, no el final. Elige una meta pequeña cada semana —hablar con un cliente nuevo, repasar tu vocabulario de oficio o practicar una llamada— para que tu inglés siga creciendo junto con tus ingresos."
    },
    "dialogo": [
      {
        "quien": "Mr. Carter",
        "en": "Carlos, congratulations on your progress this month! How do you feel?",
        "es": "¡Carlos, felicidades por tu avance este mes! ¿Cómo te sientes?"
      },
      {
        "quien": "Tú",
        "en": "Thank you, Mr. Carter! I feel much more confident talking with customers and the team.",
        "es": "¡Gracias, Mr. Carter! Me siento mucho más seguro hablando con clientes y con el equipo."
      },
      {
        "quien": "Mr. Carter",
        "en": "Customers notice it too. Are you interested in leading the morning shift?",
        "es": "Los clientes también lo notan. ¿Te interesa liderar el turno de la mañana?"
      },
      {
        "quien": "Tú",
        "en": "Yes, I would love that. Could we also review the pay for the new responsibility?",
        "es": "Sí, me encantaría. ¿Podríamos revisar también el pago por la nueva responsabilidad?"
      },
      {
        "quien": "Mr. Carter",
        "en": "Of course. You earned it. Let us set the new rate starting Monday.",
        "es": "Por supuesto. Te lo ganaste. Fijemos la nueva tarifa desde el lunes."
      }
    ],
    "podras": "Sostener una conversación real de trabajo en inglés de principio a fin y defender tu valor profesional."
  }
].map(d => Object.freeze({
  ...d,
  escena: Object.freeze({ ...d.escena }),
  frases: Object.freeze(d.frases.map(f => Object.freeze({ ...f }))),
  vocabulario: Object.freeze({
    general: Object.freeze(d.vocabulario.general.map(v => Object.freeze({ ...v }))),
    porOficio: Object.freeze(Object.fromEntries(
      Object.entries(d.vocabulario.porOficio).map(([k, arr]) => [k, Object.freeze(arr.map(v => Object.freeze({ ...v })))])
    )),
  }),
  consejo: Object.freeze({ ...d.consejo }),
  dialogo: Object.freeze(d.dialogo.map(l => Object.freeze({ ...l }))),
})));

/** Devuelve la unidad a la que pertenece un día (1..30). */
export function getUnidadDeDia(dia) {
  const num = Number(dia);
  if (!Number.isInteger(num) || num < 1 || num > 30) return null;
  return UNIDADES.find(u => u.dias.includes(num)) || null;
}

/** Devuelve una unidad por número (1..5), por id ('unidad-1') o, si recibe un día (6..30), la unidad que lo contiene. */
export function getUnidad(n) {
  if (typeof n === 'string') {
    const clean = n.trim();
    const byId = UNIDADES.find(u => u.id === clean);
    if (byId) return byId;
  }
  const num = Number(n);
  if (!Number.isInteger(num) || num < 1) return null;
  const byNum = UNIDADES.find(u => u.numero === num);
  if (byNum) return byNum;
  return getUnidadDeDia(num);
}

/** Devuelve el contenido completo de un día (1..30). Si se pasa oficio, resuelve también vocabularioOficio sin alterar el esquema base. */
export function getDia(n, oficio) {
  const num = Number(n);
  if (!Number.isInteger(num) || num < 1 || num > 30) return null;
  const base = DIAS.find(d => d.dia === num) || null;
  if (!base) return null;
  if (!oficio) return base;
  const key = typeof oficio === 'string' && base.vocabulario.porOficio[oficio] ? oficio : 'otro';
  return Object.freeze({
    ...base,
    oficioActivo: key,
    vocabularioOficio: base.vocabulario.porOficio[key] || base.vocabulario.porOficio.otro || [],
  });
}
