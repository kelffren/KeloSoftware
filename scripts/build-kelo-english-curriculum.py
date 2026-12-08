"""Genera content/kelo-english/curriculum.json desde content/kelo-english/chapters.txt.

Uso: python3 scripts/build-kelo-english-curriculum.py content/kelo-english/chapters.txt content/kelo-english/curriculum.json
Cada línea de chapters.txt: n|título|situación|puedes…|frases;…|vocabulario,…|gramática|pronunciación|tarea de habla|simulación (D,W,P,C,N,K).
Las lecciones, la cadencia de 3 s, los minutos y las horas se derivan aquí (estimaciones de diseño, no medidas)."""
import json, sys
SRC = sys.argv[1]; OUT = sys.argv[2]
SIM = {"D": "decision", "W": "whatsapp-sim", "P": "phone-call-sim", "C": "customer-service-sim", "N": "negotiation-sim", "K": "cinematic-scene"}
UNITS = [
 (1, "Llegada al Bronx", "Pre-A1", "Sobrevivir: saludar, números, precios, direcciones y horas", "Llegas al Bronx. Rosa, tu vecina, te ayuda los primeros días. Danny trabaja en la tienda de la esquina."),
 (2, "Mi barrio", "Pre-A1", "Familia, dirección, metro, supermercado, restaurante y planes", "Ya te mueves por el barrio. Danny se vuelve tu amigo y Mr. Carter aparece como cliente."),
 (3, "La vida diaria", "Pre-A1 → A1", "Rutina, llamadas, WhatsApp, citas, farmacia, médico y escuela", "Tu vida se llena: Dr. Lee en la clínica, Ms. Patel en la escuela y el primer pasado."),
 (4, "El trabajo", "A1 en progreso", "Buscar empleo, solicitud, entrevista, primer día y turnos", "Mr. Kim, dueño de la tienda, te entrevista. Al final de la unidad te contrata."),
 (5, "Atender clientes", "A1 en progreso", "Temporada 1 de KELO Cinematic English: La tienda", "Trabajas en la tienda. Mrs. Johnson y Mr. Carter vuelven como clientes de la serie."),
 (6, "Servicios y trámites", "A1 en progreso", "Mecánico, banco, renta, landlord, facturas, internet, papeles y correo", "Rentas tu propio apartamento. Tony, el mecánico, y Mr. Brooks, el landlord, entran en la historia."),
 (7, "Salud y emergencias", "A1 casi completo", "Historial médico, dolor, seguro, 911, urgencias, dentista y niños", "Una emergencia en el edificio pone a prueba todo lo que sabes."),
 (8, "Teléfono, WhatsApp y negocio", "A1 + funciones de A2 practicadas", "Contestar, mensajes, pedidos, notas de voz, delivery y proveedores", "Mr. Kim te deja a cargo del teléfono y de los proveedores."),
 (9, "Crecer", "A1 + funciones de A2 practicadas", "Contar historias, planes, comparar, opinar, small talk, aumento y comunidad", "Te ganas un aumento y empiezas a soñar con tu propio negocio."),
 (10, "Confianza", "A1 completo → camino a A2", "Explicar problemas, quejas formales, negociar, presentar tu negocio e hipótesis", "Abres tu negocio. Tu primera clienta es Mrs. Johnson."),
]
CHARACTERS = [
 {"name": "Mrs. Johnson", "role": "Clienta de unos 60 años; habla rápido y decide con el corazón", "firstChapter": 10, "status": "existe", "source": "site/academy/cinematic-english/episodio-01.json"},
 {"name": "Mr. Carter", "role": "Cliente que busca ropa para trabajar", "firstChapter": 20, "status": "existe", "source": "site/academy/cinematic-english/video/episodio-02/"},
 {"name": "Rosa", "role": "Vecina dominicana bilingüe; tu guía desde el capítulo 1", "firstChapter": 1, "status": "propuesto"},
 {"name": "Danny", "role": "Compañero joven de la tienda; tu primer amigo", "firstChapter": 2, "status": "propuesto"},
 {"name": "Dr. Lee", "role": "Médica de la clínica comunitaria", "firstChapter": 27, "status": "propuesto"},
 {"name": "Ms. Patel", "role": "Maestra de tu hijo", "firstChapter": 28, "status": "propuesto"},
 {"name": "Mr. Kim", "role": "Dueño de la tienda; te entrevista y te contrata", "firstChapter": 22, "status": "propuesto"},
 {"name": "Tony", "role": "Mecánico del taller", "firstChapter": 51, "status": "propuesto"},
 {"name": "Mr. Brooks", "role": "Landlord de tu apartamento", "firstChapter": 54, "status": "propuesto"},
]
EXERCISES = {
 "choice": "disponible", "true-false": "disponible", "fill-blanks": "disponible", "reconstruct": "disponible",
 "order": "disponible", "match": "disponible", "flashcard": "disponible", "listen-select": "disponible",
 "dictation": "disponible", "decision": "disponible",
 "whatsapp-sim": "planificado (fase 4 de KELO Learn)", "phone-call-sim": "planificado (fase 4 de KELO Learn)",
 "customer-service-sim": "planificado (fase 4 de KELO Learn)", "negotiation-sim": "planificado (fase 4 de KELO Learn)",
 "cinematic-scene": "planificado (PR #125, Cinematic English)", "shadowing": "pendiente (sin plan; requiere grabar voz)",
}
FALLBACK = "decision"  # mientras un tipo planificado no exista, la lección usa decision + flashcard «dilo en voz alta»
PATTERN = {
 "escucha": "audio 1–2 s → toca la opción → feedback < 0,5 s → avanza solo",
 "palabras": "ve la palabra → toca su pareja o arrástrala → feedback < 0,5 s → siguiente",
 "frase": "toca la siguiente palabra de la frase (cada toque es una decisión) → feedback al cerrar la frase",
 "oido": "audio 1–3 s → elige o escribe → di la frase en voz alta (turno de habla) → autoevalúa con un toque",
 "simulacion": "el personaje dice 1 línea (1–3 s) → eliges qué responder en ≤ 3 s → consecuencia visible → siguiente línea",
 "repaso": "ítems vencidos del repaso espaciado, uno por pantalla → respuesta en ≤ 3 s → siguiente",
 "historia": "1 viñeta o línea de diálogo (≤ 3 s) → pregunta de un toque → siguiente viñeta",
 "jefe": "conversación continua: cada línea del personaje termina en tu decisión; cuenta regresiva suave; sin respuesta = error y la historia sigue",
 "cierre": "resumen en tarjetas de un toque → elige tu recompensa → avance del próximo capítulo",
 "primera-victoria": "oye «Hi! I'm Ana.» (1 s) → toca tu nombre → dilo en voz alta → ¡lo dijiste! (todo en menos de 2 min)",
}
# Turnos de habla o audios más largos: excepciones honestas a los 3 s (segundos por lección)
EXC = {"oido": 15, "simulacion": 16, "jefe": 32, "primera-victoria": 6}

