// src/lib/citizenship/bank.ts
var QUESTIONS = [
  {
    "id": 1,
    "en": "What is the form of government of the United States?",
    "es": "\xBFCu\xE1l es la forma de gobierno de Estados Unidos?",
    "explain": "Estados Unidos no tiene rey. La gente elige a quienes gobiernan. Eso es una rep\xFAblica.",
    "answers": [
      "Republic",
      "Constitution-based federal republic",
      "Representative democracy"
    ],
    "memorize": "Republic",
    "required": 1,
    "vocab": [
      {
        "en": "republic",
        "es": "rep\xFAblica"
      },
      {
        "en": "government",
        "es": "gobierno"
      }
    ],
    "mnemonic": "Rep\xFAblica: manda la gente, no una corona.",
    "theme": "constitution",
    "topic": "Principios",
    "special65": false,
    "variable": false,
    "source": "USCIS M-1778 (09/25)"
  },
  {
    "id": 2,
    "en": "What is the supreme law of the land?",
    "es": "\xBFCu\xE1l es la ley suprema del pa\xEDs?",
    "explain": "La Constituci\xF3n est\xE1 por encima de las otras leyes del pa\xEDs.",
    "answers": [
      "(U.S.) Constitution"
    ],
    "memorize": "Constitution",
    "required": 1,
    "vocab": [
      {
        "en": "supreme",
        "es": "suprema"
      },
      {
        "en": "law",
        "es": "ley"
      }
    ],
    "mnemonic": "Constituci\xF3n arriba de todo.",
    "theme": "constitution",
    "topic": "Principios",
    "special65": true,
    "variable": false,
    "source": "USCIS M-1778 (09/25)"
  },
  {
    "id": 3,
    "en": "Name one thing the U.S. Constitution does.",
    "es": "Nombra una cosa que hace la Constituci\xF3n de Estados Unidos.",
    "explain": "La Constituci\xF3n arma el gobierno, dice qu\xE9 puede hacer y protege derechos.",
    "answers": [
      "Forms the government",
      "Defines powers of government",
      "Defines the parts of government",
      "Protects the rights of the people"
    ],
    "memorize": "Forms the government",
    "required": 1,
    "vocab": [],
    "mnemonic": "Arma, limita y protege.",
    "theme": "constitution",
    "topic": "Principios",
    "special65": false,
    "variable": false,
    "source": "USCIS M-1778 (09/25)"
  },
  {
    "id": 4,
    "en": "The U.S. Constitution starts with the words \u201CWe the People.\u201D What does \u201CWe the People\u201D mean?",
    "es": "La Constituci\xF3n empieza con las palabras \xABWe the People\xBB. \xBFQu\xE9 significan?",
    "explain": "\xABWe the People\xBB quiere decir que el pueblo manda y acepta su gobierno.",
    "answers": [
      "Self-government",
      "Popular sovereignty",
      "Consent of the governed",
      "People should govern themselves",
      "(Example of) social contract"
    ],
    "memorize": "Self-government",
    "required": 1,
    "vocab": [],
    "mnemonic": "We the People = nosotros gobernamos.",
    "theme": "constitution",
    "topic": "Principios",
    "special65": false,
    "variable": false,
    "source": "USCIS M-1778 (09/25)"
  },
  {
    "id": 5,
    "en": "How are changes made to the U.S. Constitution?",
    "es": "\xBFC\xF3mo se cambian las leyes de la Constituci\xF3n?",
    "explain": "Un cambio a la Constituci\xF3n se llama enmienda.",
    "answers": [
      "Amendments",
      "The amendment process"
    ],
    "memorize": "Amendments",
    "required": 1,
    "vocab": [],
    "mnemonic": "Cambio = amendment.",
    "theme": "constitution",
    "topic": "Principios",
    "special65": false,
    "variable": false,
    "source": "USCIS M-1778 (09/25)"
  },
  {
    "id": 6,
    "en": "What does the Bill of Rights protect?",
    "es": "\xBFQu\xE9 protege la Carta de Derechos, el Bill of Rights?",
    "explain": "Las primeras diez enmiendas cuidan derechos b\xE1sicos de las personas.",
    "answers": [
      "(The basic) rights of Americans",
      "(The basic) rights of people living in the United States"
    ],
    "memorize": "rights of Americans",
    "required": 1,
    "vocab": [],
    "mnemonic": "Diez primeras enmiendas = derechos b\xE1sicos.",
    "theme": "constitution",
    "topic": "Principios",
    "special65": false,
    "variable": false,
    "source": "USCIS M-1778 (09/25)"
  },
  {
    "id": 7,
    "en": "How many amendments does the U.S. Constitution have?",
    "es": "\xBFCu\xE1ntas enmiendas tiene la Constituci\xF3n?",
    "explain": "Se han a\xF1adido 27 cambios, ni uno m\xE1s ni uno menos en la lista actual.",
    "answers": [
      "Twenty-seven (27)"
    ],
    "memorize": "Twenty-seven",
    "required": 1,
    "vocab": [],
    "mnemonic": "Veintisiete cambios.",
    "theme": "constitution",
    "topic": "Principios",
    "special65": true,
    "variable": false,
    "formula": "27",
    "source": "USCIS M-1778 (09/25)"
  },
  {
    "id": 8,
    "en": "Why is the Declaration of Independence important?",
    "es": "\xBFPor qu\xE9 importa la Declaraci\xF3n de Independencia?",
    "explain": "Ese papel dijo que las colonias ya no obedec\xEDan a Gran Breta\xF1a y que las personas nacen iguales.",
    "answers": [
      "It says America is free from British control.",
      "It says all people are created equal.",
      "It identifies inherent rights.",
      "It identifies individual freedoms."
    ],
    "memorize": "It identifies inherent rights",
    "required": 1,
    "vocab": [],
    "mnemonic": "Libre de Inglaterra e iguales.",
    "theme": "constitution",
    "topic": "Principios",
    "special65": false,
    "variable": false,
    "source": "USCIS M-1778 (09/25)"
  },
  {
    "id": 9,
    "en": "What founding document said the American colonies were free from Britain?",
    "es": "\xBFQu\xE9 documento dijo que las colonias ya eran libres de Gran Breta\xF1a?",
    "explain": "El documento se llama Declaration of Independence.",
    "answers": [
      "Declaration of Independence"
    ],
    "memorize": "Declaration of Independence",
    "required": 1,
    "vocab": [],
    "mnemonic": "Declaration of Independence.",
    "theme": "constitution",
    "topic": "Principios",
    "special65": false,
    "variable": false,
    "source": "USCIS M-1778 (09/25)"
  },
  {
    "id": 10,
    "en": "Name two important ideas from the Declaration of Independence and the U.S. Constitution.",
    "es": "Nombra dos ideas importantes de la Declaraci\xF3n y de la Constituci\xF3n.",
    "explain": "Dos ideas que se repiten son la igualdad y la libertad. Hacen falta dos distintas.",
    "answers": [
      "Equality",
      "Liberty",
      "Social contract",
      "Natural rights",
      "Limited government",
      "Self-government"
    ],
    "memorize": "Equality and liberty",
    "required": 2,
    "vocab": [],
    "mnemonic": "Igualdad y libertad, dos palabras.",
    "theme": "constitution",
    "topic": "Principios",
    "special65": false,
    "variable": false,
    "source": "USCIS M-1778 (09/25)"
  },
  {
    "id": 11,
    "en": "The words \u201CLife, Liberty, and the pursuit of Happiness\u201D are in what founding document?",
    "es": "\xBFEn qu\xE9 documento est\xE1n las palabras \xABLife, Liberty, and the pursuit of Happiness\xBB?",
    "explain": "Esas tres palabras, vida, libertad y buscar la felicidad, est\xE1n en la Declaraci\xF3n.",
    "answers": [
      "Declaration of Independence"
    ],
    "memorize": "Declaration of Independence",
    "required": 1,
    "vocab": [],
    "mnemonic": "Vida, libertad, felicidad = Declaraci\xF3n.",
    "theme": "constitution",
    "topic": "Principios",
    "special65": false,
    "variable": false,
    "source": "USCIS M-1778 (09/25)"
  },
  {
    "id": 12,
    "en": "What is the economic system of the United States?",
    "es": "\xBFCu\xE1l es el sistema econ\xF3mico de Estados Unidos?",
    "explain": "La econom\xEDa deja que la gente compre, venda y tenga negocios. Se llama capitalismo.",
    "answers": [
      "Capitalism",
      "Free market economy"
    ],
    "memorize": "Capitalism",
    "required": 1,
    "vocab": [
      {
        "en": "capitalism",
        "es": "capitalismo"
      },
      {
        "en": "free market",
        "es": "mercado libre"
      }
    ],
    "mnemonic": "Capitalismo: comprar y vender con libertad.",
    "theme": "constitution",
    "topic": "Principios",
    "special65": true,
    "variable": false,
    "source": "USCIS M-1778 (09/25)"
  },
  {
    "id": 13,
    "en": "What is the rule of law?",
    "es": "\xBFQu\xE9 significa el estado de derecho, the rule of law?",
    "explain": "La ley es para todos: pueblo, jefes y gobierno. Nadie est\xE1 por encima.",
    "answers": [
      "Everyone must follow the law.",
      "Leaders must obey the law.",
      "Government must obey the law.",
      "No one is above the law."
    ],
    "memorize": "No one is above the law",
    "required": 1,
    "vocab": [
      {
        "en": "rule of law",
        "es": "estado de derecho"
      },
      {
        "en": "above",
        "es": "por encima"
      }
    ],
    "mnemonic": "Nadie por encima de la ley.",
    "theme": "constitution",
    "topic": "Principios",
    "special65": false,
    "variable": false,
    "source": "USCIS M-1778 (09/25)"
  },
  {
    "id": 14,
    "en": "Many documents influenced the U.S. Constitution. Name one.",
    "es": "Muchos documentos influyeron en la Constituci\xF3n. Nombra uno.",
    "explain": "Otros papeles viejos dieron ideas a la Constituci\xF3n. Con decir uno basta.",
    "answers": [
      "Declaration of Independence",
      "Articles of Confederation",
      "Federalist Papers",
      "Anti-Federalist Papers",
      "Virginia Declaration of Rights",
      "Fundamental Orders of Connecticut",
      "Mayflower Compact",
      "Iroquois Great Law of Peace"
    ],
    "memorize": "Federalist Papers",
    "required": 1,
    "vocab": [],
    "mnemonic": "Un papel viejo que dio ideas.",
    "theme": "constitution",
    "topic": "Principios",
    "special65": false,
    "variable": false,
    "source": "USCIS M-1778 (09/25)"
  },
  {
    "id": 15,
    "en": "There are three branches of government. Why?",
    "es": "Hay tres ramas de gobierno. \xBFPor qu\xE9?",
    "explain": "Si todo el poder est\xE1 en un solo sitio, ese sitio se vuelve demasiado fuerte.",
    "answers": [
      "So one part does not become too powerful",
      "Checks and balances",
      "Separation of powers"
    ],
    "memorize": "Checks and balances",
    "required": 1,
    "vocab": [],
    "mnemonic": "Tres ramas para que ninguna se coma a las otras.",
    "theme": "capitol",
    "topic": "Congreso",
    "special65": false,
    "variable": false,
    "source": "USCIS M-1778 (09/25)"
  },
  {
    "id": 16,
    "en": "Name the three branches of government.",
    "es": "Nombra las tres ramas del gobierno.",
    "explain": "Las tres ramas son: legislativo, ejecutivo y judicial. Hay que decir las tres.",
    "answers": [
      "Legislative, executive, and judicial",
      "Congress, president, and the courts"
    ],
    "memorize": "Legislative, executive, and judicial",
    "required": 3,
    "groups": [
      [
        "legislative",
        "congress"
      ],
      [
        "executive",
        "president"
      ],
      [
        "judicial",
        "court",
        "courts"
      ]
    ],
    "vocab": [],
    "mnemonic": "Legislativo, ejecutivo, judicial.",
    "theme": "capitol",
    "topic": "Congreso",
    "special65": false,
    "variable": false,
    "source": "USCIS M-1778 (09/25)"
  },
  {
    "id": 17,
    "en": "The President of the United States is in charge of which branch of government?",
    "es": "\xBFDe qu\xE9 rama est\xE1 a cargo el presidente?",
    "explain": "El presidente dirige la rama ejecutiva: hace que las leyes se cumplan.",
    "answers": [
      "Executive branch"
    ],
    "memorize": "Executive branch",
    "required": 1,
    "vocab": [],
    "mnemonic": "Presidente = ejecutivo.",
    "theme": "capitol",
    "topic": "Congreso",
    "special65": false,
    "variable": false,
    "source": "USCIS M-1778 (09/25)"
  },
  {
    "id": 18,
    "en": "What part of the federal government writes laws?",
    "es": "\xBFQu\xE9 parte del gobierno federal escribe las leyes?",
    "explain": "Quien escribe las leyes federales es el Congreso.",
    "answers": [
      "(U.S.) Congress",
      "(U.S. or national) legislature",
      "Legislative branch"
    ],
    "memorize": "Congress",
    "required": 1,
    "vocab": [],
    "mnemonic": "Congreso escribe leyes.",
    "theme": "capitol",
    "topic": "Congreso",
    "special65": false,
    "variable": false,
    "source": "USCIS M-1778 (09/25)"
  },
  {
    "id": 19,
    "en": "What are the two parts of the U.S. Congress?",
    "es": "\xBFCu\xE1les son las dos partes del Congreso?",
    "explain": "El Congreso tiene Senado y C\xE1mara de Representantes. Las dos.",
    "answers": [
      "Senate and House (of Representatives)"
    ],
    "memorize": "Senate and House",
    "required": 2,
    "groups": [
      [
        "senate"
      ],
      [
        "house",
        "representatives"
      ]
    ],
    "vocab": [],
    "mnemonic": "Senado y C\xE1mara.",
    "theme": "capitol",
    "topic": "Congreso",
    "special65": false,
    "variable": false,
    "source": "USCIS M-1778 (09/25)"
  },
  {
    "id": 20,
    "en": "Name one power of the U.S. Congress.",
    "es": "Nombra un poder del Congreso de Estados Unidos.",
    "explain": "El Congreso puede escribir leyes, declarar la guerra o armar el presupuesto. Di una.",
    "answers": [
      "Writes laws",
      "Declares war",
      "Makes the federal budget"
    ],
    "memorize": "Writes laws",
    "required": 1,
    "vocab": [],
    "mnemonic": "Leyes, guerra o presupuesto.",
    "theme": "capitol",
    "topic": "Congreso",
    "special65": true,
    "variable": false,
    "source": "USCIS M-1778 (09/25)"
  },
  {
    "id": 21,
    "en": "How many U.S. senators are there?",
    "es": "\xBFCu\xE1ntos senadores de Estados Unidos hay?",
    "explain": "Hay 50 estados y cada uno manda 2 senadores. 50 por 2 son 100.",
    "answers": [
      "One hundred (100)"
    ],
    "memorize": "One hundred",
    "required": 1,
    "vocab": [
      {
        "en": "senator",
        "es": "senador"
      },
      {
        "en": "hundred",
        "es": "cien"
      }
    ],
    "mnemonic": "50 estados por 2 = 100.",
    "theme": "capitol",
    "topic": "Congreso",
    "special65": false,
    "variable": false,
    "formula": "50 \xD7 2 = 100",
    "source": "USCIS M-1778 (09/25)"
  },
  {
    "id": 22,
    "en": "How long is a term for a U.S. senator?",
    "es": "\xBFCu\xE1ntos a\xF1os dura el cargo de un senador?",
    "explain": "Un senador dura seis a\xF1os en el cargo.",
    "answers": [
      "Six (6) years"
    ],
    "memorize": "Six years",
    "required": 1,
    "vocab": [],
    "mnemonic": "Seis a\xF1os.",
    "theme": "capitol",
    "topic": "Congreso",
    "special65": false,
    "variable": false,
    "source": "USCIS M-1778 (09/25)"
  },
  {
    "id": 23,
    "en": "Who is one of your state\u2019s U.S. senators now?",
    "es": "\xBFQui\xE9n es ahora uno de los senadores de tu estado?",
    "explain": "Esta respuesta es la tuya: el nombre real de un senador de donde vives.",
    "answers": [
      "Answers will vary. [District of Columbia residents and residents of U.S. territories should answer that D.C. (or the territory where the applicant lives) has no U.S. senators.]"
    ],
    "memorize": "",
    "required": 1,
    "vocab": [],
    "mnemonic": "Tu senador, con nombre y apellido.",
    "theme": "capitol",
    "topic": "Congreso",
    "special65": false,
    "variable": true,
    "variableKey": "senator",
    "source": "USCIS M-1778 (09/25)"
  },
  {
    "id": 24,
    "en": "How many voting members are in the House of Representatives?",
    "es": "\xBFCu\xE1ntos miembros con voto tiene la C\xE1mara de Representantes?",
    "explain": "La C\xE1mara tiene 435 personas con voto. El n\xFAmero sigue a la poblaci\xF3n.",
    "answers": [
      "Four hundred thirty-five (435)"
    ],
    "memorize": "Four hundred thirty-five",
    "required": 1,
    "vocab": [],
    "mnemonic": "435 con voto.",
    "theme": "capitol",
    "topic": "Congreso",
    "special65": false,
    "variable": false,
    "formula": "435",
    "source": "USCIS M-1778 (09/25)"
  },
  {
    "id": 25,
    "en": "How long is a term for a member of the House of Representatives?",
    "es": "\xBFCu\xE1ntos a\xF1os dura el cargo de un representante?",
    "explain": "Un representante dura solo dos a\xF1os.",
    "answers": [
      "Two (2) years"
    ],
    "memorize": "Two years",
    "required": 1,
    "vocab": [],
    "mnemonic": "Dos a\xF1os.",
    "theme": "capitol",
    "topic": "Congreso",
    "special65": false,
    "variable": false,
    "source": "USCIS M-1778 (09/25)"
  },
  {
    "id": 26,
    "en": "Why do U.S. representatives serve shorter terms than U.S. senators?",
    "es": "\xBFPor qu\xE9 los representantes sirven menos tiempo que los senadores?",
    "explain": "Mandatos cortos obligan a escuchar seguido lo que piensa la gente.",
    "answers": [
      "To more closely follow public opinion"
    ],
    "memorize": "To more closely follow public opinion",
    "required": 1,
    "vocab": [],
    "mnemonic": "Poco tiempo, cerca de la gente.",
    "theme": "capitol",
    "topic": "Congreso",
    "special65": false,
    "variable": false,
    "source": "USCIS M-1778 (09/25)"
  },
  {
    "id": 27,
    "en": "How many senators does each state have?",
    "es": "\xBFCu\xE1ntos senadores tiene cada estado?",
    "explain": "Cada estado, grande o peque\xF1o, tiene exactamente dos.",
    "answers": [
      "Two (2)"
    ],
    "memorize": "Two",
    "required": 1,
    "vocab": [],
    "mnemonic": "2 por estado.",
    "theme": "capitol",
    "topic": "Congreso",
    "special65": false,
    "variable": false,
    "formula": "1 estado = 2",
    "source": "USCIS M-1778 (09/25)"
  },
  {
    "id": 28,
    "en": "Why does each state have two senators?",
    "es": "\xBFPor qu\xE9 cada estado tiene dos senadores?",
    "explain": "As\xED los estados peque\xF1os no quedan sin voz. Fue un acuerdo: el Gran Compromiso.",
    "answers": [
      "Equal representation (for small states)",
      "The Great Compromise (Connecticut Compromise)"
    ],
    "memorize": "Equal representation",
    "required": 1,
    "vocab": [],
    "mnemonic": "Estados peque\xF1os tambi\xE9n cuentan.",
    "theme": "capitol",
    "topic": "Congreso",
    "special65": false,
    "variable": false,
    "source": "USCIS M-1778 (09/25)"
  },
  {
    "id": 29,
    "en": "Name your U.S. representative.",
    "es": "\xBFC\xF3mo se llama tu representante en el Congreso?",
    "explain": "Debes decir el nombre real de tu representante en la C\xE1mara.",
    "answers": [
      "Answers will vary. [Residents of territories with nonvoting Delegates or Resident Commissioners may provide the name of that Delegate or Commissioner. Also acceptable is any statement that the territory has no (voting) representatives in Congress.]"
    ],
    "memorize": "",
    "required": 1,
    "vocab": [],
    "mnemonic": "Tu representante, el de tu distrito.",
    "theme": "capitol",
    "topic": "Congreso",
    "special65": false,
    "variable": true,
    "variableKey": "representative",
    "source": "USCIS M-1778 (09/25)"
  },
  {
    "id": 30,
    "en": "What is the name of the Speaker of the House of Representatives now?",
    "es": "\xBFC\xF3mo se llama ahora quien preside la C\xE1mara de Representantes?",
    "explain": "Quien dirige la C\xE1mara es el Speaker. El nombre cambia si cambia la persona.",
    "answers": [
      "Visit uscis.gov/citizenship/testupdates for the name of the Speaker of the House of Representatives."
    ],
    "memorize": "",
    "required": 1,
    "vocab": [],
    "mnemonic": "El Speaker dirige la C\xE1mara.",
    "theme": "capitol",
    "topic": "Congreso",
    "special65": true,
    "variable": true,
    "variableKey": "speaker",
    "source": "USCIS M-1778 (09/25)"
  },
  {
    "id": 31,
    "en": "Who does a U.S. senator represent?",
    "es": "\xBFA qui\xE9n representa un senador?",
    "explain": "Un senador habla por la gente de todo su estado.",
    "answers": [
      "Citizens of their state",
      "People of their state"
    ],
    "memorize": "People of their state",
    "required": 1,
    "vocab": [],
    "mnemonic": "El senador es de todo el estado.",
    "theme": "capitol",
    "topic": "Congreso",
    "special65": false,
    "variable": false,
    "source": "USCIS M-1778 (09/25)"
  },
  {
    "id": 32,
    "en": "Who elects U.S. senators?",
    "es": "\xBFQui\xE9n elige a los senadores?",
    "explain": "Lo eligen los ciudadanos de su estado.",
    "answers": [
      "Citizens from their state"
    ],
    "memorize": "Citizens from their state",
    "required": 1,
    "vocab": [],
    "mnemonic": "Su estado lo elige.",
    "theme": "capitol",
    "topic": "Congreso",
    "special65": false,
    "variable": false,
    "source": "USCIS M-1778 (09/25)"
  },
  {
    "id": 33,
    "en": "Who does a member of the House of Representatives represent?",
    "es": "\xBFA qui\xE9n representa un miembro de la C\xE1mara?",
    "explain": "Un representante habla por la gente de su distrito, no de todo el pa\xEDs.",
    "answers": [
      "Citizens in their (congressional) district",
      "Citizens in their district",
      "People from their (congressional) district",
      "People in their district"
    ],
    "memorize": "People in their district",
    "required": 1,
    "vocab": [],
    "mnemonic": "El representante es de su distrito.",
    "theme": "capitol",
    "topic": "Congreso",
    "special65": false,
    "variable": false,
    "source": "USCIS M-1778 (09/25)"
  },
  {
    "id": 34,
    "en": "Who elects members of the House of Representatives?",
    "es": "\xBFQui\xE9n elige a los miembros de la C\xE1mara?",
    "explain": "Lo eligen los ciudadanos de ese distrito.",
    "answers": [
      "Citizens from their (congressional) district"
    ],
    "memorize": "Citizens from their district",
    "required": 1,
    "vocab": [],
    "mnemonic": "Su distrito lo elige.",
    "theme": "capitol",
    "topic": "Congreso",
    "special65": false,
    "variable": false,
    "source": "USCIS M-1778 (09/25)"
  },
  {
    "id": 35,
    "en": "Some states have more representatives than other states. Why?",
    "es": "\xBFPor qu\xE9 unos estados tienen m\xE1s representantes que otros?",
    "explain": "El estado con m\xE1s gente recibe m\xE1s asientos en la C\xE1mara.",
    "answers": [
      "(Because of) the state\u2019s population",
      "(Because) they have more people",
      "(Because) some states have more people"
    ],
    "memorize": "they have more people",
    "required": 1,
    "vocab": [],
    "mnemonic": "M\xE1s gente, m\xE1s representantes.",
    "theme": "capitol",
    "topic": "Congreso",
    "special65": false,
    "variable": false,
    "source": "USCIS M-1778 (09/25)"
  },
  {
    "id": 36,
    "en": "The President of the United States is elected for how many years?",
    "es": "\xBFPor cu\xE1ntos a\xF1os se elige al presidente?",
    "explain": "El presidente se elige por cuatro a\xF1os.",
    "answers": [
      "Four (4) years"
    ],
    "memorize": "Four years",
    "required": 1,
    "vocab": [],
    "mnemonic": "Cuatro a\xF1os.",
    "theme": "whitehouse",
    "topic": "Presidencia",
    "special65": true,
    "variable": false,
    "formula": "4 a\xF1os",
    "source": "USCIS M-1778 (09/25)"
  },
  {
    "id": 37,
    "en": "The President of the United States can serve only two terms. Why?",
    "es": "El presidente solo puede cumplir dos mandatos. \xBFPor qu\xE9?",
    "explain": "La Enmienda 22 pone un tope de dos mandatos para que no acumule demasiado poder.",
    "answers": [
      "(Because of) the 22nd Amendment",
      "To keep the president from becoming too powerful"
    ],
    "memorize": "the 22nd Amendment",
    "required": 1,
    "vocab": [],
    "mnemonic": "Dos mandatos, Enmienda 22.",
    "theme": "whitehouse",
    "topic": "Presidencia",
    "special65": false,
    "variable": false,
    "source": "USCIS M-1778 (09/25)"
  },
  {
    "id": 38,
    "en": "What is the name of the President of the United States now?",
    "es": "\xBFC\xF3mo se llama ahora el presidente de Estados Unidos?",
    "explain": "Di el nombre de quien es presidente el d\xEDa de tu entrevista. Cambia con las elecciones.",
    "answers": [
      "Visit uscis.gov/citizenship/testupdates for the name of the President of the United States."
    ],
    "memorize": "",
    "required": 1,
    "vocab": [
      {
        "en": "president",
        "es": "presidente"
      },
      {
        "en": "now",
        "es": "ahora"
      }
    ],
    "mnemonic": "El presidente de ahora.",
    "theme": "whitehouse",
    "topic": "Presidencia",
    "special65": true,
    "variable": true,
    "variableKey": "president",
    "source": "USCIS M-1778 (09/25)"
  },
  {
    "id": 39,
    "en": "What is the name of the Vice President of the United States now?",
    "es": "\xBFC\xF3mo se llama ahora el vicepresidente?",
    "explain": "Di el nombre de quien es vicepresidente ahora. Tambi\xE9n cambia.",
    "answers": [
      "Visit uscis.gov/citizenship/testupdates for the name of the Vice President of the United States."
    ],
    "memorize": "",
    "required": 1,
    "vocab": [],
    "mnemonic": "El vicepresidente de ahora.",
    "theme": "whitehouse",
    "topic": "Presidencia",
    "special65": true,
    "variable": true,
    "variableKey": "vicePresident",
    "source": "USCIS M-1778 (09/25)"
  },
  {
    "id": 40,
    "en": "If the president can no longer serve, who becomes president?",
    "es": "Si el presidente ya no puede servir, \xBFqui\xE9n pasa a ser presidente?",
    "explain": "Si el presidente no puede seguir, entra el vicepresidente.",
    "answers": [
      "The Vice President (of the United States)"
    ],
    "memorize": "The Vice President",
    "required": 1,
    "vocab": [],
    "mnemonic": "Si falta el presidente, entra el vice.",
    "theme": "whitehouse",
    "topic": "Presidencia",
    "special65": false,
    "variable": false,
    "source": "USCIS M-1778 (09/25)"
  },
  {
    "id": 41,
    "en": "Name one power of the president.",
    "es": "Nombra un poder del presidente.",
    "explain": "Puede firmar leyes, vetarlas, hacerlas cumplir o mandar al ej\xE9rcito. Con una basta.",
    "answers": [
      "Signs bills into law",
      "Vetoes bills",
      "Enforces laws",
      "Commander in Chief (of the military)",
      "Chief diplomat",
      "Appoints federal judges"
    ],
    "memorize": "Vetoes bills",
    "required": 1,
    "vocab": [],
    "mnemonic": "Firma, veta o manda el ej\xE9rcito.",
    "theme": "whitehouse",
    "topic": "Presidencia",
    "special65": false,
    "variable": false,
    "source": "USCIS M-1778 (09/25)"
  },
  {
    "id": 42,
    "en": "Who is Commander in Chief of the U.S. military?",
    "es": "\xBFQui\xE9n manda las fuerzas armadas de Estados Unidos?",
    "explain": "El comandante en jefe de las fuerzas armadas es el presidente.",
    "answers": [
      "The President (of the United States)"
    ],
    "memorize": "The President",
    "required": 1,
    "vocab": [],
    "mnemonic": "Comandante = presidente.",
    "theme": "whitehouse",
    "topic": "Presidencia",
    "special65": false,
    "variable": false,
    "source": "USCIS M-1778 (09/25)"
  },
  {
    "id": 43,
    "en": "Who signs bills to become laws?",
    "es": "\xBFQui\xE9n firma los proyectos para convertirlos en ley?",
    "explain": "El presidente firma un proyecto y entonces se vuelve ley.",
    "answers": [
      "The President (of the United States)"
    ],
    "memorize": "The President",
    "required": 1,
    "vocab": [],
    "mnemonic": "La firma del presidente hace la ley.",
    "theme": "whitehouse",
    "topic": "Presidencia",
    "special65": false,
    "variable": false,
    "source": "USCIS M-1778 (09/25)"
  },
  {
    "id": 44,
    "en": "Who vetoes bills?",
    "es": "\xBFQui\xE9n puede rechazar, o vetar, un proyecto de ley?",
    "explain": "Vetar es decir que no a un proyecto. Lo hace el presidente.",
    "answers": [
      "The President (of the United States)"
    ],
    "memorize": "The President",
    "required": 1,
    "vocab": [],
    "mnemonic": "El veto es el no del presidente.",
    "theme": "whitehouse",
    "topic": "Presidencia",
    "special65": true,
    "variable": false,
    "source": "USCIS M-1778 (09/25)"
  },
  {
    "id": 45,
    "en": "Who appoints federal judges?",
    "es": "\xBFQui\xE9n nombra a los jueces federales?",
    "explain": "El presidente propone a los jueces federales.",
    "answers": [
      "The President (of the United States)"
    ],
    "memorize": "The President",
    "required": 1,
    "vocab": [],
    "mnemonic": "\xC9l nombra jueces.",
    "theme": "whitehouse",
    "topic": "Presidencia",
    "special65": false,
    "variable": false,
    "source": "USCIS M-1778 (09/25)"
  },
  {
    "id": 46,
    "en": "The executive branch has many parts. Name one.",
    "es": "La rama del presidente tiene muchas partes. Nombra una.",
    "explain": "Puedes decir el presidente, el Gabinete, o los departamentos federales.",
    "answers": [
      "President (of the United States)",
      "Cabinet",
      "Federal departments and agencies"
    ],
    "memorize": "Cabinet",
    "required": 1,
    "vocab": [],
    "mnemonic": "Presidente, Gabinete o agencias.",
    "theme": "whitehouse",
    "topic": "Presidencia",
    "special65": false,
    "variable": false,
    "source": "USCIS M-1778 (09/25)"
  },
  {
    "id": 47,
    "en": "What does the President\u2019s Cabinet do?",
    "es": "\xBFQu\xE9 hace el grupo de asesores del presidente, el Cabinet?",
    "explain": "El Gabinete aconseja al presidente.",
    "answers": [
      "Advises the President (of the United States)"
    ],
    "memorize": "Advises the President",
    "required": 1,
    "vocab": [],
    "mnemonic": "El Gabinete aconseja.",
    "theme": "whitehouse",
    "topic": "Presidencia",
    "special65": false,
    "variable": false,
    "source": "USCIS M-1778 (09/25)"
  },
  {
    "id": 48,
    "en": "What are two Cabinet-level positions?",
    "es": "Nombra dos puestos del nivel del Gabinete.",
    "explain": "Hay que decir dos cargos distintos, por ejemplo Secretario de Estado y Fiscal General.",
    "answers": [
      "Attorney General",
      "Secretary of Agriculture",
      "Secretary of Commerce",
      "Secretary of Education",
      "Secretary of Energy",
      "Secretary of Health and Human Services",
      "Secretary of Homeland Security",
      "Secretary of Housing and Urban Development",
      "Secretary of the Interior",
      "Secretary of Labor",
      "Secretary of State",
      "Secretary of Transportation",
      "Secretary of the Treasury",
      "Secretary of Veterans Affairs",
      "Secretary of War (Defense)",
      "Vice-President",
      "Administrator of the Environmental Protection Agency",
      "Administrator of the Small Business Administration",
      "Director of the Central Intelligence Agency",
      "Director of the Office of Management and Budget",
      "Director of National Intelligence",
      "United States Trade Representative"
    ],
    "memorize": "Secretary of State and Attorney General",
    "required": 2,
    "vocab": [],
    "mnemonic": "Dos cargos, no uno.",
    "theme": "whitehouse",
    "topic": "Presidencia",
    "special65": false,
    "variable": false,
    "source": "USCIS M-1778 (09/25)"
  },
  {
    "id": 49,
    "en": "Why is the Electoral College important?",
    "es": "\xBFPor qu\xE9 importa el Colegio Electoral?",
    "explain": "El Colegio Electoral es quien decide qu\xE9 candidato gana la presidencia.",
    "answers": [
      "It decides who is elected president.",
      "It provides a compromise between the popular election of the president and congressional selection."
    ],
    "memorize": "It decides who is elected president",
    "required": 1,
    "vocab": [],
    "mnemonic": "El Colegio Electoral elige presidente.",
    "theme": "whitehouse",
    "topic": "Presidencia",
    "special65": false,
    "variable": false,
    "source": "USCIS M-1778 (09/25)"
  },
  {
    "id": 50,
    "en": "What is one part of the judicial branch?",
    "es": "Nombra una parte de la rama de los tribunales.",
    "explain": "Puedes decir la Corte Suprema o los tribunales federales.",
    "answers": [
      "Supreme Court",
      "Federal Courts"
    ],
    "memorize": "Supreme Court",
    "required": 1,
    "vocab": [],
    "mnemonic": "Corte Suprema o cortes federales.",
    "theme": "court",
    "topic": "Tribunales",
    "special65": false,
    "variable": false,
    "source": "USCIS M-1778 (09/25)"
  },
  {
    "id": 51,
    "en": "What does the judicial branch do?",
    "es": "\xBFQu\xE9 hace la rama judicial?",
    "explain": "Los tribunales revisan leyes, las explican y resuelven pleitos.",
    "answers": [
      "Reviews laws",
      "Explains laws",
      "Resolves disputes (disagreements) about the law",
      "Decides if a law goes against the (U.S.) Constitution"
    ],
    "memorize": "Reviews laws",
    "required": 1,
    "vocab": [],
    "mnemonic": "Los jueces revisan la ley.",
    "theme": "court",
    "topic": "Tribunales",
    "special65": false,
    "variable": false,
    "source": "USCIS M-1778 (09/25)"
  },
  {
    "id": 52,
    "en": "What is the highest court in the United States?",
    "es": "\xBFCu\xE1l es el tribunal m\xE1s alto del pa\xEDs?",
    "explain": "El tribunal m\xE1s alto se llama Supreme Court.",
    "answers": [
      "Supreme Court"
    ],
    "memorize": "Supreme Court",
    "required": 1,
    "vocab": [
      {
        "en": "court",
        "es": "tribunal"
      },
      {
        "en": "supreme",
        "es": "supremo"
      }
    ],
    "mnemonic": "Supreme Court es la m\xE1s alta.",
    "theme": "court",
    "topic": "Tribunales",
    "special65": true,
    "variable": false,
    "source": "USCIS M-1778 (09/25)"
  },
  {
    "id": 53,
    "en": "How many seats are on the Supreme Court?",
    "es": "\xBFCu\xE1ntos asientos tiene la Corte Suprema?",
    "explain": "Hay nueve asientos.",
    "answers": [
      "Nine (9)"
    ],
    "memorize": "Nine",
    "required": 1,
    "vocab": [],
    "mnemonic": "Nueve sillas.",
    "theme": "court",
    "topic": "Tribunales",
    "special65": false,
    "variable": false,
    "formula": "9",
    "source": "USCIS M-1778 (09/25)"
  },
  {
    "id": 54,
    "en": "How many Supreme Court justices are usually needed to decide a case?",
    "es": "\xBFCu\xE1ntos jueces de la Corte Suprema hacen falta, casi siempre, para decidir?",
    "explain": "Para ganar un caso suelen hacer falta cinco votos de nueve.",
    "answers": [
      "Five (5)"
    ],
    "memorize": "Five",
    "required": 1,
    "vocab": [],
    "mnemonic": "Cinco votos ganan.",
    "theme": "court",
    "topic": "Tribunales",
    "special65": false,
    "variable": false,
    "formula": "5 de 9",
    "source": "USCIS M-1778 (09/25)"
  },
  {
    "id": 55,
    "en": "How long do Supreme Court justices serve?",
    "es": "\xBFPor cu\xE1nto tiempo sirven esos jueces?",
    "explain": "Sirven de por vida, o hasta que se retiran.",
    "answers": [
      "(For) life",
      "Lifetime appointment",
      "(Until) retirement"
    ],
    "memorize": "life",
    "required": 1,
    "vocab": [],
    "mnemonic": "De por vida.",
    "theme": "court",
    "topic": "Tribunales",
    "special65": false,
    "variable": false,
    "source": "USCIS M-1778 (09/25)"
  },
  {
    "id": 56,
    "en": "Supreme Court justices serve for life. Why?",
    "es": "Sirven de por vida. \xBFPor qu\xE9?",
    "explain": "As\xED no dependen de una elecci\xF3n ni de la presi\xF3n pol\xEDtica del momento.",
    "answers": [
      "To be independent (of politics)",
      "To limit outside (political) influence"
    ],
    "memorize": "To be independent",
    "required": 1,
    "vocab": [],
    "mnemonic": "Independientes de la pol\xEDtica.",
    "theme": "court",
    "topic": "Tribunales",
    "special65": false,
    "variable": false,
    "source": "USCIS M-1778 (09/25)"
  },
  {
    "id": 57,
    "en": "Who is the Chief Justice of the United States now?",
    "es": "\xBFQui\xE9n es ahora el juez principal de Estados Unidos?",
    "explain": "El juez principal se llama Chief Justice. Confirma el nombre vigente.",
    "answers": [
      "Visit uscis.gov/citizenship/testupdates for the name of the Chief Justice of the United States."
    ],
    "memorize": "",
    "required": 1,
    "vocab": [],
    "mnemonic": "Chief Justice.",
    "theme": "court",
    "topic": "Tribunales",
    "special65": false,
    "variable": true,
    "variableKey": "chiefJustice",
    "source": "USCIS M-1778 (09/25)"
  },
  {
    "id": 58,
    "en": "Name one power that is only for the federal government.",
    "es": "Nombra un poder que solo tiene el gobierno federal.",
    "explain": "El gobierno federal, no un estado, imprime dinero, declara la guerra o firma tratados. Di uno.",
    "answers": [
      "Print paper money",
      "Mint coins",
      "Declare war",
      "Create an army",
      "Make treaties",
      "Set foreign policy"
    ],
    "memorize": "Mint coins",
    "required": 1,
    "vocab": [],
    "mnemonic": "Dinero, guerra y tratados: federal.",
    "theme": "capitol",
    "topic": "Derechos y deberes",
    "special65": false,
    "variable": false,
    "source": "USCIS M-1778 (09/25)"
  },
  {
    "id": 59,
    "en": "Name one power that is only for the states.",
    "es": "Nombra un poder que solo tienen los estados.",
    "explain": "Los estados se ocupan de escuelas, polic\xEDa, bomberos o licencias de manejar. Di uno.",
    "answers": [
      "Provide schooling and education",
      "Provide protection (police)",
      "Provide safety (fire departments)",
      "Give a driver\u2019s license",
      "Approve zoning and land use"
    ],
    "memorize": "Provide safety",
    "required": 1,
    "vocab": [],
    "mnemonic": "Escuela y polic\xEDa: del estado.",
    "theme": "capitol",
    "topic": "Derechos y deberes",
    "special65": false,
    "variable": false,
    "source": "USCIS M-1778 (09/25)"
  },
  {
    "id": 60,
    "en": "What is the purpose of the 10th Amendment?",
    "es": "\xBFPara qu\xE9 sirve la Enmienda 10?",
    "explain": "Lo que la Constituci\xF3n no dio al gobierno federal queda para los estados o para la gente.",
    "answers": [
      "(It states that the) powers not given to the federal government belong to the states or to the people."
    ],
    "memorize": "powers not given to the federal government belong to the states or to the people",
    "required": 1,
    "vocab": [],
    "mnemonic": "Lo que no se dio al federal, queda abajo.",
    "theme": "capitol",
    "topic": "Derechos y deberes",
    "special65": false,
    "variable": false,
    "source": "USCIS M-1778 (09/25)"
  },
  {
    "id": 61,
    "en": "Who is the governor of your state now?",
    "es": "\xBFQui\xE9n es ahora el gobernador de tu estado?",
    "explain": "Di el nombre real del gobernador de tu estado. En Washington D.C. no hay gobernador.",
    "answers": [
      "Answers will vary. [District of Columbia residents should answer that D.C. does not have a governor.]"
    ],
    "memorize": "",
    "required": 1,
    "vocab": [],
    "mnemonic": "Tu gobernador.",
    "theme": "capitol",
    "topic": "Derechos y deberes",
    "special65": true,
    "variable": true,
    "variableKey": "governor",
    "source": "USCIS M-1778 (09/25)"
  },
  {
    "id": 62,
    "en": "What is the capital of your state?",
    "es": "\xBFCu\xE1l es la capital de tu estado?",
    "explain": "Di la capital de tu estado. En Nueva York es Albany.",
    "answers": [
      "Answers will vary. [District of Columbia residents should answer that D.C. is not a state and does not have a capital. Residents of U.S. territories should name the capital of the territory.]"
    ],
    "memorize": "",
    "required": 1,
    "vocab": [],
    "mnemonic": "Tu capital.",
    "theme": "capitol",
    "topic": "Derechos y deberes",
    "special65": false,
    "variable": true,
    "variableKey": "capital",
    "source": "USCIS M-1778 (09/25)"
  },
  {
    "id": 63,
    "en": "There are four amendments to the U.S. Constitution about who can vote. Describe one of them.",
    "es": "Hay cuatro enmiendas sobre qui\xE9n puede votar. Describe una.",
    "explain": "Por ejemplo: votan los ciudadanos de 18 a\xF1os o m\xE1s, y no hay que pagar para votar.",
    "answers": [
      "Citizens eighteen (18) and older (can vote).",
      "You don\u2019t have to pay (a poll tax) to vote.",
      "Any citizen can vote. (Women and men can vote.)",
      "A male citizen of any race (can vote)."
    ],
    "memorize": "Any citizen can vote",
    "required": 1,
    "vocab": [],
    "mnemonic": "18 a\xF1os, sin pagar por votar.",
    "theme": "capitol",
    "topic": "Derechos y deberes",
    "special65": false,
    "variable": false,
    "source": "USCIS M-1778 (09/25)"
  },
  {
    "id": 64,
    "en": "Who can vote in federal elections, run for federal office, and serve on a jury in the United States?",
    "es": "\xBFQui\xE9n puede votar en elecciones federales, ser candidato y estar en un jurado?",
    "explain": "Esas tres cosas son de los ciudadanos de Estados Unidos.",
    "answers": [
      "Citizens",
      "Citizens of the United States",
      "U.S. citizens"
    ],
    "memorize": "Citizens",
    "required": 1,
    "vocab": [],
    "mnemonic": "Ciudadanos.",
    "theme": "capitol",
    "topic": "Derechos y deberes",
    "special65": false,
    "variable": false,
    "source": "USCIS M-1778 (09/25)"
  },
  {
    "id": 65,
    "en": "What are three rights of everyone living in the United States?",
    "es": "Di tres derechos de toda persona que vive en Estados Unidos.",
    "explain": "Hay que decir tres derechos distintos, por ejemplo expresi\xF3n, religi\xF3n y reuni\xF3n.",
    "answers": [
      "Freedom of expression",
      "Freedom of speech",
      "Freedom of assembly",
      "Freedom to petition the government",
      "Freedom of religion",
      "The right to bear arms"
    ],
    "memorize": "Freedom of speech, freedom of religion, and freedom of assembly",
    "required": 3,
    "vocab": [],
    "mnemonic": "Tres derechos, tres palabras distintas.",
    "theme": "capitol",
    "topic": "Derechos y deberes",
    "special65": false,
    "variable": false,
    "source": "USCIS M-1778 (09/25)"
  },
  {
    "id": 66,
    "en": "What do we show loyalty to when we say the Pledge of Allegiance?",
    "es": "Cuando decimos el Pledge of Allegiance, \xBFa qu\xE9 prometemos lealtad?",
    "explain": "El juramento muestra lealtad a Estados Unidos y a la bandera.",
    "answers": [
      "The United States",
      "The flag"
    ],
    "memorize": "The flag",
    "required": 1,
    "vocab": [
      {
        "en": "pledge",
        "es": "juramento"
      },
      {
        "en": "flag",
        "es": "bandera"
      }
    ],
    "mnemonic": "Lealtad al pa\xEDs y a la bandera.",
    "theme": "capitol",
    "topic": "Derechos y deberes",
    "special65": true,
    "variable": false,
    "source": "USCIS M-1778 (09/25)"
  },
  {
    "id": 67,
    "en": "Name two promises that new citizens make in the Oath of Allegiance.",
    "es": "Nombra dos promesas del juramento de los nuevos ciudadanos.",
    "explain": "Hay que decir dos promesas distintas del juramento.",
    "answers": [
      "Give up loyalty to other countries",
      "Defend the (U.S.) Constitution",
      "Obey the laws of the United States",
      "Serve in the military (if needed)",
      "Serve (help, do important work for) the nation (if needed)",
      "Be loyal to the United States"
    ],
    "memorize": "Obey the laws and be loyal to the United States",
    "required": 2,
    "vocab": [],
    "mnemonic": "Dos promesas del juramento.",
    "theme": "capitol",
    "topic": "Derechos y deberes",
    "special65": false,
    "variable": false,
    "source": "USCIS M-1778 (09/25)"
  },
  {
    "id": 68,
    "en": "How can people become United States citizens?",
    "es": "\xBFDe qu\xE9 maneras puede una persona llegar a ser ciudadana?",
    "explain": "Se puede nacer ciudadano, naturalizarse o recibir la ciudadan\xEDa por las reglas del Congreso.",
    "answers": [
      "Be born in the United States, under the conditions set by the 14th Amendment",
      "Naturalize",
      "Derive citizenship (under conditions set by Congress)"
    ],
    "memorize": "Naturalize",
    "required": 1,
    "vocab": [],
    "mnemonic": "Nacer, naturalizarse o derivar.",
    "theme": "capitol",
    "topic": "Derechos y deberes",
    "special65": false,
    "variable": false,
    "source": "USCIS M-1778 (09/25)"
  },
  {
    "id": 69,
    "en": "What are two examples of civic participation in the United States?",
    "es": "Di dos ejemplos de participar en la vida c\xEDvica.",
    "explain": "Participar es, por ejemplo, votar y hablar con un funcionario. Di dos cosas distintas.",
    "answers": [
      "Vote",
      "Run for office",
      "Join a political party",
      "Help with a campaign",
      "Join a civic group",
      "Join a community group",
      "Give an elected official your opinion (on an issue)",
      "Contact elected officials",
      "Support or oppose an issue or policy",
      "Write to a newspaper"
    ],
    "memorize": "Vote and contact elected officials",
    "required": 2,
    "vocab": [],
    "mnemonic": "Votar y participar, dos acciones.",
    "theme": "capitol",
    "topic": "Derechos y deberes",
    "special65": false,
    "variable": false,
    "source": "USCIS M-1778 (09/25)"
  },
  {
    "id": 70,
    "en": "What is one way Americans can serve their country?",
    "es": "Di una forma en que la gente puede servir al pa\xEDs.",
    "explain": "Servir puede ser votar, pagar impuestos u obedecer la ley. Di una.",
    "answers": [
      "Vote",
      "Pay taxes",
      "Obey the law",
      "Serve in the military",
      "Run for office",
      "Work for local, state, or federal government"
    ],
    "memorize": "Vote",
    "required": 1,
    "vocab": [],
    "mnemonic": "Una forma de servir.",
    "theme": "capitol",
    "topic": "Derechos y deberes",
    "special65": false,
    "variable": false,
    "source": "USCIS M-1778 (09/25)"
  },
  {
    "id": 71,
    "en": "Why is it important to pay federal taxes?",
    "es": "\xBFPor qu\xE9 importa pagar los impuestos federales?",
    "explain": "Los impuestos pagan al gobierno federal. La ley y la Constituci\xF3n los piden.",
    "answers": [
      "Required by law",
      "All people pay to fund the federal government",
      "Required by the (U.S.) Constitution (16th Amendment)",
      "Civic duty"
    ],
    "memorize": "Civic duty",
    "required": 1,
    "vocab": [],
    "mnemonic": "Impuestos mantienen al pa\xEDs.",
    "theme": "capitol",
    "topic": "Derechos y deberes",
    "special65": false,
    "variable": false,
    "source": "USCIS M-1778 (09/25)"
  },
  {
    "id": 72,
    "en": "It is important for all men age 18 through 25 to register for the Selective Service. Name one reason why.",
    "es": "Los hombres de 18 a 25 a\xF1os deben registrarse en el Selective Service. Di una raz\xF3n.",
    "explain": "Es un deber legal y hace que un reclutamiento, si hiciera falta, sea parejo.",
    "answers": [
      "Required by law",
      "Civic duty",
      "Makes the draft fair, if needed"
    ],
    "memorize": "Civic duty",
    "required": 1,
    "vocab": [],
    "mnemonic": "Registro de los 18 a 25.",
    "theme": "capitol",
    "topic": "Derechos y deberes",
    "special65": false,
    "variable": false,
    "source": "USCIS M-1778 (09/25)"
  },
  {
    "id": 73,
    "en": "The colonists came to America for many reasons. Name one.",
    "es": "\xBFPor qu\xE9 vinieron muchos colonos a Am\xE9rica? Di una raz\xF3n.",
    "explain": "Vinieron por libertad, por religi\xF3n o por trabajo. Con una raz\xF3n basta.",
    "answers": [
      "Freedom",
      "Political liberty",
      "Religious freedom",
      "Economic opportunity",
      "Escape persecution"
    ],
    "memorize": "Freedom",
    "required": 1,
    "vocab": [],
    "mnemonic": "Libertad o trabajo.",
    "theme": "constitution",
    "topic": "Fundaci\xF3n",
    "special65": false,
    "variable": false,
    "source": "USCIS M-1778 (09/25)"
  },
  {
    "id": 74,
    "en": "Who lived in America before the Europeans arrived?",
    "es": "\xBFQui\xE9nes viv\xEDan en Am\xE9rica antes de la llegada de los europeos?",
    "explain": "Antes viv\xEDan aqu\xED los ind\xEDgenas americanos, American Indians o Native Americans.",
    "answers": [
      "American Indians",
      "Native Americans"
    ],
    "memorize": "American Indians",
    "required": 1,
    "vocab": [],
    "mnemonic": "Ind\xEDgenas primero.",
    "theme": "constitution",
    "topic": "Fundaci\xF3n",
    "special65": true,
    "variable": false,
    "source": "USCIS M-1778 (09/25)"
  },
  {
    "id": 75,
    "en": "What group of people was taken and sold as slaves?",
    "es": "\xBFA qu\xE9 grupo de personas se llev\xF3 y se vendi\xF3 como esclavas?",
    "explain": "A muchas personas de \xC1frica se las secuestr\xF3 y se las vendi\xF3 como esclavas.",
    "answers": [
      "Africans",
      "People from Africa"
    ],
    "memorize": "Africans",
    "required": 1,
    "vocab": [],
    "mnemonic": "Personas de \xC1frica, esclavizadas.",
    "theme": "constitution",
    "topic": "Fundaci\xF3n",
    "special65": false,
    "variable": false,
    "source": "USCIS M-1778 (09/25)"
  },
  {
    "id": 76,
    "en": "What war did the Americans fight to win independence from Britain?",
    "es": "\xBFQu\xE9 guerra pelearon los americanos para separarse de Gran Breta\xF1a?",
    "explain": "Esa guerra es la American Revolution, la guerra de independencia.",
    "answers": [
      "American Revolution",
      "The (American) Revolutionary War",
      "War for (American) Independence"
    ],
    "memorize": "American Revolution",
    "required": 1,
    "vocab": [],
    "mnemonic": "American Revolution.",
    "theme": "constitution",
    "topic": "Fundaci\xF3n",
    "special65": false,
    "variable": false,
    "source": "USCIS M-1778 (09/25)"
  },
  {
    "id": 77,
    "en": "Name one reason why the Americans declared independence from Britain.",
    "es": "Di una raz\xF3n por la que declararon la independencia.",
    "explain": "Una raz\xF3n fue el impuesto sin representaci\xF3n: taxation without representation.",
    "answers": [
      "High taxes",
      "Taxation without representation",
      "British soldiers stayed in Americans\u2019 houses (boarding, quartering)",
      "They did not have self-government",
      "Boston Massacre",
      "Boston Tea Party (Tea Act)",
      "Stamp Act",
      "Sugar Act",
      "Townshend Acts",
      "Intolerable (Coercive) Acts"
    ],
    "memorize": "Stamp Act",
    "required": 1,
    "vocab": [],
    "mnemonic": "Impuesto sin voz.",
    "theme": "constitution",
    "topic": "Fundaci\xF3n",
    "special65": false,
    "variable": false,
    "source": "USCIS M-1778 (09/25)"
  },
  {
    "id": 78,
    "en": "Who wrote the Declaration of Independence?",
    "es": "\xBFQui\xE9n escribi\xF3 la Declaraci\xF3n de Independencia?",
    "explain": "El autor principal fue Thomas Jefferson.",
    "answers": [
      "(Thomas) Jefferson"
    ],
    "memorize": "Jefferson",
    "required": 1,
    "vocab": [],
    "mnemonic": "Jefferson.",
    "theme": "constitution",
    "topic": "Fundaci\xF3n",
    "special65": true,
    "variable": false,
    "source": "USCIS M-1778 (09/25)"
  },
  {
    "id": 79,
    "en": "When was the Declaration of Independence adopted?",
    "es": "\xBFCu\xE1ndo se adopt\xF3 la Declaraci\xF3n de Independencia?",
    "explain": "Fue el 4 de julio de 1776.",
    "answers": [
      "July 4, 1776"
    ],
    "memorize": "July 4, 1776",
    "required": 1,
    "vocab": [],
    "mnemonic": "4 de julio de 1776.",
    "theme": "constitution",
    "topic": "Fundaci\xF3n",
    "special65": false,
    "variable": false,
    "source": "USCIS M-1778 (09/25)"
  },
  {
    "id": 80,
    "en": "The American Revolution had many important events. Name one.",
    "es": "La Revoluci\xF3n tuvo varios momentos importantes. Nombra uno.",
    "explain": "Puedes decir Yorktown, Saratoga o la propia Declaraci\xF3n. Con uno basta.",
    "answers": [
      "(Battle of) Bunker Hill",
      "Declaration of Independence",
      "Washington Crossing the Delaware (Battle of Trenton)",
      "(Battle of) Saratoga",
      "Valley Forge (Encampment)",
      "(Battle of) Yorktown (British surrender at Yorktown)"
    ],
    "memorize": "Saratoga",
    "required": 1,
    "vocab": [],
    "mnemonic": "Un momento de la guerra.",
    "theme": "constitution",
    "topic": "Fundaci\xF3n",
    "special65": false,
    "variable": false,
    "source": "USCIS M-1778 (09/25)"
  },
  {
    "id": 81,
    "en": "There were 13 original states. Name five.",
    "es": "Hab\xEDa 13 estados originales. Nombra cinco.",
    "explain": "Cinco de las trece colonias. No repitas el mismo estado.",
    "answers": [
      "New Hampshire",
      "Massachusetts",
      "Rhode Island",
      "Connecticut",
      "New York",
      "New Jersey",
      "Pennsylvania",
      "Delaware",
      "Maryland",
      "Virginia",
      "North Carolina",
      "South Carolina",
      "Georgia"
    ],
    "memorize": "New Hampshire, Massachusetts, New York, Virginia, and Georgia",
    "required": 5,
    "vocab": [],
    "mnemonic": "Cinco estados, los originales.",
    "theme": "constitution",
    "topic": "Fundaci\xF3n",
    "special65": false,
    "variable": false,
    "source": "USCIS M-1778 (09/25)"
  },
  {
    "id": 82,
    "en": "What founding document was written in 1787?",
    "es": "\xBFQu\xE9 documento fundacional se escribi\xF3 en 1787?",
    "explain": "En 1787 se escribi\xF3 la Constituci\xF3n.",
    "answers": [
      "(U.S.) Constitution"
    ],
    "memorize": "Constitution",
    "required": 1,
    "vocab": [],
    "mnemonic": "1787 = Constituci\xF3n.",
    "theme": "constitution",
    "topic": "Fundaci\xF3n",
    "special65": false,
    "variable": false,
    "source": "USCIS M-1778 (09/25)"
  },
  {
    "id": 83,
    "en": "The Federalist Papers supported the passage of the U.S. Constitution. Name one of the writers.",
    "es": "Los Papeles Federalistas defend\xEDan la Constituci\xF3n. Nombra a un autor.",
    "explain": "Puedes decir Madison, Hamilton o Jay. Con uno basta.",
    "answers": [
      "(James) Madison",
      "(Alexander) Hamilton",
      "(John) Jay",
      "Publius"
    ],
    "memorize": "Jay",
    "required": 1,
    "vocab": [],
    "mnemonic": "Madison, Hamilton o Jay.",
    "theme": "constitution",
    "topic": "Fundaci\xF3n",
    "special65": false,
    "variable": false,
    "source": "USCIS M-1778 (09/25)"
  },
  {
    "id": 84,
    "en": "Why were the Federalist Papers important?",
    "es": "\xBFPor qu\xE9 importaron esos papeles?",
    "explain": "Esos textos ayudaron a la gente a entender y a aceptar la Constituci\xF3n.",
    "answers": [
      "They helped people understand the (U.S.) Constitution.",
      "They supported passing the (U.S.) Constitution."
    ],
    "memorize": "They supported passing the Constitution",
    "required": 1,
    "vocab": [],
    "mnemonic": "Ayudaron a aprobar la Constituci\xF3n.",
    "theme": "constitution",
    "topic": "Fundaci\xF3n",
    "special65": false,
    "variable": false,
    "source": "USCIS M-1778 (09/25)"
  },
  {
    "id": 85,
    "en": "Benjamin Franklin is famous for many things. Name one.",
    "es": "Benjamin Franklin es famoso por varias cosas. Nombra una.",
    "explain": "Franklin fue inventor, ayud\xF3 con la Declaraci\xF3n y organiz\xF3 el correo. Di una cosa.",
    "answers": [
      "Founded the first free public libraries",
      "First Postmaster General of the United States",
      "Helped write the Declaration of Independence",
      "Inventor",
      "U.S. diplomat"
    ],
    "memorize": "Inventor",
    "required": 1,
    "vocab": [],
    "mnemonic": "Franklin, una fama.",
    "theme": "constitution",
    "topic": "Fundaci\xF3n",
    "special65": false,
    "variable": false,
    "source": "USCIS M-1778 (09/25)"
  },
  {
    "id": 86,
    "en": "George Washington is famous for many things. Name one.",
    "es": "George Washington es famoso por varias cosas. Nombra una.",
    "explain": "Washington fue el primer presidente y general del ej\xE9rcito continental. Di una.",
    "answers": [
      "\u201CFather of Our Country\u201D",
      "First president of the United States",
      "General of the Continental Army",
      "President of the Constitutional Convention"
    ],
    "memorize": "\u201CFather of Our Country\u201D",
    "required": 1,
    "vocab": [],
    "mnemonic": "Washington, padre del pa\xEDs.",
    "theme": "constitution",
    "topic": "Fundaci\xF3n",
    "special65": true,
    "variable": false,
    "source": "USCIS M-1778 (09/25)"
  },
  {
    "id": 87,
    "en": "Thomas Jefferson is famous for many things. Name one.",
    "es": "Thomas Jefferson es famoso por varias cosas. Nombra una.",
    "explain": "Jefferson escribi\xF3 la Declaraci\xF3n y fue el tercer presidente. Di una.",
    "answers": [
      "Writer of the Declaration of Independence",
      "Third president of the United States",
      "Doubled the size of the United States (Louisiana Purchase)",
      "First Secretary of State",
      "Founded the University of Virginia",
      "Writer of the Virginia Statute on Religious Freedom"
    ],
    "memorize": "First Secretary of State",
    "required": 1,
    "vocab": [],
    "mnemonic": "Jefferson, la Declaraci\xF3n.",
    "theme": "constitution",
    "topic": "Fundaci\xF3n",
    "special65": false,
    "variable": false,
    "source": "USCIS M-1778 (09/25)"
  },
  {
    "id": 88,
    "en": "James Madison is famous for many things. Name one.",
    "es": "James Madison es famoso por varias cosas. Nombra una.",
    "explain": "Madison es el padre de la Constituci\xF3n y fue el cuarto presidente. Di una.",
    "answers": [
      "\u201CFather of the Constitution\u201D",
      "Fourth president of the United States",
      "President during the War of 1812",
      "One of the writers of the Federalist Papers"
    ],
    "memorize": "\u201CFather of the Constitution\u201D",
    "required": 1,
    "vocab": [],
    "mnemonic": "Madison, padre de la Constituci\xF3n.",
    "theme": "constitution",
    "topic": "Fundaci\xF3n",
    "special65": false,
    "variable": false,
    "source": "USCIS M-1778 (09/25)"
  },
  {
    "id": 89,
    "en": "Alexander Hamilton is famous for many things. Name one.",
    "es": "Alexander Hamilton es famoso por varias cosas. Nombra una.",
    "explain": "Hamilton organiz\xF3 el dinero del pa\xEDs nuevo y escribi\xF3 papeles federalistas. Di una.",
    "answers": [
      "First Secretary of the Treasury",
      "One of the writers of the Federalist Papers",
      "Helped establish the First Bank of the United States",
      "Aide to General George Washington",
      "Member of the Continental Congress"
    ],
    "memorize": "First Secretary of the Treasury",
    "required": 1,
    "vocab": [],
    "mnemonic": "Hamilton, el dinero.",
    "theme": "constitution",
    "topic": "Fundaci\xF3n",
    "special65": false,
    "variable": false,
    "source": "USCIS M-1778 (09/25)"
  },
  {
    "id": 90,
    "en": "What territory did the United States buy from France in 1803?",
    "es": "\xBFQu\xE9 territorio le compr\xF3 Estados Unidos a Francia en 1803?",
    "explain": "Se llam\xF3 Louisiana, o Louisiana Territory.",
    "answers": [
      "Louisiana Territory",
      "Louisiana"
    ],
    "memorize": "Louisiana",
    "required": 1,
    "vocab": [],
    "mnemonic": "Luisiana, comprada a Francia.",
    "theme": "flag",
    "topic": "Siglo XIX",
    "special65": false,
    "variable": false,
    "source": "USCIS M-1778 (09/25)"
  },
  {
    "id": 91,
    "en": "Name one war fought by the United States in the 1800s.",
    "es": "Nombra una guerra de Estados Unidos en los a\xF1os 1800.",
    "explain": "Puedes decir la Guerra de 1812, la guerra con M\xE9xico, la Civil o la de Espa\xF1a. Una.",
    "answers": [
      "War of 1812",
      "Mexican-American War",
      "Civil War",
      "Spanish-American War"
    ],
    "memorize": "Civil War",
    "required": 1,
    "vocab": [],
    "mnemonic": "Una guerra de los 1800.",
    "theme": "flag",
    "topic": "Siglo XIX",
    "special65": false,
    "variable": false,
    "source": "USCIS M-1778 (09/25)"
  },
  {
    "id": 92,
    "en": "Name the U.S. war between the North and the South.",
    "es": "\xBFC\xF3mo se llama la guerra entre el Norte y el Sur?",
    "explain": "Se llama the Civil War.",
    "answers": [
      "The Civil War"
    ],
    "memorize": "The Civil War",
    "required": 1,
    "vocab": [],
    "mnemonic": "Civil War.",
    "theme": "flag",
    "topic": "Siglo XIX",
    "special65": false,
    "variable": false,
    "source": "USCIS M-1778 (09/25)"
  },
  {
    "id": 93,
    "en": "The Civil War had many important events. Name one.",
    "es": "La Guerra Civil tuvo momentos importantes. Nombra uno.",
    "explain": "Puedes decir Gettysburg, la Proclamaci\xF3n de Emancipaci\xF3n o Appomattox. Una.",
    "answers": [
      "(Battle of) Fort Sumter",
      "Emancipation Proclamation",
      "(Battle of) Vicksburg",
      "(Battle of) Gettysburg",
      "Sherman\u2019s March",
      "(Surrender at) Appomattox",
      "(Battle of) Antietam/Sharpsburg",
      "Lincoln was assassinated."
    ],
    "memorize": "Vicksburg",
    "required": 1,
    "vocab": [],
    "mnemonic": "Un momento de esa guerra.",
    "theme": "flag",
    "topic": "Siglo XIX",
    "special65": false,
    "variable": false,
    "source": "USCIS M-1778 (09/25)"
  },
  {
    "id": 94,
    "en": "Abraham Lincoln is famous for many things. Name one.",
    "es": "Abraham Lincoln es famoso por varias cosas. Nombra una.",
    "explain": "Lincoln liber\xF3 a muchas personas esclavas y cuid\xF3 que el pa\xEDs no se partiera. Di una.",
    "answers": [
      "Freed the slaves (Emancipation Proclamation)",
      "Saved (or preserved) the Union",
      "Led the United States during the Civil War",
      "16th president of the United States",
      "Delivered the Gettysburg Address"
    ],
    "memorize": "Saved the Union",
    "required": 1,
    "vocab": [],
    "mnemonic": "Lincoln salv\xF3 la Uni\xF3n.",
    "theme": "flag",
    "topic": "Siglo XIX",
    "special65": true,
    "variable": false,
    "source": "USCIS M-1778 (09/25)"
  },
  {
    "id": 95,
    "en": "What did the Emancipation Proclamation do?",
    "es": "\xBFQu\xE9 hizo la Proclamaci\xF3n de Emancipaci\xF3n?",
    "explain": "Declar\xF3 libres a las personas esclavizadas en los estados confederados.",
    "answers": [
      "Freed the slaves",
      "Freed slaves in the Confederacy",
      "Freed slaves in the Confederate states",
      "Freed slaves in most Southern states"
    ],
    "memorize": "Freed the slaves",
    "required": 1,
    "vocab": [],
    "mnemonic": "Libertad en la Confederaci\xF3n.",
    "theme": "flag",
    "topic": "Siglo XIX",
    "special65": false,
    "variable": false,
    "source": "USCIS M-1778 (09/25)"
  },
  {
    "id": 96,
    "en": "What U.S. war ended slavery?",
    "es": "\xBFQu\xE9 guerra de Estados Unidos acab\xF3 con la esclavitud?",
    "explain": "La esclavitud termin\xF3 con la Guerra Civil.",
    "answers": [
      "The Civil War"
    ],
    "memorize": "The Civil War",
    "required": 1,
    "vocab": [],
    "mnemonic": "La esclavitud termina con la Guerra Civil.",
    "theme": "flag",
    "topic": "Siglo XIX",
    "special65": false,
    "variable": false,
    "source": "USCIS M-1778 (09/25)"
  },
  {
    "id": 97,
    "en": "What amendment says all persons born or naturalized in the United States, and subject to the jurisdiction thereof, are U.S. citizens?",
    "es": "\xBFQu\xE9 enmienda dice que quien nace o se naturaliza en el pa\xEDs, bajo su jurisdicci\xF3n, es ciudadano?",
    "explain": "Es la Enmienda 14.",
    "answers": [
      "14th Amendment"
    ],
    "memorize": "14th Amendment",
    "required": 1,
    "vocab": [],
    "mnemonic": "Enmienda 14.",
    "theme": "flag",
    "topic": "Siglo XIX",
    "special65": false,
    "variable": false,
    "source": "USCIS M-1778 (09/25)"
  },
  {
    "id": 98,
    "en": "When did all men get the right to vote?",
    "es": "\xBFCu\xE1ndo obtuvieron el voto todos los hombres?",
    "explain": "Despu\xE9s de la Guerra Civil, con la Enmienda 15, en 1870.",
    "answers": [
      "After the Civil War",
      "During Reconstruction",
      "(With the) 15th Amendment",
      "1870"
    ],
    "memorize": "1870",
    "required": 1,
    "vocab": [],
    "mnemonic": "Enmienda 15, a\xF1o 1870.",
    "theme": "flag",
    "topic": "Siglo XIX",
    "special65": false,
    "variable": false,
    "source": "USCIS M-1778 (09/25)"
  },
  {
    "id": 99,
    "en": "Name one leader of the women\u2019s rights movement in the 1800s.",
    "es": "Nombra a una l\xEDder del movimiento de las mujeres en los a\xF1os 1800.",
    "explain": "Puedes decir Susan B. Anthony o Elizabeth Cady Stanton. Con un nombre basta.",
    "answers": [
      "Susan B. Anthony",
      "Elizabeth Cady Stanton",
      "Sojourner Truth",
      "Harriet Tubman",
      "Lucretia Mott",
      "Lucy Stone"
    ],
    "memorize": "Lucy Stone",
    "required": 1,
    "vocab": [],
    "mnemonic": "Una l\xEDder, un nombre.",
    "theme": "flag",
    "topic": "Siglo XIX",
    "special65": false,
    "variable": false,
    "source": "USCIS M-1778 (09/25)"
  },
  {
    "id": 100,
    "en": "Name one war fought by the United States in the 1900s.",
    "es": "Nombra una guerra de Estados Unidos en los a\xF1os 1900.",
    "explain": "Puedes decir la Primera Guerra, la Segunda, Corea, Vietnam o el Golfo. Una.",
    "answers": [
      "World War I",
      "World War II",
      "Korean War",
      "Vietnam War",
      "(Persian) Gulf War"
    ],
    "memorize": "Gulf War",
    "required": 1,
    "vocab": [],
    "mnemonic": "Una guerra de los 1900.",
    "theme": "whitehouse",
    "topic": "Siglo XX y XXI",
    "special65": false,
    "variable": false,
    "source": "USCIS M-1778 (09/25)"
  },
  {
    "id": 101,
    "en": "Why did the United States enter World War I?",
    "es": "\xBFPor qu\xE9 entr\xF3 Estados Unidos en la Primera Guerra Mundial?",
    "explain": "Alemania atac\xF3 barcos de Estados Unidos. Tambi\xE9n se uni\xF3 a los Aliados.",
    "answers": [
      "Because Germany attacked U.S. (civilian) ships",
      "To support the Allied Powers (England, France, Italy, and Russia)",
      "To oppose the Central Powers (Germany, Austria-Hungary, the Ottoman Empire, and Bulgaria)"
    ],
    "memorize": "To support the Allied Powers",
    "required": 1,
    "vocab": [],
    "mnemonic": "Barcos y Aliados.",
    "theme": "whitehouse",
    "topic": "Siglo XX y XXI",
    "special65": false,
    "variable": false,
    "source": "USCIS M-1778 (09/25)"
  },
  {
    "id": 102,
    "en": "When did all women get the right to vote?",
    "es": "\xBFCu\xE1ndo obtuvieron el voto todas las mujeres?",
    "explain": "En 1920, con la Enmienda 19.",
    "answers": [
      "1920",
      "After World War I",
      "(With the) 19th Amendment"
    ],
    "memorize": "1920",
    "required": 1,
    "vocab": [],
    "mnemonic": "1920, Enmienda 19.",
    "theme": "whitehouse",
    "topic": "Siglo XX y XXI",
    "special65": false,
    "variable": false,
    "source": "USCIS M-1778 (09/25)"
  },
  {
    "id": 103,
    "en": "What was the Great Depression?",
    "es": "\xBFQu\xE9 fue la Gran Depresi\xF3n?",
    "explain": "Fue la recesi\xF3n econ\xF3mica m\xE1s larga de la historia moderna.",
    "answers": [
      "Longest economic recession in modern history"
    ],
    "memorize": "Longest economic recession in modern history",
    "required": 1,
    "vocab": [],
    "mnemonic": "Crisis econ\xF3mica larga.",
    "theme": "whitehouse",
    "topic": "Siglo XX y XXI",
    "special65": false,
    "variable": false,
    "source": "USCIS M-1778 (09/25)"
  },
  {
    "id": 104,
    "en": "When did the Great Depression start?",
    "es": "\xBFCu\xE1ndo empez\xF3 la Gran Depresi\xF3n?",
    "explain": "Empez\xF3 con la ca\xEDda de la bolsa en 1929.",
    "answers": [
      "The Great Crash (1929)",
      "Stock market crash of 1929"
    ],
    "memorize": "The Great Crash",
    "required": 1,
    "vocab": [],
    "mnemonic": "1929, la bolsa cae.",
    "theme": "whitehouse",
    "topic": "Siglo XX y XXI",
    "special65": false,
    "variable": false,
    "source": "USCIS M-1778 (09/25)"
  },
  {
    "id": 105,
    "en": "Who was president during the Great Depression and World War II?",
    "es": "\xBFQui\xE9n era presidente durante la Gran Depresi\xF3n y la Segunda Guerra Mundial?",
    "explain": "Franklin Roosevelt.",
    "answers": [
      "(Franklin) Roosevelt"
    ],
    "memorize": "Roosevelt",
    "required": 1,
    "vocab": [],
    "mnemonic": "Roosevelt.",
    "theme": "whitehouse",
    "topic": "Siglo XX y XXI",
    "special65": false,
    "variable": false,
    "source": "USCIS M-1778 (09/25)"
  },
  {
    "id": 106,
    "en": "Why did the United States enter World War II?",
    "es": "\xBFPor qu\xE9 entr\xF3 Estados Unidos en la Segunda Guerra Mundial?",
    "explain": "Jap\xF3n atac\xF3 Pearl Harbor. Estados Unidos se uni\xF3 a los Aliados contra el Eje.",
    "answers": [
      "(Bombing of) Pearl Harbor",
      "Japanese attacked Pearl Harbor",
      "To support the Allied Powers (England, France, and Russia)",
      "To oppose the Axis Powers (Germany, Italy, and Japan)"
    ],
    "memorize": "Pearl Harbor",
    "required": 1,
    "vocab": [],
    "mnemonic": "Pearl Harbor.",
    "theme": "whitehouse",
    "topic": "Siglo XX y XXI",
    "special65": false,
    "variable": false,
    "source": "USCIS M-1778 (09/25)"
  },
  {
    "id": 107,
    "en": "Dwight Eisenhower is famous for many things. Name one.",
    "es": "Dwight Eisenhower es famoso por varias cosas. Nombra una.",
    "explain": "Eisenhower fue general en la Segunda Guerra y m\xE1s tarde presidente. Di una.",
    "answers": [
      "General during World War II",
      "President at the end of (during) the Korean War",
      "34th president of the United States",
      "Signed the Federal-Aid Highway Act of 1956 (Created the Interstate System)"
    ],
    "memorize": "General during World War II",
    "required": 1,
    "vocab": [],
    "mnemonic": "Eisenhower, general y presidente.",
    "theme": "whitehouse",
    "topic": "Siglo XX y XXI",
    "special65": false,
    "variable": false,
    "source": "USCIS M-1778 (09/25)"
  },
  {
    "id": 108,
    "en": "Who was the United States\u2019 main rival during the Cold War?",
    "es": "\xBFCu\xE1l fue el gran rival de Estados Unidos en la Guerra Fr\xEDa?",
    "explain": "El rival fue la Soviet Union, tambi\xE9n llamada USSR o Russia.",
    "answers": [
      "Soviet Union",
      "USSR",
      "Russia"
    ],
    "memorize": "USSR",
    "required": 1,
    "vocab": [],
    "mnemonic": "Uni\xF3n Sovi\xE9tica.",
    "theme": "whitehouse",
    "topic": "Siglo XX y XXI",
    "special65": false,
    "variable": false,
    "source": "USCIS M-1778 (09/25)"
  },
  {
    "id": 109,
    "en": "During the Cold War, what was one main concern of the United States?",
    "es": "En la Guerra Fr\xEDa, \xBFcu\xE1l era una gran preocupaci\xF3n de Estados Unidos?",
    "explain": "La preocupaci\xF3n era el comunismo o una guerra nuclear.",
    "answers": [
      "Communism",
      "Nuclear war"
    ],
    "memorize": "Communism",
    "required": 1,
    "vocab": [],
    "mnemonic": "Comunismo.",
    "theme": "whitehouse",
    "topic": "Siglo XX y XXI",
    "special65": false,
    "variable": false,
    "source": "USCIS M-1778 (09/25)"
  },
  {
    "id": 110,
    "en": "Why did the United States enter the Korean War?",
    "es": "\xBFPor qu\xE9 entr\xF3 Estados Unidos en la Guerra de Corea?",
    "explain": "Para frenar el avance del comunismo.",
    "answers": [
      "To stop the spread of communism"
    ],
    "memorize": "To stop the spread of communism",
    "required": 1,
    "vocab": [],
    "mnemonic": "Parar el comunismo.",
    "theme": "whitehouse",
    "topic": "Siglo XX y XXI",
    "special65": false,
    "variable": false,
    "source": "USCIS M-1778 (09/25)"
  },
  {
    "id": 111,
    "en": "Why did the United States enter the Vietnam War?",
    "es": "\xBFPor qu\xE9 entr\xF3 Estados Unidos en la Guerra de Vietnam?",
    "explain": "Tambi\xE9n para frenar el avance del comunismo.",
    "answers": [
      "To stop the spread of communism"
    ],
    "memorize": "To stop the spread of communism",
    "required": 1,
    "vocab": [],
    "mnemonic": "Parar el comunismo.",
    "theme": "whitehouse",
    "topic": "Siglo XX y XXI",
    "special65": false,
    "variable": false,
    "source": "USCIS M-1778 (09/25)"
  },
  {
    "id": 112,
    "en": "What did the civil rights movement do?",
    "es": "\xBFQu\xE9 buscaba el movimiento por los derechos civiles?",
    "explain": "Luch\xF3 para terminar la discriminaci\xF3n racial.",
    "answers": [
      "Fought to end racial discrimination"
    ],
    "memorize": "Fought to end racial discrimination",
    "required": 1,
    "vocab": [],
    "mnemonic": "Fin de la discriminaci\xF3n racial.",
    "theme": "whitehouse",
    "topic": "Siglo XX y XXI",
    "special65": false,
    "variable": false,
    "source": "USCIS M-1778 (09/25)"
  },
  {
    "id": 113,
    "en": "Martin Luther King, Jr. is famous for many things. Name one.",
    "es": "Martin Luther King, Jr. es famoso por varias cosas. Nombra una.",
    "explain": "King luch\xF3 por la igualdad y por los derechos civiles. Di una cosa.",
    "answers": [
      "Fought for civil rights",
      "Worked for equality for all Americans",
      "Worked to ensure that people would \u201Cnot be judged by the color of their skin, but by the content of their character\u201D"
    ],
    "memorize": "Fought for civil rights",
    "required": 1,
    "vocab": [],
    "mnemonic": "Igualdad, King.",
    "theme": "whitehouse",
    "topic": "Siglo XX y XXI",
    "special65": true,
    "variable": false,
    "source": "USCIS M-1778 (09/25)"
  },
  {
    "id": 114,
    "en": "Why did the United States enter the Persian Gulf War?",
    "es": "\xBFPor qu\xE9 entr\xF3 Estados Unidos en la Guerra del Golfo P\xE9rsico?",
    "explain": "Para sacar al ej\xE9rcito de Irak de Kuwait.",
    "answers": [
      "To force the Iraqi military from Kuwait"
    ],
    "memorize": "To force the Iraqi military from Kuwait",
    "required": 1,
    "vocab": [],
    "mnemonic": "Sacar a Irak de Kuwait.",
    "theme": "whitehouse",
    "topic": "Siglo XX y XXI",
    "special65": false,
    "variable": false,
    "source": "USCIS M-1778 (09/25)"
  },
  {
    "id": 115,
    "en": "What major event happened on September 11, 2001 in the United States?",
    "es": "\xBFQu\xE9 pas\xF3 de grave el 11 de septiembre de 2001 en Estados Unidos?",
    "explain": "Terroristas atacaron a Estados Unidos.",
    "answers": [
      "Terrorists attacked the United States"
    ],
    "memorize": "Terrorists attacked the United States",
    "required": 1,
    "vocab": [],
    "mnemonic": "Terroristas atacaron al pa\xEDs.",
    "theme": "whitehouse",
    "topic": "Siglo XX y XXI",
    "special65": true,
    "variable": false,
    "source": "USCIS M-1778 (09/25)"
  },
  {
    "id": 116,
    "en": "Name one U.S. military conflict after the September 11, 2001 attacks.",
    "es": "Nombra un conflicto militar de Estados Unidos despu\xE9s de esos ataques.",
    "explain": "Puedes decir la guerra de Afganist\xE1n, la de Irak o la War on Terror. Una.",
    "answers": [
      "(Global) War on Terror",
      "War in Afghanistan",
      "War in Iraq"
    ],
    "memorize": "War in Iraq",
    "required": 1,
    "vocab": [],
    "mnemonic": "Una guerra despu\xE9s del 2001.",
    "theme": "whitehouse",
    "topic": "Siglo XX y XXI",
    "special65": false,
    "variable": false,
    "source": "USCIS M-1778 (09/25)"
  },
  {
    "id": 117,
    "en": "Name one American Indian tribe in the United States.",
    "es": "Nombra una tribu de ind\xEDgenas americanos de Estados Unidos.",
    "explain": "La lista oficial trae varias, por ejemplo Cherokee o Navajo. Con una basta.",
    "answers": [
      "Apache",
      "Blackfeet",
      "Cayuga",
      "Cherokee",
      "Cheyenne",
      "Chippewa",
      "Choctaw",
      "Creek",
      "Crow",
      "Hopi",
      "Huron",
      "Inupiat",
      "Lakota",
      "Mohawk",
      "Mohegan",
      "Navajo",
      "Oneida",
      "Onondaga",
      "Pueblo",
      "Seminole",
      "Seneca",
      "Shawnee",
      "Sioux",
      "Teton",
      "Tuscarora"
    ],
    "memorize": "Crow",
    "required": 1,
    "vocab": [],
    "mnemonic": "Una tribu, un nombre.",
    "theme": "flag",
    "topic": "S\xEDmbolos",
    "special65": false,
    "variable": false,
    "source": "USCIS M-1778 (09/25)"
  },
  {
    "id": 118,
    "en": "Name one example of an American innovation.",
    "es": "Nombra un invento o una innovaci\xF3n de Estados Unidos.",
    "explain": "Puedes decir el avi\xF3n, el foco o el circuito integrado. Una.",
    "answers": [
      "Light bulb",
      "Automobile (cars, internal combustion engine)",
      "Skyscrapers",
      "Airplane",
      "Assembly line",
      "Landing on the moon",
      "Integrated circuit (IC)"
    ],
    "memorize": "Airplane",
    "required": 1,
    "vocab": [],
    "mnemonic": "Un invento americano.",
    "theme": "flag",
    "topic": "S\xEDmbolos",
    "special65": false,
    "variable": false,
    "source": "USCIS M-1778 (09/25)"
  },
  {
    "id": 119,
    "en": "What is the capital of the United States?",
    "es": "\xBFCu\xE1l es la capital de Estados Unidos?",
    "explain": "La capital es Washington, D.C.",
    "answers": [
      "Washington, D.C."
    ],
    "memorize": "Washington, D.C",
    "required": 1,
    "vocab": [
      {
        "en": "capital",
        "es": "capital"
      },
      {
        "en": "Washington",
        "es": "Washington"
      }
    ],
    "mnemonic": "Washington, D.C.",
    "theme": "capitol",
    "topic": "S\xEDmbolos",
    "special65": false,
    "variable": false,
    "source": "USCIS M-1778 (09/25)"
  },
  {
    "id": 120,
    "en": "Where is the Statue of Liberty?",
    "es": "\xBFD\xF3nde est\xE1 la Estatua de la Libertad?",
    "explain": "Est\xE1 en el puerto de Nueva York, en Liberty Island.",
    "answers": [
      "New York (Harbor)",
      "Liberty Island [Also acceptable are New Jersey, near New York City, and on the Hudson (River).]",
      "New Jersey",
      "near New York City",
      "on the Hudson"
    ],
    "memorize": "New York",
    "required": 1,
    "vocab": [],
    "mnemonic": "Puerto de Nueva York.",
    "theme": "liberty",
    "topic": "S\xEDmbolos",
    "special65": false,
    "variable": false,
    "source": "USCIS M-1778 (09/25)"
  },
  {
    "id": 121,
    "en": "Why does the flag have 13 stripes?",
    "es": "\xBFPor qu\xE9 la bandera tiene 13 franjas?",
    "explain": "Las 13 franjas recuerdan a las 13 colonias originales.",
    "answers": [
      "(Because there were) 13 original colonies",
      "(Because the stripes) represent the original colonies"
    ],
    "memorize": "13 original colonies",
    "required": 1,
    "vocab": [],
    "mnemonic": "13 franjas, 13 colonias.",
    "theme": "flag",
    "topic": "S\xEDmbolos",
    "special65": true,
    "variable": false,
    "formula": "13 franjas",
    "source": "USCIS M-1778 (09/25)"
  },
  {
    "id": 122,
    "en": "Why does the flag have 50 stars?",
    "es": "\xBFPor qu\xE9 la bandera tiene 50 estrellas?",
    "explain": "Cada estrella es un estado. Hay 50 estados, entonces 50 estrellas.",
    "answers": [
      "(Because there is) one star for each state",
      "(Because) each star represents a state",
      "(Because there are) 50 states"
    ],
    "memorize": "50 states",
    "required": 1,
    "vocab": [],
    "mnemonic": "50 estrellas, 50 estados.",
    "theme": "flag",
    "topic": "S\xEDmbolos",
    "special65": false,
    "variable": false,
    "formula": "50 estrellas",
    "source": "USCIS M-1778 (09/25)"
  },
  {
    "id": 123,
    "en": "What is the name of the national anthem?",
    "es": "\xBFC\xF3mo se llama el himno nacional?",
    "explain": "Se llama The Star-Spangled Banner.",
    "answers": [
      "The Star-Spangled Banner"
    ],
    "memorize": "The Star-Spangled Banner",
    "required": 1,
    "vocab": [
      {
        "en": "anthem",
        "es": "himno"
      },
      {
        "en": "banner",
        "es": "bandera"
      }
    ],
    "mnemonic": "Star-Spangled Banner.",
    "theme": "flag",
    "topic": "S\xEDmbolos",
    "special65": false,
    "variable": false,
    "source": "USCIS M-1778 (09/25)"
  },
  {
    "id": 124,
    "en": "The Nation\u2019s first motto was \u201CE Pluribus Unum.\u201D What does that mean?",
    "es": "El primer lema fue \xABE Pluribus Unum\xBB. \xBFQu\xE9 quiere decir?",
    "explain": "De muchos, uno. Varios pueblos forman un solo pa\xEDs.",
    "answers": [
      "Out of many, one",
      "We all become one"
    ],
    "memorize": "Out of many, one",
    "required": 1,
    "vocab": [],
    "mnemonic": "De muchos, uno.",
    "theme": "flag",
    "topic": "S\xEDmbolos",
    "special65": false,
    "variable": false,
    "source": "USCIS M-1778 (09/25)"
  },
  {
    "id": 125,
    "en": "What is Independence Day?",
    "es": "\xBFQu\xE9 es el D\xEDa de la Independencia?",
    "explain": "Es la fiesta de la independencia, el cumplea\xF1os del pa\xEDs.",
    "answers": [
      "A holiday to celebrate U.S. independence (from Britain)",
      "The country\u2019s birthday"
    ],
    "memorize": "The country\u2019s birthday",
    "required": 1,
    "vocab": [],
    "mnemonic": "Cumplea\xF1os del pa\xEDs.",
    "theme": "flag",
    "topic": "S\xEDmbolos",
    "special65": false,
    "variable": false,
    "source": "USCIS M-1778 (09/25)"
  },
  {
    "id": 126,
    "en": "Name three national U.S. holidays.",
    "es": "Nombra tres d\xEDas festivos nacionales.",
    "explain": "Hay que decir tres fiestas distintas, por ejemplo Independence Day, Thanksgiving y Christmas.",
    "answers": [
      "New Year\u2019s Day",
      "Martin Luther King, Jr. Day",
      "Presidents Day (Washington\u2019s Birthday)",
      "Memorial Day",
      "Juneteenth",
      "Independence Day",
      "Labor Day",
      "Columbus Day",
      "Veterans Day",
      "Thanksgiving Day",
      "Christmas Day"
    ],
    "memorize": "Independence Day, Thanksgiving, and Christmas",
    "required": 3,
    "vocab": [],
    "mnemonic": "Tres fiestas.",
    "theme": "flag",
    "topic": "S\xEDmbolos",
    "special65": true,
    "variable": false,
    "source": "USCIS M-1778 (09/25)"
  },
  {
    "id": 127,
    "en": "What is Memorial Day?",
    "es": "\xBFQu\xE9 recuerda Memorial Day?",
    "explain": "Honra a los soldados que murieron en servicio.",
    "answers": [
      "A holiday to honor soldiers who died in military service"
    ],
    "memorize": "A holiday to honor soldiers who died in military service",
    "required": 1,
    "vocab": [],
    "mnemonic": "Honra a quien muri\xF3 sirviendo.",
    "theme": "flag",
    "topic": "S\xEDmbolos",
    "special65": false,
    "variable": false,
    "source": "USCIS M-1778 (09/25)"
  },
  {
    "id": 128,
    "en": "What is Veterans Day?",
    "es": "\xBFQu\xE9 recuerda Veterans Day?",
    "explain": "Honra a quienes sirven o sirvieron en las fuerzas armadas.",
    "answers": [
      "A holiday to honor people in the (U.S.) military",
      "A holiday to honor people who have served (in the U.S. military)"
    ],
    "memorize": "A holiday to honor people in the military",
    "required": 1,
    "vocab": [],
    "mnemonic": "Honra a quien sirvi\xF3.",
    "theme": "flag",
    "topic": "S\xEDmbolos",
    "special65": false,
    "variable": false,
    "source": "USCIS M-1778 (09/25)"
  }
];
var QUESTION_COUNT = QUESTIONS.length;
function questionById(id) {
  return QUESTIONS.find((question) => question.id === id);
}

