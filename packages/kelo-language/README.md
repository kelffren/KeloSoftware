# KULE — KELO Universal Language Engine

Fábrica de oraciones para Academy. No es otro reproductor: las lecciones salen en el formato de `kelo-learn` y se juegan en `/academy/learn/`.

## En 60 segundos

1. Una semilla trae sujeto, verbo, complemento y tiempo. No trae la frase inglesa escrita a mano.
2. `realize()` aplica la concordancia y devuelve la oración y el sentido de cada palabra.
3. `generateLesson({ lessonId: 'kule-01' })` arma cinco ejercicios que el reproductor ya sabe jugar.
4. El rango de frecuencia sale del CSV oficial NGSL-Spoken 1.2. Si el archivo no trae el número, el rango queda `null`.
5. Lo que el motor no sabe (pronunciación, las 1.000 oraciones, otros idiomas) no se inventa.

```js
import { KELO } from './src/index.mjs';
const lesson = KELO.generateLesson({ lessonId: 'kule-01' });
// lesson.mainSentence === 'I want to work.'
```

Probar: `node --test tests/kule.test.mjs` desde la raíz del repo.

Error frecuente: `english` no está en el NGSL hablado. Aparece como vocabulario externo, sin rango inventado. La fila `TRUE,#N/A` del CSV oficial tampoco recibe estadísticas.

Comprador: estudiante de Academy (gratis). Valor: producir clases sin pagar un modelo por cada frase. Coste: $0. Las 20 clases son parte del tramo gratuito. No hay cobro.