def lessons_for(n, kind, title, sim, phrases, vocab, grammar, pron, speak):
    early = n <= 9
    p0 = phrases[0] if phrases else title
    if kind == "jefe":
        spec = [("repaso", "Calentamiento: repaso inteligente de la unidad", ["flashcard", "listen-select", "fill-blanks"], 8),
                ("oido", "Oído de jefe: frases a velocidad real", ["listen-select", "dictation", "flashcard"], 6),
                ("jefe", speak, [sim, "decision"], 12),
                ("cierre", "Cierre: tu logro y lo que viene", ["flashcard", "choice"], 4)]
    elif kind == "repaso":
        spec = [("repaso", "Repaso inteligente (lo que vence hoy)", ["flashcard", "fill-blanks", "match"], 8),
                ("oido", "Oído mezclado: " + pron, ["listen-select", "dictation"], 7),
                ("historia", "La historia sigue en micro-pasos", ["choice", "order", "decision"], 7),
                ("simulacion", speak, [sim, "decision"], 10)]
    else:
        m = (5, 5, 6, 5, 6) if early else (8, 8, 10, 8, 10)
        spec = [("escucha", "Escucha: «" + p0 + "»", ["listen-select", "choice", "flashcard"], m[0]),
                ("palabras", "Palabras: " + ", ".join(vocab[:4]), ["match", "flashcard", "fill-blanks"], m[1]),
                ("frase", "Arma la frase: " + grammar, ["reconstruct", "fill-blanks", "true-false", "order"], m[2]),
                ("oido", "Oído y boca: " + pron, ["listen-select", "dictation", "flashcard", "shadowing"], m[3]),
                ("simulacion", speak, [sim, "decision"], m[4])]
        if n == 1:
            spec.insert(0, ("primera-victoria", "Tu primera frase en 2 minutos: «Hi! I'm …»", ["listen-select", "flashcard"], 2))
    out = []
    for i, (role, t, types, mins) in enumerate(spec, 1):
        exc = EXC.get(role, 0)
        decisions = round((mins * 60 - exc) / 3)
        avail = [x for x in types if EXERCISES[x] == "disponible"]
        talk = {"primera-victoria": 1, "escucha": 2, "palabras": 2, "frase": 3, "oido": 5, "simulacion": 4, "repaso": 2, "historia": 2, "jefe": 6, "cierre": 1}[role]
        out.append({
            "id": f"ch{n:03d}-l{i}", "n": i, "role": role, "title": t, "minutes": mins,
            "exerciseTypes": types, "fallbackTypes": avail if len(avail) == len(types) else sorted(set(avail + [FALLBACK, "flashcard"])),
            "cadencia": {"targetSecPerDecision": 3, "estimatedDecisions": decisions, "exceptionSec": exc, "pattern": PATTERN[role]},
            "talkAloud": {"steps": talk, "how": "dilo en voz alta (4–8 s) → un toque para autoevaluar: lo dije bien / otra vez"},
        })
    return out