// src/lib/citizenship/exam.ts
var EXAM_RULES = {
  "2025": { mode: "2025", max: 20, pass: 12, failWrong: 9 },
  "65/20": { mode: "65/20", max: 10, pass: 6, failWrong: 5 }
};
function examPool(questions, mode) {
  const pool = mode === "65/20" ? questions.filter((q) => q.special65) : questions;
  return shuffle(pool);
}
function shuffle(items) {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    const tmp = copy[i];
    copy[i] = copy[j];
    copy[j] = tmp;
  }
  return copy;
}
function examStep(correct, wrong, asked, rules) {
  if (correct >= rules.pass) return "pass";
  if (wrong >= rules.failWrong) return "fail";
  if (asked >= rules.max) return correct >= rules.pass ? "pass" : "fail";
  return "ongoing";
}

// src/lib/citizenship/mastery.ts
var SKILL_WEIGHTS = {
  assistedListening: 10,
  imitation: 10,
  independentListening: 20,
  pronunciation: 15,
  unaidedRecall: 25,
  delayedRetention: 20
};
var INTERVALS_MS = [
  10 * 60 * 1e3,
  24 * 60 * 60 * 1e3,
  3 * 24 * 60 * 60 * 1e3,
  7 * 24 * 60 * 60 * 1e3,
  14 * 24 * 60 * 60 * 1e3,
  30 * 24 * 60 * 60 * 1e3
];
var SKILL_ORDER = [
  "assistedListening",
  "imitation",
  "independentListening",
  "pronunciation",
  "unaidedRecall",
  "delayedRetention"
];
function emptySkills() {
  return {
    assistedListening: false,
    imitation: false,
    independentListening: false,
    pronunciation: false,
    unaidedRecall: false,
    delayedRetention: false
  };
}
function emptyCard(id) {
  return {
    id,
    skills: emptySkills(),
    attempts: 0,
    correct: 0,
    incorrect: 0,
    helpLevel: 0,
    responseMs: [],
    lastReview: null,
    nextReview: null,
    intervalIndex: 0,
    history: [],
    errors: [],
    phase: 0
  };
}
function masteryPercent(skills) {
  return SKILL_ORDER.reduce((sum, key) => sum + (skills[key] ? SKILL_WEIGHTS[key] : 0), 0);
}
function masteryLabel(percent) {
  if (percent <= 0) return "Sin empezar";
  if (percent <= 25) return "Descubriendo";
  if (percent <= 50) return "Comprendiendo";
  if (percent <= 75) return "Memorizando";
  if (percent < 100) return "Consolidando";
  return "Dominada";
}
function schedule(card2, now, advance) {
  const index = advance ? Math.min(card2.intervalIndex + (card2.lastReview ? 1 : 0), INTERVALS_MS.length - 1) : 0;
  return {
    ...card2,
    intervalIndex: index,
    lastReview: now,
    nextReview: now + INTERVALS_MS[index]
  };
}
function skillsForSuccess(phase, due) {
  if (phase <= 1) return [];
  if (phase === 2) return ["assistedListening"];
  if (phase === 3 || phase === 4) return ["imitation", "pronunciation"];
  if (phase === 5) return ["imitation", "pronunciation", "independentListening"];
  const skills = [
    "assistedListening",
    "imitation",
    "pronunciation",
    "independentListening",
    "unaidedRecall"
  ];
  if (due) skills.push("delayedRetention");
  return skills;
}
function applyAttempt(card2, input) {
  const event = {
    t: input.now,
    result: input.result,
    help: input.help,
    heard: input.heard,
    skill: skillsForSuccess(input.phase, input.due)[0]
  };
  const history = [...card2.history, event].slice(-40);
  let next = {
    ...card2,
    skills: { ...card2.skills },
    history,
    errors: card2.errors,
    phase: card2.phase,
    helpLevel: input.help,
    responseMs: input.responseMs ? [...card2.responseMs, input.responseMs].slice(-20) : card2.responseMs
  };
  if (input.result === "technical" || input.result === "unrecognized" || input.result === "needs_review") {
    return next;
  }
  next = { ...next, attempts: card2.attempts + 1 };
  if (input.result === "correct") {
    for (const skill of skillsForSuccess(input.phase, input.due)) {
      next.skills[skill] = true;
    }
    next = { ...next, correct: card2.correct + 1 };
    if (input.phase >= 5) next = schedule(next, input.now, true);
    return next;
  }
  if (input.result === "incorrect" || input.result === "partial") {
    next = {
      ...next,
      incorrect: card2.incorrect + (input.result === "incorrect" ? 1 : 0),
      errors: input.heard ? [...card2.errors, input.heard].slice(-12) : card2.errors
    };
    if (input.phase >= 6 && input.result === "incorrect") {
      next.skills.unaidedRecall = false;
      next.skills.delayedRetention = false;
      next = schedule({ ...next, intervalIndex: 0, lastReview: card2.lastReview }, input.now, false);
    }
  }
  return next;
}
function isDue(card2, now) {
  return card2.nextReview !== null && card2.nextReview <= now && card2.lastReview !== null;
}

