# Esquema de contenido — «Inglés para Ganar Más» (30 días)

Documento de contrato entre **KELO Valor** (datos y contenido) y **KELO UI Pro** (identidad visual, CSS y presentación).

## Ubicación del módulo de datos

- **Ruta:** `site/academy/ganar-mas-contenido.mjs`
- **Importación recomendada (con cache-bust):**
  ```js
  import { UNIDADES, DIAS, OFICIOS_CONTENIDO, getDia, getUnidad, getUnidadDeDia } from './ganar-mas-contenido.mjs?v=contenido-1';
  ```
- **Módulo puro de datos:** sin DOM, sin CSS, sin servicios de pago y sin `{placeholders}` sin reemplazar.

---

## Exports disponibles

| Export | Tipo | Descripción |
|---|---|---|
| `UNIDADES` | `readonly Unidad[]` | Las 5 unidades del curso (6 días cada una, cubriendo los días 1–30). |
| `DIAS` | `readonly Dia[]` | Los 30 días completos en orden (`dia: 1` a `dia: 30`). |
| `OFICIOS_CONTENIDO` | `readonly string[]` | Claves de oficio con vocabulario en todos los días: `construccion`, `restaurante`, `delivery`, `limpieza`, `tienda`, `cuidado`, `almacen`, `belleza`, `otro`. |
| `getUnidad(n)` | `(n: number \| string) => Unidad \| null` | Devuelve la unidad por número (`1..5`), por `id` (`'unidad-1'`) o, si recibe un día (`6..30`), la unidad que contiene ese día. |
| `getUnidadDeDia(dia)` | `(dia: number) => Unidad \| null` | Devuelve siempre la unidad a la que pertenece el día `1..30`. |
| `getDia(n, oficio?)` | `(n: number, oficio?: string) => Dia \| null` | Devuelve el día `1..30`. Si se pasa `oficio`, conserva todos los campos base y añade `oficioActivo` y `vocabularioOficio` (con fallback automático a `'otro'`). |

---

## Esquema de `Unidad`

```ts
interface Unidad {
  id: string;        // 'unidad-1' .. 'unidad-5'
  numero: number;    // 1 .. 5
  nombre: string;    // Ej.: 'Unidad 1 · Presentarte y empezar en el trabajo'
  objetivo: string;  // Qué aprenderá el alumno en esta unidad
  resultado: string; // Resultado práctico al completarla
  dias: number[];    // 6 números de día contiguos, ej.: [1, 2, 3, 4, 5, 6]
}
```

### Lista de unidades

1. **Unidad 1 · Presentarte y empezar en el trabajo** (Días 1–6)
2. **Unidad 2 · Conseguir trabajo y entender a tu jefe** (Días 7–12)
3. **Unidad 3 · Tu pago, tu vivienda y tu salud** (Días 13–18)
4. **Unidad 4 · Resolver problemas y ganar más** (Días 19–24)
5. **Unidad 5 · Dominar el trabajo y hablar con seguridad** (Días 25–30)

---

## Esquema de `Dia`

```ts
interface Dia {
  dia: number;                           // 1 .. 30
  unidadId: string;                      // 'unidad-1' .. 'unidad-5'
  titulo: string;                        // Título del día
  escena: {
    lugar: string;                       // Dónde ocurre
    situacion: string;                   // Contexto práctico del día
  };
  frases: Array<{
    en: string;                          // 4–6 frases clave en inglés natural
    es: string;                          // Traducción al español
    audio?: string;                      // Opcional; si se omite se reproduce con el TTS existente (speakLine / courseVoice)
  }>;
  vocabulario: {
    general: Array<{ en: string; es: string }>;
    porOficio: Record<string, Array<{ en: string; es: string }>>;
  };
  consejo: {
    titulo: string;                      // Título del consejo cultural o laboral
    texto: string;                       // Consejo práctico en español (sin afirmaciones legales o médicas absolutas)
  };
  dialogo: Array<{
    quien: string;                       // Hablante ('Tú', 'Mr. Carter', 'Mrs. Johnson', 'Cliente', etc.)
    en: string;                          // 4–6 líneas en inglés
    es: string;                          // Traducción al español
  }>;
  podras: string;                        // Meta concreta para «Al terminar hoy podrás…»
}
```

---

## Ejemplo real (Día 1)

```json
{
  "dia": 1,
  "unidadId": "unidad-1",
  "titulo": "Saludar y atender a un cliente",
  "escena": {
    "lugar": "La tienda en Nueva York",
    "situacion": "Entra tu primer cliente del día y solo habla inglés. Lo recibes con buena actitud, preguntas qué busca y le ofreces ayuda sin congelarte."
  },
  "frases": [
    { "en": "Hello! How can I help you today?", "es": "¡Hola! ¿Cómo puedo ayudarle hoy?" },
    { "en": "What are you looking for?", "es": "¿Qué está buscando?" }
  ],
  "vocabulario": {
    "general": [{ "en": "customer", "es": "cliente" }],
    "porOficio": {
      "restaurante": [{ "en": "table for two", "es": "mesa para dos" }]
    }
  },
  "consejo": {
    "titulo": "Qué decir al cliente en los primeros 5 segundos",
    "texto": "En EE. UU. se valora mucho el saludo inmediato con contacto visual y tono amable..."
  },
  "dialogo": [
    { "quien": "Tú", "en": "Good morning! Welcome. How can I help you today?", "es": "¡Buenos días! Bienvenida. ¿Cómo puedo ayudarle hoy?" }
  ],
  "podras": "Saludar a un cliente en inglés, preguntarle qué busca y ofrecerle ayuda con seguridad."
}
```

---

## Ganchos DOM actuales para KELO UI Pro

Sin crear CSS nuevo, el contenido ya se pinta de forma mínima y abierta en:

- **Ruta (`site/academy/ganar-mas-juego.mjs`):**
  - `.gmj-unit-head[data-unit-id]` con `.gmj-unit-title`, `.gmj-unit-goal`, `.gmj-unit-result`.
  - Botones de unidad `.gmj-wk-btn` (1 a 5, uno por unidad de `UNIDADES`).
  - Nodos `.gmj-node[data-dia]` con `title` y `aria-label` del título real del día.
- **Portada del día (`site/academy/ganar-mas-player.mjs`):**
  - `section.gm-day-content[data-dia][data-unidad]` con:
    - `.gm-dc-unit` (nombre de unidad)
    - `.gm-dc-scene` (lugar y situación)
    - `.gm-dc-podras` («Al terminar hoy podrás…»)
    - `.gm-dc-phrases` (frases clave con botón de audio `.gm-dc-audio`)
    - `.gm-dc-vocab` (vocabulario general + vocabulario del oficio activo)
    - `.gm-dc-tip` (consejo laboral / cultural)
    - `.gm-dc-dialogue` (mini diálogo de 4–6 líneas con audio)

### Archivos que debe tocar UI Pro para presentar este contenido
- `site/academy/ganar-mas-identidad.css` (estilo de `.gmj-unit-head` y la ruta por unidades)
- `site/academy/ganar-mas-leccion.css` (estilo de `.gm-day-content` y sus bloques internos)
- `site/academy/ganar-mas-juego.mjs` (si desea enriquecer el markup de la ruta)
- `site/academy/ganar-mas-player.mjs` (si desea reubicar el bloque en portada o resultados)