EXISTING = {
 10: ["site/academy/cinematic-english/episodio-01.json (Mrs. Johnson)"],
 20: ["site/academy/cinematic-english/video/episodio-02/ (Mr. Carter)"],
 41: ["site/academy/original.mjs · lección greeting «Saludar y preguntar»", "site/academy/cinematic-english/episodio-01.json · t1e01 «El cliente que entra»"],
 42: ["site/academy/cinematic-english/video/episodio-02/ · t1e02 «¿Qué talla busca?»"],
 43: ["site/academy/cinematic-english/mapa-curso.json · t1e03 «El precio sorpresa» (planificado)"],
 44: ["site/academy/learn/lessons/ventas-objecion-precio.json «Está muy caro»", "site/academy/cinematic-english/mapa-curso.json · t1e04 (planificado)"],
 46: ["site/academy/cinematic-english/mapa-curso.json · t1e05 «La clienta indecisa» (planificado)"],
 47: ["site/academy/cinematic-english/mapa-curso.json · t1e06 «Cambio y devolución» (planificado)"],
 48: ["site/academy/cinematic-english/mapa-curso.json · t1e07 «El cliente molesto» (planificado)"],
 49: ["site/academy/cinematic-english/mapa-curso.json · t1e10 «La caja» (planificado)"],
 50: ["site/academy/cinematic-english/mapa-curso.json · t1e12 «Jefe final: sábado de locos» (planificado)"],
 51: ["site/academy/learn/lessons/taller-mecanico.json «En el taller mecánico»"],
 78: ["site/academy/cinematic-english/mapa-curso.json · temporada 3 «Delivery y la calle» (planificado)"],
 71: ["site/academy/cinematic-english/mapa-curso.json · temporada 4 «Teléfono y WhatsApp» (planificado)"],
 33: ["site/academy/cinematic-english/mapa-curso.json · temporada 5 «Trabajo y entrevistas» (planificado)"],
 52: ["site/academy/cinematic-english/mapa-curso.json · temporada 6 «Dinero, banco y papeles» (planificado)"],
 61: ["site/academy/cinematic-english/mapa-curso.json · temporada 7 «Salud y emergencias» (planificado)"],
}
MILESTONES = {10: "Conversación de supervivencia (2 min)", 30: "Conversaciones cotidianas", 40: "Listo para una entrevista de trabajo",
              50: "Atiendes clientes en inglés", 60: "Trabajo y servicios", 70: "Salud y emergencias", 80: "Teléfono y negocio",
              90: "Trabajo y comunidad", 100: "Conversaciones de trabajo y servicios con confianza"}