// src/lib/citizenship/officials.ts
var FEDERAL = {
  speaker: ["Mike Johnson", "Johnson", "James Michael Johnson"],
  president: ["Donald J. Trump", "Donald Trump", "Trump"],
  vicePresident: ["JD Vance", "J.D. Vance", "Vance"],
  chiefJustice: ["John Roberts", "John G. Roberts, Jr.", "Roberts"]
};
var STATE_NAMES = {
  AL: "Alabama",
  AK: "Alaska",
  AZ: "Arizona",
  AR: "Arkansas",
  CA: "California",
  CO: "Colorado",
  CT: "Connecticut",
  DE: "Delaware",
  FL: "Florida",
  GA: "Georgia",
  HI: "Hawaii",
  ID: "Idaho",
  IL: "Illinois",
  IN: "Indiana",
  IA: "Iowa",
  KS: "Kansas",
  KY: "Kentucky",
  LA: "Louisiana",
  ME: "Maine",
  MD: "Maryland",
  MA: "Massachusetts",
  MI: "Michigan",
  MN: "Minnesota",
  MS: "Mississippi",
  MO: "Missouri",
  MT: "Montana",
  NE: "Nebraska",
  NV: "Nevada",
  NH: "New Hampshire",
  NJ: "New Jersey",
  NM: "New Mexico",
  NY: "New York",
  NC: "North Carolina",
  ND: "North Dakota",
  OH: "Ohio",
  OK: "Oklahoma",
  OR: "Oregon",
  PA: "Pennsylvania",
  RI: "Rhode Island",
  SC: "South Carolina",
  SD: "South Dakota",
  TN: "Tennessee",
  TX: "Texas",
  UT: "Utah",
  VT: "Vermont",
  VA: "Virginia",
  WA: "Washington",
  WV: "West Virginia",
  WI: "Wisconsin",
  WY: "Wyoming"
};
var CAPITALS = {
  AL: "Montgomery",
  AK: "Juneau",
  AZ: "Phoenix",
  AR: "Little Rock",
  CA: "Sacramento",
  CO: "Denver",
  CT: "Hartford",
  DE: "Dover",
  FL: "Tallahassee",
  GA: "Atlanta",
  HI: "Honolulu",
  ID: "Boise",
  IL: "Springfield",
  IN: "Indianapolis",
  IA: "Des Moines",
  KS: "Topeka",
  KY: "Frankfort",
  LA: "Baton Rouge",
  ME: "Augusta",
  MD: "Annapolis",
  MA: "Boston",
  MI: "Lansing",
  MN: "Saint Paul",
  MS: "Jackson",
  MO: "Jefferson City",
  MT: "Helena",
  NE: "Lincoln",
  NV: "Carson City",
  NH: "Concord",
  NJ: "Trenton",
  NM: "Santa Fe",
  NY: "Albany",
  NC: "Raleigh",
  ND: "Bismarck",
  OH: "Columbus",
  OK: "Oklahoma City",
  OR: "Salem",
  PA: "Harrisburg",
  RI: "Providence",
  SC: "Columbia",
  SD: "Pierre",
  TN: "Nashville",
  TX: "Austin",
  UT: "Salt Lake City",
  VT: "Montpelier",
  VA: "Richmond",
  WA: "Olympia",
  WV: "Charleston",
  WI: "Madison",
  WY: "Cheyenne",
  PR: "San Juan",
  GU: "Hagatna",
  VI: "Charlotte Amalie",
  AS: "Pago Pago",
  MP: "Saipan"
};
var PLACES = [
  ...Object.keys(CAPITALS).filter((code) => code.length === 2 && !["PR", "GU", "VI", "AS", "MP"].includes(code)).map((code) => ({ code, name: STATE_NAMES[code] ?? code, kind: "state" })),
  { code: "DC", name: "Washington, D.C.", kind: "dc" },
  { code: "PR", name: "Puerto Rico", kind: "territory" },
  { code: "GU", name: "Guam", kind: "territory" },
  { code: "VI", name: "U.S. Virgin Islands", kind: "territory" },
  { code: "AS", name: "American Samoa", kind: "territory" },
  { code: "MP", name: "Northern Mariana Islands", kind: "territory" }
];
function defaultProfile() {
  return {
    stateCode: "NY",
    senators: ["Charles Schumer", "Kirsten Gillibrand"],
    representative: "",
    governor: "",
    noSenators: false,
    noGovernor: false,
    capitalOverride: ""
  };
}
function placeOf(code) {
  return PLACES.find((place) => place.code === code);
}
function spokenAnswers(question, profile) {
  if (!question.variable || !question.variableKey) return question.answers;
  return answersFor(question.variableKey, profile);
}
function answersFor(key, profile) {
  const place = placeOf(profile.stateCode);
  if (key === "president") return FEDERAL.president;
  if (key === "vicePresident") return FEDERAL.vicePresident;
  if (key === "speaker") return FEDERAL.speaker;
  if (key === "chiefJustice") return FEDERAL.chiefJustice;
  if (key === "senator") {
    if (place?.kind === "dc" || place?.kind === "territory" || profile.noSenators) {
      const name = place?.name ?? "this place";
      return [
        `${name} has no U.S. senators`,
        `${name} has no senators`,
        "no senators",
        "we have no senators"
      ];
    }
    return profile.senators.map((name) => name.trim()).filter(Boolean);
  }
  if (key === "representative") {
    const name = profile.representative.trim();
    if (!name && place?.kind === "territory") {
      return ["no voting representative", "no voting representatives in Congress"];
    }
    return name ? [name] : [];
  }
  if (key === "governor") {
    if (place?.kind === "dc" || profile.noGovernor) {
      return ["D.C. does not have a governor", "Washington DC does not have a governor", "no governor"];
    }
    return profile.governor.trim() ? [profile.governor.trim()] : [];
  }
  if (place?.kind === "dc") {
    return ["D.C. is not a state and does not have a capital", "DC is not a state"];
  }
  if (profile.capitalOverride.trim()) return [profile.capitalOverride.trim()];
  const capital = CAPITALS[profile.stateCode];
  return capital ? [capital] : [];
}

// src/lib/citizenship/validate.ts
var BLOCK_BEFORE = {
  president: ["vice"],
  court: []
};
function squash(raw) {
  return raw.toLowerCase().replace(/[’‘]/g, "'").replace(/[“”]/g, '"').replace(/\bu\.?\s*s\.?\b/g, " united states ").replace(/\bd\.?\s*c\.?\b/g, " dc ").replace(/\ba hundred\b/g, " one hundred ").replace(/\bj\.?\s*d\.?\b/g, " jd ").replace(/[^a-z0-9\s'-]/g, " ").replace(/'/g, "").replace(/-/g, " ").replace(/\s+/g, " ").trim();
}
function wordsOf(raw) {
  const s = squash(raw);
  return s ? s.split(" ") : [];
}
function answerVariants(raw) {
  const base = raw.replace(/\[[^\]]*\]/g, " ");
  const out = /* @__PURE__ */ new Set();
  const walk = (value) => {
    const match = value.match(/\(([^)]+)\)/);
    if (!match || match.index === void 0) {
      const folded = squash(value);
      if (folded) out.add(folded);
      return;
    }
    const before = value.slice(0, match.index);
    const after = value.slice(match.index + match[0].length);
    const inside = match[1];
    walk(`${before} ${after}`);
    walk(`${before} ${inside} ${after}`);
    if (/^\d+$/.test(inside.trim())) walk(inside);
  };
  walk(base);
  return [...out];
}
function contiguous(hay, needle) {
  if (needle.length === 0 || hay.length < needle.length) return false;
  for (let i = 0; i <= hay.length - needle.length; i++) {
    let ok = true;
    for (let j = 0; j < needle.length; j++) {
      if (hay[i + j] !== needle[j]) {
        ok = false;
        break;
      }
    }
    if (!ok) continue;
    const first = needle[0];
    const blocked = BLOCK_BEFORE[first] ?? [];
    const prev = i > 0 ? hay[i - 1] : "";
    if (blocked.includes(prev)) continue;
    return true;
  }
  return false;
}
function consume(hay, needle) {
  if (!contiguous(hay, needle)) return null;
  for (let i = 0; i <= hay.length - needle.length; i++) {
    let ok = true;
    for (let j = 0; j < needle.length; j++) {
      if (hay[i + j] !== needle[j]) {
        ok = false;
        break;
      }
    }
    if (!ok) continue;
    const first = needle[0];
    const prev = i > 0 ? hay[i - 1] : "";
    if ((BLOCK_BEFORE[first] ?? []).includes(prev)) continue;
    return [...hay.slice(0, i), ...hay.slice(i + needle.length)];
  }
  return null;
}
function gradeAnswer(question, transcript, accepted) {
  const heard = transcript.trim();
  if (!heard) {
    return { kind: "unrecognized", matched: [], missing: question.required };
  }
  if (accepted.length === 0) {
    return { kind: "needs_review", matched: [], missing: question.required };
  }
  if (question.groups) {
    const hay = wordsOf(heard);
    const hit = question.groups.filter(
      (group) => group.some((token) => hay.includes(token))
    );
    if (hit.length >= question.groups.length) {
      return { kind: "correct", matched: hit.map((group) => group[0]), missing: 0 };
    }
    if (hit.length > 0) {
      return {
        kind: "partial",
        matched: hit.map((group) => group[0]),
        missing: question.groups.length - hit.length
      };
    }
    return { kind: "incorrect", matched: [], missing: question.groups.length };
  }
  const options = accepted.flatMap((answer) => answerVariants(answer).map((variant) => ({ answer, variant }))).sort((a, b) => b.variant.length - a.variant.length);
  let pool = wordsOf(heard);
  const matched = [];
  const used = /* @__PURE__ */ new Set();
  for (const option of options) {
    if (used.has(option.answer)) continue;
    const next = consume(pool, wordsOf(option.variant));
    if (!next) continue;
    pool = next;
    used.add(option.answer);
    matched.push(option.answer);
    if (matched.length >= question.required) break;
  }
  if (matched.length >= question.required) {
    return { kind: "correct", matched, missing: 0 };
  }
  if (matched.length > 0) {
    return { kind: "partial", matched, missing: question.required - matched.length };
  }
  return { kind: "incorrect", matched: [], missing: question.required };
}