RETENTION = [
 {"id": "primera-victoria-2-min", "name": "Primera victoria en 2 minutos", "how": "Cap. 1, lección 1: oyes y dices «Hi! I'm …» antes de ver ningún menú", "status": "contenido listo; falta la ruta de entrada en la app"},
 {"id": "cadencia-3s", "name": "Una decisión cada 3 segundos", "how": "Micro-pasos que terminan en una acción, feedback < 0,5 s y avance automático", "status": "parcial: corrección inmediata existe; falta avance automático (hoy botón Continuar)"},
 {"id": "racha", "name": "Racha con congelador", "how": "Racha diaria con 1 día de gracia por semana; meta mínima de 10 min (investigación: Lally et al. 2010)", "status": "parcial: racha en KeloLingo (site/lingo/engine.mjs) y días activos en Academy; falta el congelador"},
 {"id": "meta-diaria", "name": "Meta diaria", "how": "Elegir 10, 20 o 30 min al día; la barra se llena con minutos reales", "status": "falta"},
 {"id": "xp-niveles", "name": "XP y niveles", "how": "XP solo por respuestas reales; nivel por capítulos dominados, no por tiempo en pantalla", "status": "parcial: XP real en kelo-learn; faltan niveles"},
 {"id": "historia", "name": "Historia y personajes desbloqueables", "how": "Rosa, Danny, Mr. Kim y otros aparecen en orden; cada unidad avanza la historia de llegar al Bronx a abrir tu negocio", "status": "falta: Mrs. Johnson y Mr. Carter existen en Cinematic English; los demás son propuestos"},
 {"id": "cliffhanger", "name": "Cliffhanger entre capítulos", "how": "Cada capítulo termina con el avance del siguiente", "status": "contenido listo; falta la pantalla de cierre"},
 {"id": "jefe-semanal", "name": "Jefe semanal", "how": "Mini-jefe cada 5 capítulos y jefe de unidad cada 10 (≈ uno por semana a 1 capítulo por día laborable)", "status": "parcial: decision existe; simulaciones de fase 4 y cinematic-scene (PR #125) pendientes"},
 {"id": "certificado", "name": "Certificados por hito", "how": "Al vencer cada jefe de unidad", "status": "parcial: constancias en Academy (site/academy/tools-ui.mjs)"},
 {"id": "repaso-diario", "name": "Cola de repaso diaria", "how": "Repaso espaciado SM-2 como primer paso de cada día", "status": "existe: Repaso inteligente en packages/kelo-learn/src/adaptive.js"},
 {"id": "recordatorio", "name": "Recordatorio a hora fija", "how": "El usuario elige su hora; máximo 1 aviso al día; nada de culpa", "status": "falta: requiere notificaciones web/PWA (en iPhone solo con la app instalada)"},
 {"id": "regreso", "name": "Lección de regreso", "how": "Tras 3+ días sin entrar: 2 minutos fáciles con lo que ya dominaba, luego el repaso vencido", "status": "falta (puede reutilizar reviewLesson)"},
 {"id": "recompensa-variable", "name": "Recompensas variables sanas", "how": "Sorpresas cosméticas (frase bonus, personaje, sticker) sin dinero ni azar pagado", "status": "falta"},
 {"id": "ranking", "name": "Ranking solo con usuarios reales", "how": "Liga semanal opcional entre personas reales; nunca bots ni números falsos", "status": "parcial: ranking local en KeloLingo; falta Supabase para compartirlo"},
]
REVIEW_MIN = 10  # minutos estimados de repaso espaciado por capítulo (fuera de las lecciones)