// src/lib/citizenship/voice.ts
function recognitionCtor() {
  if (typeof window === "undefined") return null;
  const w = window;
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
}
function voiceCaps() {
  return {
    tts: typeof window !== "undefined" && "speechSynthesis" in window,
    asr: recognitionCtor() !== null
  };
}
function listVoices() {
  if (typeof window === "undefined" || !window.speechSynthesis) return [];
  return window.speechSynthesis.getVoices();
}
var current = 0;
function stopSpeaking() {
  current += 1;
  if (typeof window !== "undefined" && window.speechSynthesis) {
    window.speechSynthesis.cancel();
  }
}
function speak(text, options) {
  if (typeof window === "undefined" || !window.speechSynthesis) {
    return Promise.reject(new Error("unsupported"));
  }
  const token = ++current;
  window.speechSynthesis.cancel();
  return new Promise((resolve, reject) => {
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = options.lang;
    utterance.rate = options.rate ?? 0.92;
    const voice = listVoices().find((item) => item.name === options.voiceName);
    if (voice) utterance.voice = voice;
    utterance.onend = () => {
      if (token === current) resolve();
    };
    utterance.onerror = () => {
      if (token !== current) resolve();
      else reject(new Error("speech-error"));
    };
    window.speechSynthesis.speak(utterance);
  });
}
function listen(options) {
  const Ctor = recognitionCtor();
  if (!Ctor) return Promise.resolve({ ok: false, reason: "unsupported" });
  const recognition = new Ctor();
  recognition.lang = options.lang ?? "en-US";
  recognition.continuous = false;
  recognition.interimResults = true;
  const timeoutMs = options.timeoutMs ?? 8e3;
  return new Promise((resolve) => {
    let settled = false;
    let finalText = "";
    const finish = (result) => {
      if (settled) return;
      settled = true;
      window.clearTimeout(timer);
      resolve(result);
    };
    const timer = window.setTimeout(() => {
      try {
        recognition.stop();
      } catch {
      }
    }, timeoutMs);
    recognition.onresult = (event) => {
      let text = "";
      for (let i = event.resultIndex; i < event.results.length; i++) {
        text += event.results[i][0].transcript;
        if (event.results[i].isFinal) finalText = (finalText + " " + event.results[i][0].transcript).trim();
      }
      options.onPartial?.(finalText || text);
    };
    recognition.onerror = (event) => {
      const reason = event.error;
      const known = ["no-speech", "not-allowed", "audio-capture", "network", "aborted"];
      finish({ ok: false, reason: known.includes(reason) ? reason : "error" });
    };
    recognition.onend = () => {
      if (finalText) finish({ ok: true, transcript: finalText });
      else finish({ ok: false, reason: "no-speech" });
    };
    try {
      recognition.start();
    } catch {
      finish({ ok: false, reason: "error" });
    }
  });
}