rows = [l.rstrip("\n").split("|") for l in open(SRC, encoding="utf-8") if l.strip()]
chapters = []; cum = 0.0
for r in rows:
    n, title, situation, cando, phrases, vocab, grammar, pron, speak, sim = r
    n = int(n)
    kind = "jefe" if n % 10 == 0 else ("repaso" if n % 5 == 0 or n == 99 else "contenido")
    phrases = [p.strip() for p in phrases.split(";") if p.strip()]
    vocab = [] if vocab == "repaso" else [v.strip() for v in vocab.split(",")]
    lessons = lessons_for(n, kind, title, SIM[sim], phrases, vocab or ["repaso"], grammar, pron, speak)
    mins = sum(l["minutes"] for l in lessons) + REVIEW_MIN
    cum += mins / 60
    unit = (n - 1) // 10 + 1
    nxt = rows[n][1] if n < 100 else None
    chapters.append({
        "n": n, "id": f"ch{n:03d}", "unit": unit, "kind": kind, "title": title,
        "situation": situation, "canDo": "Al terminar puedes " + cando + ".",
        "corePhrases": phrases, "vocabulary": {"count": len(vocab), "words": vocab, "basis": "alta frecuencia + palabras de la situación" if vocab else "repaso de capítulos anteriores"},
        "grammar": grammar, "pronunciation": pron,
        "listening": "Clips de 1–3 s con al menos 2 voces distintas" + (" y ruido real de la situación" if n > 20 else ""),
        "inputClip": {"seconds": "6–20 en total, partido en tomas de 1–3 s", "subtitles": "español" if unit <= 3 else ("inglés (con español a un toque)" if unit <= 7 else "sin subtítulos (inglés a un toque)"), "actionAfterEachCut": "elige qué significa, qué responderías o qué pasa después", "status": "planificado: requiere clips con derechos claros (Cinematic English o producción propia)"},
        "mission": situation,
        "speakingTask": speak, "simulation": SIM[sim],
        "lessons": lessons,
        "review": {"spacedQueue": True, "reviewChapter": kind != "contenido", "estimatedMinutes": REVIEW_MIN},
        "retentionHooks": (["primera-victoria-2-min"] if n == 1 else []) + (["jefe-semanal", "certificado"] if kind == "jefe" else []) + (["mini-jefe"] if kind == "repaso" and n != 99 else []) + ["racha", "meta-diaria", "repaso-diario", "cliffhanger"],
        "cliffhanger": ("Próximo: " + nxt) if nxt else "Fin del curso: tu negocio está abierto.",
        "existingContent": EXISTING.get(n, []),
        "milestone": MILESTONES.get(n),
        "estimatedMinutes": mins, "cumulativeHours": round(cum, 1),
    })
data = {
 "schema": "kelo-english/curriculum@1",
 "id": "kelo-english-0-100", "title": "KELO English: del capítulo 1 al 100",
 "learnerLanguage": "es-419", "targetLanguage": "en-US",
 "audience": "Adultos hispanohablantes en EE. UU. (p. ej. el Bronx, NYC) que empiezan desde cero",
 "goals": ["Retener al usuario con hábitos sanos y una historia que quiera seguir", "Llegar rápido a conversaciones básicas reales"],
 "decisionCadenceSec": 3,
 "cadenceRules": {
   "targetSecPerDecision": 3, "maxAudioBeforeActionSec": 3, "feedbackMaxSec": 0.5, "autoAdvance": True,
   "rule": "Cada micro-paso termina en una acción: tocar, elegir, arrastrar, hablar o escribir. Explicaciones, audios e historias se parten en pasos de ≤ 3 s.",
   "exceptions": ["Turno de habla: decir una frase en voz alta toma 4–8 s; termina con un toque de autoevaluación", "Audio de jefe o de escucha real algo más largo (hasta ~6 s); siempre seguido de una pregunta inmediata", "Emergencia 911 (cap. 64): la claridad manda; sin cuenta regresiva agresiva", "Accesibilidad: con «reducir movimiento» o lector de pantalla no hay cuenta regresiva"],
   "engineStatus": "El motor ya corrige al instante; el avance automático y la cuenta regresiva suave aún no existen (hoy hay un botón Continuar)."
 },
 "levels": [{"unit": u, "title": t, "cefrTarget": c, "theme": th, "story": s, "chapters": [u*10-9, u*10]} for u, t, c, th, s in UNITS],
 "userEvidence": {
   "source": "Comentarios públicos de Reddit, YouTube y X recogidos para la página de investigación (2,421 comentarios; 593 cuentan qué les funcionó). Conteos aproximados; no es un estudio.",
   "helped": ["Series, películas, YouTube y podcasts con subtítulos (primero en español, luego en inglés)", "Hablar en voz alta, incluso solo", "Un poco cada día", "Videojuegos", "Algo de gramática", "Música, subtítulos, pronunciación y lectura"],
   "didNotHelp": ["Años de inglés escolar", "Solo una app", "Listas de palabras sin contexto", "«Fluido en 30 días»"],
   "appliedAs": ["Cada capítulo trae un clip corto subtitulado con una acción justo después (inputClip); los subtítulos pasan de español a inglés y luego a sin subtítulos", "Cada lección tiene pasos de hablar en voz alta (talkAloud)", "Diseño de hábito diario: meta mínima de 10 min, repaso primero, racha con congelador", "Capa de juego: misiones, personajes, jefes y una historia continua", "Vocabulario siempre dentro de una frase y una situación, nunca en listas sueltas", "Gramática mínima en contexto", "El curso no promete fluidez: dice qué podrás hacer en cada capítulo"]
 },
 "characters": CHARACTERS,
 "retentionSystem": {"dailyHabit": {"minimumMinutes": 10, "order": ["repaso vencido", "1 lección nueva", "clip subtitulado del capítulo", "1 frase en voz alta para cerrar"], "graceDaysPerWeek": 1}, "principles": ["Sin patrones oscuros: sin vidas de pago, sin culpa, sin cuentas regresivas falsas", "Un día perdido no borra el progreso", "Solo números y usuarios reales"], "hooks": RETENTION},
 "exerciseCatalog": [{"type": k, "status": v} for k, v in EXERCISES.items()],
 "hoursReference": {"source": "Cambridge English, Guided learning hours", "url": "https://support.cambridgeenglish.org/hc/en-gb/articles/202838506-Guided-learning-hours", "A1": "90–100 h guiadas", "A2": "180–200 h guiadas", "B1": "350–400 h guiadas", "note": "Las horas por capítulo son estimaciones de diseño de KELO, no horas guiadas de Cambridge. Con unas 83 h estimadas, el curso completo queda cerca de las horas de A1; A2 pide unas 180–200 h y B1 350–400 h, así que hace falta práctica extra (escucha y conversación) o una temporada 2.", "levelNote": "cefrTarget por unidad se fija según las horas acumuladas, no según los temas: los temas de A2 se practican en situaciones concretas antes de alcanzar las horas de A2."},
 "chapters": chapters,
 "totals": {"chapters": len(chapters), "lessons": sum(len(c["lessons"]) for c in chapters), "estimatedHours": round(cum, 1), "estimatedDecisions": sum(l["cadencia"]["estimatedDecisions"] for c in chapters for l in c["lessons"])},
}
json.dump(data, open(OUT, "w", encoding="utf-8"), ensure_ascii=False, indent=1)
print(data["totals"]); print([(c["n"], c["cumulativeHours"]) for c in chapters if c["n"] % 10 == 0])