// scripts/ciudadania-pages/app.ts
var KEY = "kelo-citizenship-pages-v1";
var PHASES = ["Conocer", "Escuchar", "Responder", "Imitar", "Asociar", "Recordar", "Cerrar"];
function load() {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) throw new Error("empty");
    const data = JSON.parse(raw);
    return {
      cards: data.cards ?? {},
      profile: { ...defaultProfile(), ...data.profile },
      rate: data.rate || 0.92,
      studiedMs: data.studiedMs || 0,
      exams: data.exams ?? []
    };
  } catch {
    return { cards: {}, profile: defaultProfile(), rate: 0.92, studiedMs: 0, exams: [] };
  }
}
var save = load();
function persist() {
  localStorage.setItem(KEY, JSON.stringify(save));
}
function card(id) {
  return save.cards[String(id)] ?? emptyCard(id);
}
function putCard(next) {
  save.cards[String(next.id)] = next;
  persist();
}
function record(input) {
  const current2 = card(input.id);
  putCard(
    applyAttempt(current2, {
      ...input,
      now: Date.now(),
      due: isDue(current2, Date.now())
    })
  );
}
function summary() {
  const now = Date.now();
  let mastered = 0;
  let pending = 0;
  let due = 0;
  for (const question of QUESTIONS) {
    const item = card(question.id);
    const percent = masteryPercent(item.skills);
    if (percent >= 100) mastered += 1;
    if (percent === 0) pending += 1;
    if (isDue(item, now)) due += 1;
  }
  return { mastered, pending, due };
}
function nextId() {
  const now = Date.now();
  const due = QUESTIONS.find((question) => isDue(card(question.id), now));
  if (due) return due.id;
  const open = QUESTIONS.find((question) => masteryPercent(card(question.id).skills) < 100);
  return open?.id ?? 1;
}
var root = document.querySelector("#app");
if (!root) throw new Error("missing app");
var studyTimer = 0;
function route() {
  const hash = location.hash.replace(/^#/, "") || "/";
  const parts = hash.split("/").filter(Boolean);
  stopSpeaking();
  window.clearInterval(studyTimer);
  if (parts[0] === "q" && parts[1]) return lesson(Number(parts[1]));
  if (parts[0] === "examen") return exam();
  if (parts[0] === "oido") return drill("oido");
  if (parts[0] === "hablar") return drill("hablar");
  if (parts[0] === "manos") return hands();
  if (parts[0] === "ajustes") return settings();
  return home();
}
function shell(title, body, back = true) {
  root.innerHTML = `
    <header class="top">
      ${back ? `<a class="back" href="#/">KELO</a>` : `<span class="back">KELO</span>`}
      <strong>${title}</strong>
      <a class="back" href="#/ajustes">Ajustes</a>
    </header>
    <main class="main">${body}</main>`;
}
function verdictCopy(kind, missing) {
  if (kind === "correct") return "Correcto. Se entendi\xF3.";
  if (kind === "partial") return `Casi. Faltan ${missing} respuesta${missing === 1 ? "" : "s"} distinta${missing === 1 ? "" : "s"}.`;
  if (kind === "incorrect") return "Esa no es una respuesta aceptada.";
  if (kind === "needs_review") return "Falta tu dato local. Escr\xEDbelo en Ajustes. Esto no cuenta como error.";
  if (kind === "unrecognized") return "No se oy\xF3 una respuesta. No baja tu dominio.";
  return "El micr\xF3fono fall\xF3. No baja tu dominio.";
}
function home() {
  const stats = summary();
  const minutes = Math.round(save.studiedMs / 6e4);
  const filter = new URLSearchParams(location.search).get("f") || "Todas";
  shell(
    "Ciudadan\xEDa",
    `
    <p class="kicker">Curso oral \xB7 banco oficial 2025</p>
    <h1>Ciudadan\xEDa estadounidense</h1>
    <p class="lead">Aprende las 128 preguntas del examen oficial, aunque no sepas ingl\xE9s.</p>
    <div class="stats">
      <div><b>${stats.mastered}/128</b><span>Dominadas</span></div>
      <div><b>${stats.pending}</b><span>Pendientes</span></div>
      <div><b>${stats.due}</b><span>Repaso</span></div>
      <div><b>${minutes}</b><span>Minutos</span></div>
    </div>
    <p class="note">${stats.due ? `Pr\xF3xima sesi\xF3n: ${stats.due} repasos vencidos.` : `Pr\xF3xima sesi\xF3n: pregunta ${nextId()}.`}</p>
    <div class="actions">
      <a class="gold" href="#/q/${nextId()}">Continuar aprendiendo</a>
      <a class="line" href="#/examen">Simular examen</a>
      <a class="line" href="#/oido">Entrenar mi o\xEDdo</a>
      <a class="line" href="#/hablar">Practicar hablando</a>
    </div>
    <a class="quiet" href="#/manos">Modo manos libres</a>
    <div class="filters" id="filters"></div>
    <input id="q" placeholder="Buscar n\xFAmero o tema" />
    <div id="cards" class="cards"></div>
    <p class="fine">Preparaci\xF3n educativa. No es USCIS, no es asesor\xEDa legal y no promete el resultado de una entrevista.</p>
  `,
    false
  );
  const filters = ["Todas", "Pendientes", "Aprendiendo", "Repaso", "Dominadas"];
  const box = document.querySelector("#filters");
  let current2 = "Todas";
  const paint = () => {
    const query = (document.querySelector("#q")?.value || "").trim().toLowerCase();
    const now = Date.now();
    const list = QUESTIONS.filter((question) => {
      const item = card(question.id);
      const percent = masteryPercent(item.skills);
      const due = isDue(item, now);
      if (current2 === "Pendientes" && percent !== 0) return false;
      if (current2 === "Aprendiendo" && (percent === 0 || percent === 100)) return false;
      if (current2 === "Dominadas" && percent < 100) return false;
      if (current2 === "Repaso" && !due) return false;
      if (!query) return true;
      return String(question.id) === query || question.es.toLowerCase().includes(query) || question.en.toLowerCase().includes(query) || question.topic.toLowerCase().includes(query);
    });
    document.querySelector("#cards").innerHTML = list.map((question) => {
      const item = card(question.id);
      const percent = masteryPercent(item.skills);
      const due = isDue(item, now);
      return `<a class="card theme-${question.theme}" href="#/q/${question.id}">
          <span class="band"></span>
          <span class="meta">${question.id} \xB7 ${escapeHtml(question.topic)}${question.special65 ? " \xB7 65/20" : ""}${due ? " \xB7 repaso" : ""}</span>
          <strong>${escapeHtml(question.es)}</strong>
          <em>${percent}% \xB7 ${masteryLabel(percent)}</em>
        </a>`;
    }).join("");
    box.innerHTML = filters.map(
      (name) => `<button type="button" class="${name === current2 ? "on" : ""}" data-f="${name}">${name}</button>`
    ).join("");
  };
  box.addEventListener("click", (event) => {
    const target = event.target.closest("button");
    if (!target) return;
    current2 = target.dataset.f || "Todas";
    paint();
  });
  document.querySelector("#q")?.addEventListener("input", paint);
  void filter;
  paint();
}
function lesson(id) {
  const question = questionById(id);
  if (!question) {
    shell("Ciudadan\xEDa", `<p>Esa pregunta no est\xE1 en el banco oficial.</p><a class="gold" href="#/">Volver</a>`);
    return;
  }
  let phase = Math.min(7, Math.max(1, (card(id).phase || 0) + 1));
  let busy = false;
  let heardFull = false;
  const caps = voiceCaps();
  studyTimer = window.setInterval(() => {
    if (document.visibilityState === "visible") {
      save.studiedMs += 5e3;
      persist();
    }
  }, 5e3);
  const draw = () => {
    const item = card(id);
    const percent = masteryPercent(item.skills);
    const accepted = spokenAnswers(question, save.profile);
    const memorize = question.memorize || accepted[0] || "";
    shell(
      `Pregunta ${id}`,
      `
      <p class="kicker">Pregunta ${question.id} \xB7 ${escapeHtml(question.topic)}${question.special65 ? " \xB7 65/20" : ""}</p>
      <div class="steps">${PHASES.map((label, index) => `<i class="${index + 1 <= phase ? "on" : ""}" title="${label}"></i>`).join("")}</div>
      <h1>${PHASES[phase - 1]}</h1>
      <p class="note">${percent}% \xB7 ${masteryLabel(percent)}</p>
      <div id="stage"></div>
      <p id="note" class="say"></p>
      ${phase > 1 && phase < 7 ? `<button type="button" class="quiet" id="back">Paso anterior</button>` : ""}
    `
    );
    const stage = document.querySelector("#stage");
    if (phase === 1) {
      stage.innerHTML = `
        ${question.formula ? `<p class="formula">${escapeHtml(question.formula)}</p>` : ""}
        <p class="lead">${escapeHtml(question.explain)}</p>
        <p class="note">${escapeHtml(question.mnemonic)}</p>
        <ul class="vocab">${question.vocab.map((word) => `<li>${escapeHtml(word.en)} \xB7 ${escapeHtml(word.es)}</li>`).join("")}</ul>
        <button type="button" class="line" id="es">Escuchar en espa\xF1ol</button>
        <button type="button" class="gold" id="next">Escuchar la pregunta</button>`;
      document.querySelector("#es")?.addEventListener("click", () => void say(question.explain, "es-ES", 0.95));
      document.querySelector("#next")?.addEventListener("click", () => go(2));
    } else if (phase === 2) {
      stage.innerHTML = `
        <p class="lead">${escapeHtml(question.es)}</p>
        <p>${escapeHtml(question.en)}</p>
        <div class="chunks">${chunks(question.en).map((piece) => `<button type="button" class="chip" data-say="${escapeAttr(piece)}">${escapeHtml(piece)}</button>`).join("")}</div>
        <button type="button" class="line" id="slow">Lento</button>
        <button type="button" class="line" id="full">Frase completa</button>
        <button type="button" class="gold" id="heard" ${heardFull ? "" : "disabled"}>Ya la escuch\xE9</button>`;
      stage.querySelectorAll("[data-say]").forEach((button) => {
        button.addEventListener("click", () => void say(button.dataset.say || "", "en-US", 0.72));
      });
      document.querySelector("#slow")?.addEventListener("click", () => void say(question.en, "en-US", 0.75));
      document.querySelector("#full")?.addEventListener("click", async () => {
        await say(question.en, "en-US", save.rate);
        heardFull = true;
        const button = document.querySelector("#heard");
        if (button) button.disabled = false;
      });
      document.querySelector("#heard")?.addEventListener("click", () => {
        record({ id, phase: 2, result: "correct", help: 2 });
        go(3);
      });
    } else if (phase === 3 || phase === 4) {
      stage.innerHTML = `
        <p class="note">${escapeHtml(question.es)}</p>
        <p class="formula">${escapeHtml(memorize)}</p>
        <button type="button" class="line" id="slow">Escuchar despacio</button>
        <button type="button" class="line" id="nat">Velocidad natural</button>
        <p id="heard" class="heard"></p>
        <button type="button" class="gold" id="mic" ${caps.asr ? "" : "disabled"}>${caps.asr ? "Repetir con el micr\xF3fono" : "Sin micr\xF3fono aqu\xED"}</button>
        ${caps.asr ? "" : `<p class="note">Aqu\xED no hay reconocimiento de voz. Repite en voz alta y sigue en Safari del iPhone. No invento una nota.</p>`}`;
      document.querySelector("#slow")?.addEventListener("click", () => void say(memorize || question.en, "en-US", 0.72));
      document.querySelector("#nat")?.addEventListener("click", () => void say(memorize || question.en, "en-US", save.rate));
      document.querySelector("#mic")?.addEventListener("click", () => void capture(phase, 2));
    } else if (phase === 5 || phase === 6) {
      stage.innerHTML = `
        ${phase === 5 ? `<p class="lead">${escapeHtml(question.es)}</p>` : `<p class="lead">Sin pistas. Solo la pregunta.</p>`}
        <button type="button" class="line" id="ask">Escuchar la pregunta</button>
        <p id="heard" class="heard"></p>
        <button type="button" class="gold" id="mic" ${caps.asr ? "" : "disabled"}>${caps.asr ? "Responder hablando" : "Sin micr\xF3fono aqu\xED"}</button>
        ${caps.asr ? "" : `<p class="note">El micr\xF3fono no est\xE1 disponible. Tu dominio oral no cambia.</p>`}`;
      document.querySelector("#ask")?.addEventListener("click", () => void say(question.en, "en-US", save.rate));
      document.querySelector("#mic")?.addEventListener("click", () => void capture(phase, phase === 5 ? 1 : 0));
    } else {
      const when = item.nextReview ? new Date(item.nextReview).toLocaleString("es") : "Todav\xEDa no hay un repaso en el calendario.";
      stage.innerHTML = `
        <p class="lead">Esta tarjeta queda en ${percent}%. El 100% pide un repaso m\xE1s tarde, no un solo acierto.</p>
        <p class="note">Pr\xF3ximo repaso: ${escapeHtml(when)}</p>
        <p class="note">Para memorizar: ${escapeHtml(memorize)}</p>
        <button type="button" class="gold" id="again">Repasar esta</button>
        <a class="quiet" href="#/">Volver a las 128</a>`;
      document.querySelector("#again")?.addEventListener("click", () => go(1));
    }
    document.querySelector("#back")?.addEventListener("click", () => go(phase - 1));
  };
  function go(next) {
    phase = Math.min(7, Math.max(1, next));
    const current2 = card(id);
    putCard({ ...current2, phase: phase - 1 });
    heardFull = false;
    draw();
  }
  async function capture(skillPhase, help) {
    if (busy) return;
    busy = true;
    stopSpeaking();
    await wait(280);
    const label = document.querySelector("#mic");
    if (label) label.textContent = "Te escucho";
    const started = Date.now();
    const result = await listen({
      lang: "en-US",
      onPartial: (text) => {
        const node2 = document.querySelector("#heard");
        if (node2) node2.textContent = `\xAB${text}\xBB`;
      }
    });
    busy = false;
    if (!result.ok) {
      const kind = result.reason === "no-speech" ? "unrecognized" : "technical";
      record({ id, phase: skillPhase, result: kind, help });
      setNote(verdictCopy(kind, question.required));
      if (label) label.textContent = skillPhase >= 5 ? "Responder hablando" : "Repetir con el micr\xF3fono";
      return;
    }
    const node = document.querySelector("#heard");
    if (node) node.textContent = `\xAB${result.transcript}\xBB`;
    const grade = gradeAnswer(question, result.transcript, spokenAnswers(question, save.profile));
    record({
      id,
      phase: skillPhase,
      result: grade.kind,
      help,
      heard: result.transcript,
      responseMs: Date.now() - started
    });
    setNote(verdictCopy(grade.kind, grade.missing));
    if (grade.kind === "correct") window.setTimeout(() => go(phase + 1), 700);
    else if (label) label.textContent = skillPhase >= 5 ? "Responder hablando" : "Repetir con el micr\xF3fono";
  }
  draw();
}
function exam() {
  let mode = "2025";
  let queue = [];
  let cursor = 0;
  let correct = 0;
  let wrong = 0;
  let log = [];
  let done = null;
  let busy = false;
  const draw = () => {
    const rules = EXAM_RULES[mode];
    const started = queue.length > 0 && !done;
    shell(
      "Examen",
      `
      <h1>Simulaci\xF3n oral</h1>
      <p class="lead">Un oficial pregunta en ingl\xE9s. T\xFA respondes en ingl\xE9s. No hay opciones ni traducci\xF3n durante la prueba. Esto no es la entrevista completa.</p>
      ${!started ? `<div class="actions">
              <button type="button" class="${mode === "2025" ? "gold" : "line"}" id="m2025">General \xB7 12 de 20</button>
              <button type="button" class="${mode === "65/20" ? "gold" : "line"}" id="m65">65/20 \xB7 6 de 10</button>
              <button type="button" class="gold" id="begin">${done ? "Otra vez" : "Empezar"}</button>
            </div>
            ${done ? `<p class="say">${done === "pass" ? "Aprobado en esta simulaci\xF3n." : "No alcanzado en esta simulaci\xF3n."} ${correct} bien \xB7 ${wrong} mal \xB7 ${log.length} preguntas.</p>` : `<p class="note">Para aprobar: ${rules.pass}. Se detiene con ${rules.failWrong} fallos.</p>`}` : `<p class="kicker">Pregunta ${Math.min(cursor + 1, rules.max)} \xB7 ${correct} bien \xB7 ${wrong} mal</p>
             <h1>Escucha y responde</h1>
             <p id="heard" class="heard"></p>
             <button type="button" class="gold" id="ask">${busy ? "En curso" : "O\xEDr la pregunta y responder"}</button>
             <p class="note">Sin leer la respuesta. Si no se entiende, no cuenta: vuelve a tocar.</p>`}
    `
    );
    document.querySelector("#m2025")?.addEventListener("click", () => {
      mode = "2025";
      draw();
    });
    document.querySelector("#m65")?.addEventListener("click", () => {
      mode = "65/20";
      draw();
    });
    document.querySelector("#begin")?.addEventListener("click", () => {
      queue = examPool(QUESTIONS, mode);
      cursor = 0;
      correct = 0;
      wrong = 0;
      log = [];
      done = null;
      draw();
    });
    document.querySelector("#ask")?.addEventListener("click", () => void ask());
  };
  async function ask() {
    const question = queue[cursor];
    if (!question || busy || done) return;
    busy = true;
    draw();
    try {
      await say(question.en, "en-US", save.rate);
      await wait(300);
      const heardResult = await listen({
        lang: "en-US",
        onPartial: (text) => {
          const node = document.querySelector("#heard");
          if (node) node.textContent = `\xAB${text}\xBB`;
        }
      });
      if (!heardResult.ok) {
        const node = document.querySelector("#heard");
        if (node) node.textContent = heardResult.reason === "unsupported" ? "Micr\xF3fono no disponible." : "No se entendi\xF3. Intenta otra vez.";
        busy = false;
        const button = document.querySelector("#ask");
        if (button) button.textContent = "O\xEDr la pregunta y responder";
        return;
      }
      const grade = gradeAnswer(question, heardResult.transcript, spokenAnswers(question, save.profile));
      const result = grade.kind === "correct" ? "correct" : grade.kind === "partial" ? "partial" : "incorrect";
      correct += result === "correct" ? 1 : 0;
      wrong += result === "correct" ? 0 : 1;
      log = [...log, { id: question.id, result, heard: heardResult.transcript }];
      const step = examStep(correct, wrong, log.length, EXAM_RULES[mode]);
      if (step === "ongoing") cursor += 1;
      else {
        done = step;
        save.exams = [
          {
            id: crypto.randomUUID(),
            mode,
            at: Date.now(),
            passed: step === "pass",
            correct,
            wrong,
            asked: log.length,
            answers: log
          },
          ...save.exams
        ].slice(0, 12);
        persist();
      }
    } catch {
      const node = document.querySelector("#heard");
      if (node) node.textContent = "No pude reproducir la pregunta.";
    } finally {
      busy = false;
      if (location.hash.startsWith("#/examen")) draw();
    }
  }
  draw();
}
function drill(kind) {
  let index = 0;
  const order = [...QUESTIONS];
  const draw = () => {
    const question = order[index % order.length];
    const accepted = spokenAnswers(question, save.profile);
    const memorize = question.memorize || accepted[0] || "";
    shell(
      kind === "oido" ? "O\xEDdo" : "Hablar",
      kind === "oido" ? `<h1>Entrenar el o\xEDdo</h1>
           <p class="lead">${escapeHtml(question.es)}</p>
           <p class="note">${question.id} \xB7 ${escapeHtml(question.topic)}</p>
           <button type="button" class="gold" id="play">Escuchar en ingl\xE9s</button>
           <button type="button" class="line" id="slow">M\xE1s lento</button>
           <p id="en" class="formula" hidden></p>
           <button type="button" class="quiet" id="reveal">Ver la pregunta en ingl\xE9s</button>
           <button type="button" class="line" id="next">Siguiente</button>` : `<h1>Practicar hablando</h1>
           <p class="note">${escapeHtml(question.es)}</p>
           <p class="formula">${escapeHtml(memorize)}</p>
           <button type="button" class="line" id="play">Escuchar la respuesta</button>
           <p id="heard" class="heard"></p>
           <button type="button" class="gold" id="mic">Repetir</button>
           <p id="note" class="say"></p>
           <button type="button" class="line" id="next">Siguiente</button>`
    );
    document.querySelector("#play")?.addEventListener(
      "click",
      () => void say(kind === "oido" ? question.en : memorize, "en-US", kind === "oido" ? save.rate : 0.8)
    );
    document.querySelector("#slow")?.addEventListener("click", () => void say(question.en, "en-US", 0.7));
    document.querySelector("#reveal")?.addEventListener("click", () => {
      const node = document.querySelector("#en");
      if (!node) return;
      node.hidden = false;
      node.textContent = question.en;
    });
    document.querySelector("#next")?.addEventListener("click", () => {
      index += 1;
      draw();
    });
    document.querySelector("#mic")?.addEventListener("click", async () => {
      const result = await listen({
        lang: "en-US",
        onPartial: (text) => {
          const node = document.querySelector("#heard");
          if (node) node.textContent = `\xAB${text}\xBB`;
        }
      });
      const note = document.querySelector("#note");
      if (!result.ok) {
        record({ id: question.id, phase: 4, result: result.reason === "no-speech" ? "unrecognized" : "technical", help: 2 });
        if (note) note.textContent = verdictCopy(result.reason === "no-speech" ? "unrecognized" : "technical", question.required);
        return;
      }
      const grade = gradeAnswer(question, result.transcript, accepted);
      record({ id: question.id, phase: 4, result: grade.kind, help: 2, heard: result.transcript });
      if (note) note.textContent = verdictCopy(grade.kind, grade.missing);
    });
  };
  draw();
}
function hands() {
  let stop = false;
  let running = false;
  shell(
    "Manos libres",
    `<h1>Manos libres</h1>
     <p class="lead">Explica, pregunta, dice la respuesta y te pide repetir. La pantalla bloqueada no est\xE1 garantizada.</p>
     <p id="line" class="formula">Toca una vez. Luego puedes caminar y mirar poco la pantalla.</p>
     <button type="button" class="gold" id="go">Empezar</button>
     <button type="button" class="line" id="stop">Detener</button>`
  );
  document.querySelector("#stop")?.addEventListener("click", () => {
    stop = true;
    stopSpeaking();
  });
  document.querySelector("#go")?.addEventListener("click", async () => {
    if (running) return;
    const caps = voiceCaps();
    const line = document.querySelector("#line");
    if (!caps.tts) {
      if (line) line.textContent = "Este navegador no lee en voz alta.";
      return;
    }
    running = true;
    stop = false;
    const nav = navigator;
    const wake = nav.wakeLock ? await nav.wakeLock.request("screen").catch(() => null) : null;
    const order = [...QUESTIONS].sort((a, b) => Number(card(a.id).skills.unaidedRecall) - Number(card(b.id).skills.unaidedRecall) || a.id - b.id).slice(0, 8);
    try {
      for (const question of order) {
        if (stop) break;
        const answer = question.memorize || spokenAnswers(question, save.profile)[0] || "";
        if (line) line.textContent = question.es;
        await say(question.explain, "es-ES", 0.95);
        if (stop) break;
        await say(question.en, "en-US", save.rate);
        if (answer) await say(answer, "en-US", 0.8);
        await say("Repite.", "es-ES", 1);
        if (!caps.asr) {
          await say("No puedo escucharte en este navegador. Repite igual.", "es-ES", 1);
          continue;
        }
        const heard = await listen({ lang: "en-US" });
        if (stop) break;
        if (!heard.ok) {
          record({ id: question.id, phase: 4, result: heard.reason === "no-speech" ? "unrecognized" : "technical", help: 2 });
          await say("No te o\xED. Otra vez.", "es-ES", 1);
          continue;
        }
        const grade = gradeAnswer(question, heard.transcript, spokenAnswers(question, save.profile));
        record({ id: question.id, phase: 4, result: grade.kind, help: 2, heard: heard.transcript });
        await say(grade.kind === "correct" ? "Bien." : "Casi. Escucha otra vez.", "es-ES", 1);
        if (grade.kind !== "correct" && answer) await say(answer, "en-US", 0.75);
      }
      if (line) line.textContent = stop ? "Detenido." : "Sesi\xF3n corta terminada.";
    } catch {
      if (line) line.textContent = "Se detuvo el audio. Vuelve a tocar para seguir.";
    } finally {
      running = false;
      await wake?.release();
    }
  });
}
function settings() {
  const profile = save.profile;
  const place = placeOf(profile.stateCode);
  shell(
    "Ajustes",
    `<h1>Tus datos locales</h1>
     <p class="lead">Presidente, vicepresidente, presidente de la C\xE1mara y presidente de la Corte ya vienen del banco. Aqu\xED van senadores, representante, gobernador y capital.</p>
     <label>Estado o territorio
       <select id="state">${PLACES.map((item) => `<option value="${item.code}" ${item.code === profile.stateCode ? "selected" : ""}>${escapeHtml(item.name)}</option>`).join("")}</select>
     </label>
     <label>Senador 1 <input id="s1" value="${escapeAttr(profile.senators[0] || "")}" /></label>
     <label>Senador 2 <input id="s2" value="${escapeAttr(profile.senators[1] || "")}" /></label>
     <label>Representante <input id="rep" value="${escapeAttr(profile.representative)}" placeholder="Nombre de tu representante" /></label>
     <label>Gobernador <input id="gov" value="${escapeAttr(profile.governor)}" placeholder="D\xE9jalo vac\xEDo si a\xFAn no lo confirmas" /></label>
     <label>Capital, si quieres corregirla <input id="cap" value="${escapeAttr(profile.capitalOverride)}" placeholder="${escapeAttr(CAPITALS[profile.stateCode] || "")}" /></label>
     <p class="note">Lugar: ${escapeHtml(place?.name || profile.stateCode)}. Capital de referencia: ${escapeHtml(CAPITALS[profile.stateCode] || "ninguna")}.</p>
     <label>Velocidad de la voz <input id="rate" type="range" min="0.7" max="1.1" step="0.05" value="${save.rate}" /></label>
     <button type="button" class="gold" id="save">Guardar</button>
     <p id="note" class="say"></p>`
  );
  document.querySelector("#save")?.addEventListener("click", () => {
    const read = (id) => (document.querySelector(id)?.value || "").trim();
    save.profile = {
      ...save.profile,
      stateCode: read("#state") || "NY",
      senators: [read("#s1"), read("#s2")].filter(Boolean),
      representative: read("#rep"),
      governor: read("#gov"),
      capitalOverride: read("#cap"),
      noSenators: false,
      noGovernor: false
    };
    save.rate = Number(read("#rate")) || 0.92;
    persist();
    const note = document.querySelector("#note");
    if (note) note.textContent = "Guardado en este tel\xE9fono.";
  });
}
async function say(text, lang, rate) {
  if (!text) return;
  try {
    await speak(text, { lang, rate });
  } catch {
    const note = document.querySelector("#note");
    if (note) note.textContent = "Este navegador no pudo leer en voz alta.";
  }
}
function setNote(text) {
  const note = document.querySelector("#note");
  if (note) note.textContent = text;
}
function chunks(sentence) {
  const words = sentence.replace(/[“”]/g, '"').split(/\s+/).filter(Boolean);
  const size = words.length > 10 ? 3 : 2;
  const out = [];
  for (let i = 0; i < words.length; i += size) out.push(words.slice(i, i + size).join(" "));
  return out;
}
function wait(ms) {
  return new Promise((resolve) => window.setTimeout(resolve, ms));
}
function escapeHtml(value) {
  return value.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;").replaceAll("'", "&#39;");
}
function escapeAttr(value) {
  return escapeHtml(value);
}
window.addEventListener("hashchange", route);
if (!location.hash) location.hash = "#/";
route();
