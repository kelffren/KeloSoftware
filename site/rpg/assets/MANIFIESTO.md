# KELO RPG — MANIFIESTO DE ASSETS MMORPG · v3 RONDA 6 (pasada de arte)
Artista de assets · 2026-12-11 · Corrige el P0/P1 de arte del veredicto R5 (8,2; falta 0,3 = arte).
Hoja: `hoja-de-contacto-v3.png` (incluye mapa bajo rejilla simulada y armadura/corona a 32px).
Fuente reproducible: `_fuente/build_assets_v3.py` (SVG) + crudos pintados `_fuente/raw-v3/`.
**Total: 148 piezas · 1354 KB** (v2: 139 · 1224 KB; +9 piezas nuevas, mapa sustituido en su ruta).

## P0 arte R6
1. **Jefes que amenazan** (nuevos, pintados, set coherente de los 2 jefes de captura):
   `fondos/jefe-bestia-subway.webp` 960×640 · 79,1 KB — tren-bestia colosal, ojos/brasas, boca-horno, niebla verde; hueco de plataforma con luz abajo-derecha para Kelffren (sombra de contacto, no pegatina).
   `fondos/jefe-portero-silencio.webp` 960×547 · 48,9 KB — portero colosal, gorra entera en cuadro, mano «stop», llaves, ojos brasa; escaleras/luz abajo-derecha.
   Integración: sustituir tren/silueta CSS por `<img class="kjefe kjefe-bestia|kjefe-portero">` (clases en `assets.css`); `escena-jefe-mazmorra.webp` queda como fondo genérico de los otros 4 jefes hasta su arte propio (declarado).
2. **Mapa identidad NYC**: `fondos/escena-mapa-mundo.webp` REGENERADO en la misma ruta 720×1280 · 126,1 KB — isla de Manhattan diagonal, Hudson/East River, 2 puentes de acero con cables iluminados, distritos, parque; sin nodos/etiquetas (capa UI), oscurecido 8% para que la rejilla translúcida se lea encima (evidencia en hoja v3). Anterior retirado a `_fuente/retirados-v1/escena-mapa-mundo-v2.webp`.
3. **Armadura con placas ×6** (mismas rutas `equipamiento/armadura-{calidad}.svg`, 2,3–2,9 KB): peto con pectorales y nervio central, hombreras grandes con lamas, faldón de placas abdominales, gorjal, remaches; material por rareza (acero→verde→azul→obsidiana morada→oro→iridiscente), gema raro+, filigrana épico+, púas legendario/mítico. Silueta legible a 32px (hoja v3).

## P1 arte R6
4. **Corona con material** `iconos/corona.svg` 2,3 KB (misma ruta): oro con volumen y especular, terciopelo verde KELO entre puntas, gemas facetadas con brillo, banda gruesa con perlas, sombra de contacto.
5. **Reliquias monumento ×5** (mismas rutas, 3,2–3,3 KB c/u, antes ~8): estandarte verde/oro ancho, halo y rayos del color de vía, pieza grande, pedestal de piedra en 3 escalones con filo dorado, pips de vía.
6. **Tienda diferenciada** (nuevas): `iconos/piedra-vida-{comun,poco-comun,raro,epico,legendario,mitico}.svg` 1,0–1,4 KB — silueta distinta por calidad: piedra tosca agrietada → pulida con aro verde → rubí facetado con engaste → llamas violetas → alas doradas → halo iridiscente. Sustituyen los 4 corazones iguales usando la calidad de cada tarjeta.
7. **Constelación pintada** `fondos/escena-tablero-constelacion.webp` 720×1280 · 36,8 KB: llave de estrellas oro/esmeralda sobre skyline NYC; el SVG anterior queda como respaldo.

Límites honestos v3: solo 2 de 6 jefes tienen arte propio (Cajero/Jefe de Turno/Casero/Tormenta reutilizan mazmorra genérica); corona y armadura son SVG rico, no pintura — material mejorado pero silueta de icono a tamaños grandes; el parque del mapa es grande (identidad NYC inconfundible a cambio).

---
## Correcciones v2 ejecutadas
### P0 bloqueantes
1. `escena-sala-clan.webp` y `escena-salon-noble.webp` REGENERADAS PINTADAS (herramienta de imagen, 720×1280 webp q68): interior penthouse/brownstone NYC nocturno, ventanales con skyline, chimenea/trono con luz cálida, verde KELO y oro, centro despejado para UI. Los SVG planos retirados a `_fuente/retirados-v1/`.
2. `escena-heroe-nyc.webp` REGENERADA: silueta NYC inconfundible (Empire State + Chrysler), UN solo puente (Brooklyn), pedestal circular despejado, centro sobre el pedestal limpio (nada tapa la cara de Kelffren). Sin Big Ben.
3. `escena-mapa-mundo.webp` = fondo de territorio PINTADO (río, distritos, 2 puentes, niebla) SIN nodos/rutas/corona: eso es capa UI del constructor encima. SVG anterior retirado.
4. Casco ×6 REDISEÑADO: yelmo con visera en T (ranura ocular + nasal central), carrilleras con agujeros de respiración (raro+), cresta que crece con la rareza, alas doradas en legendario/mítico.
5. Desactivados con identidad por familia (oro apagado, verde grisáceo, rojo ladrillo, cromo gris; nunca plata universal) y texto legible corregido en `assets.css` por variante (peligro-desactivado #FFF0E6). Redondos con cavidad hundida para icono, presionado hundido+oscurecido, desactivado desaturado de su color. Gemas de botón movidas dentro de la zona slice-34 para que el nine-slice ancho no las estire.
6. Barras como SISTEMA: `barra-{vida,energia,xp,peligro}-pista.svg` (pista vacía con gema del color de la barra; vida ya no lleva gema roja) + `-relleno.svg` recortable por `clip-path: inset(0 calc(100% - var(--p)) 0 0)` en `assets.css` (clases `.kbarra`). Las `barra-*.svg` compuestas quedan como referencia al 85%.

### P1
7. Rareza por ORNAMENTACIÓN escalada, no solo color: común sin adorno (espada de acero, marco plata apagado) → poco-común ribete y material verde → raro ribete azul + gema → épico obsidiana ACLARADA con borde luminoso morado, runas y gemas → legendario filigrana dorada → mítico iridiscente violeta-verde-rosa con aura (degradado animado `.kitem-mitico` en CSS). Aplicado a equipamiento 4×6 y marcos de ítem.
8. Cofre rehecho: interior con resplandor dorado, rayos translúcidos dorados, tapa con perspectiva/bisagra visible, monedas K y gemas desbordando; progresión abriéndose 25° → abierto 70°. Cerrado/listo con veta y bandas con remaches.
9. Texturas rehechas con ruido real (feTurbulence) y viñeta: piedra irregular con grietas (sin rejilla), metal cepillado (sin lamas ni remaches en rejilla, solo esquinas), pergamino con manchas/fibras/borde quemado (sin rayas), cristal de facetas oscuras sutiles (sin triángulos), verde-casa damasco (no piedra teñida).
10. 10 iconos débiles redibujados (nav-clan estandarte K grande, nav-mercado balanza mayor, contraataque flecha+espada, resurrección ala ascendente, evasión bota con estelas, revivir corazón alado con halo, tienda, mochila, mapa, nav-heroe cabeza coronada con aura) + colisiones resueltas: 3 escudos diferenciados (proteger=escudo azul estrella / escudo-hex=barrera violeta / piedra-defensa=muro) y 3 curaciones (curar=escudo verde cruz / gota=azul / regeneración=hoja con flecha circular sin cruz). Variantes simplificadas `nav-clan-24`, `nav-mercado-24`, `nav-heroe-24`.
11. Medallones: cintas unificadas verde/oro, laurel de hojas con nervio, estrella en relieve con el metal de cada puesto, borde de cuentas. Estandartes con pliegues y sombra de tela.
12. Reliquias: pips de un solo color por vía, tela con pliegues, pedestal de piedra con bisel/oro/ruido, botas y casco reencuadrados (casco nuevo).

### P2
13. Interior de marcos panel/modal/retrato con textura sutil + viñeta; pergamino con manchas y borde irregular quemado.
14. `assets.css` completo: botones y redondos, marcos/ítem con brillo de rareza, barras sistema, medallones, estandartes, iconos por tamaño (24/32/48/72/96), texturas, fondos con velo `.kvelo`, cofre/reliquias.
15. Nine-slice probado en proporciones extremas con evidencia en `hoja-de-contacto-v2.png` (botón 680px, botón estrecho, modal 200×500, panel 640×110, ítem rectangular, barra 680px): esquinas y filigrana intactas. Límite honesto: la gema central superior de panel/modal/ítem se estira horizontalmente en proporciones muy anchas (va en la zona estirable); mantener proporción cercana a la nativa o aceptarlo como ornamento alargado.

## Método: qué generó cada cosa
- **Herramienta de imagen (7 escenas pintadas, webp optimizado 720×1280 q68; forja/jefe/mercado 694-780×1387 de v1):** héroe-NYC, sala-clan, salón-noble, mapa-territorio (v2) + forja, jefe-mazmorra, mercado-plaza (v1, pasan tal cual). Crudos v2 en `_fuente/raw-v2/`.
- **SVG rico por código (todo lo demás):** `_fuente/build_assets_v2.py` regenera las familias corregidas; el resto (botones normal/presionado salvo posición de gema, separador, ~20 iconos, constelación) viene de v1 sin tocar.
- **Límites honestos:** constelación sigue SVG (provisional defendible según veredicto); mercado conserva montañas de tesoro y forja sin guiño NYC (P2-14, no bloquea, no regeneradas para no gastar el presupuesto de imagen en lo que ya pasaba); el mítico anima por CSS del constructor (clase ya entregada); armadura aún lee algo «camiseta» a tamaño pequeño aunque hombreras ya no son orejas.

## Reglas de integración (del veredicto, en assets.css)
- Escenas pintadas siempre con velo oscuro bajo la UI (`.kvelo`); nunca texto directo sobre la pintura.
- Oro solo recompensa/CTA principal; verde progreso/aprender; rojo peligro.
- Iconos de navegación mínimo 28-32px; a 24px usar variantes -24 o siluetas fuertes.
- Kelffren sobre el pedestal de héroe-NYC con sombra de contacto; centro libre de volutas.
- Ninguna pantalla con escena SVG plana junto a pantallas pintadas (ya no queda ninguna en pantallas principales).

## botones/ — 24 piezas · 57 KB
Uso: CTA/acciones nine-slice slice 34; redondos con cavidad para icono (oro/verde/cromo/peligro × normal/presionado/desactivado). Desactivado = color propio desaturado, texto legible por variante en assets.css

| Archivo | Peso |
|---|---:|
| `botones/btn-cromo-desactivado.svg` | 2.5 KB |
| `botones/btn-cromo-normal.svg` | 2.9 KB |
| `botones/btn-cromo-presionado.svg` | 3.0 KB |
| `botones/btn-oro-desactivado.svg` | 2.5 KB |
| `botones/btn-oro-normal.svg` | 2.8 KB |
| `botones/btn-oro-presionado.svg` | 2.9 KB |
| `botones/btn-peligro-desactivado.svg` | 2.5 KB |
| `botones/btn-peligro-normal.svg` | 2.8 KB |
| `botones/btn-peligro-presionado.svg` | 2.9 KB |
| `botones/btn-redondo-cromo-desactivado.svg` | 1.9 KB |
| `botones/btn-redondo-cromo-normal.svg` | 2.1 KB |
| `botones/btn-redondo-cromo-presionado.svg` | 2.2 KB |
| `botones/btn-redondo-oro-desactivado.svg` | 1.9 KB |
| `botones/btn-redondo-oro-normal.svg` | 2.0 KB |
| `botones/btn-redondo-oro-presionado.svg` | 2.0 KB |
| `botones/btn-redondo-peligro-desactivado.svg` | 1.9 KB |
| `botones/btn-redondo-peligro-normal.svg` | 2.1 KB |
| `botones/btn-redondo-peligro-presionado.svg` | 2.1 KB |
| `botones/btn-redondo-verde-desactivado.svg` | 1.9 KB |
| `botones/btn-redondo-verde-normal.svg` | 2.0 KB |
| `botones/btn-redondo-verde-presionado.svg` | 2.1 KB |
| `botones/btn-verde-desactivado.svg` | 2.5 KB |
| `botones/btn-verde-normal.svg` | 2.9 KB |
| `botones/btn-verde-presionado.svg` | 3.0 KB |

## marcos/ — 30 piezas · 94 KB
Uso: paneles/modales/retrato/ítem por rareza (nine-slice en assets.css), barras SISTEMA pista+relleno, medallones, estandartes con pliegues

| Archivo | Peso |
|---|---:|
| `marcos/barra-energia-pista.svg` | 2.5 KB |
| `marcos/barra-energia-relleno.svg` | 1.3 KB |
| `marcos/barra-energia.svg` | 2.4 KB |
| `marcos/barra-peligro-pista.svg` | 2.5 KB |
| `marcos/barra-peligro-relleno.svg` | 1.4 KB |
| `marcos/barra-peligro.svg` | 2.5 KB |
| `marcos/barra-vida-pista.svg` | 2.5 KB |
| `marcos/barra-vida-relleno.svg` | 1.4 KB |
| `marcos/barra-vida.svg` | 2.4 KB |
| `marcos/barra-xp-pista.svg` | 2.5 KB |
| `marcos/barra-xp-relleno.svg` | 1.4 KB |
| `marcos/barra-xp.svg` | 2.5 KB |
| `marcos/estandarte-azul.svg` | 3.1 KB |
| `marcos/estandarte-oro.svg` | 3.1 KB |
| `marcos/estandarte-rojo.svg` | 3.1 KB |
| `marcos/estandarte-verde.svg` | 3.1 KB |
| `marcos/marco-item-comun.svg` | 1.5 KB |
| `marcos/marco-item-epico.svg` | 3.6 KB |
| `marcos/marco-item-legendario.svg` | 4.1 KB |
| `marcos/marco-item-mitico.svg` | 4.1 KB |
| `marcos/marco-item-poco-comun.svg` | 1.8 KB |
| `marcos/marco-item-raro.svg` | 1.8 KB |
| `marcos/marco-modal.svg` | 4.8 KB |
| `marcos/marco-panel.svg` | 4.8 KB |
| `marcos/marco-pergamino.svg` | 5.5 KB |
| `marcos/marco-retrato.svg` | 4.8 KB |
| `marcos/medallon-bronce.svg` | 6.0 KB |
| `marcos/medallon-oro.svg` | 6.1 KB |
| `marcos/medallon-plata.svg` | 6.1 KB |
| `marcos/separador-ornamental.svg` | 1.3 KB |

## paneles/ — 5 piezas · 26 KB
Uso: fondo tileable de panel 256px (background-repeat), ruido real + viñeta

| Archivo | Peso |
|---|---:|
| `paneles/textura-cristal.svg` | 2.0 KB |
| `paneles/textura-metal.svg` | 10.3 KB |
| `paneles/textura-pergamino.svg` | 6.0 KB |
| `paneles/textura-piedra.svg` | 5.9 KB |
| `paneles/textura-verde-casa.svg` | 1.6 KB |

## iconos/ — 39 piezas · 122 KB
Uso: nav/acciones/especiales/recursos; variantes -24 simplificadas para nav débil

| Archivo | Peso |
|---|---:|
| `iconos/accion-atacar.svg` | 3.9 KB |
| `iconos/accion-curar.svg` | 2.8 KB |
| `iconos/accion-proteger.svg` | 2.8 KB |
| `iconos/accion-revivir.svg` | 2.8 KB |
| `iconos/calavera-jefe.svg` | 3.2 KB |
| `iconos/corona.svg` | 4.5 KB |
| `iconos/emblema-clan.svg` | 3.1 KB |
| `iconos/especial-contraataque.svg` | 3.8 KB |
| `iconos/especial-curacion-gota.svg` | 2.6 KB |
| `iconos/especial-escudo-hex.svg` | 2.9 KB |
| `iconos/especial-evasion.svg` | 2.9 KB |
| `iconos/especial-llama.svg` | 2.9 KB |
| `iconos/especial-rayo.svg` | 2.7 KB |
| `iconos/especial-regeneracion.svg` | 2.8 KB |
| `iconos/especial-resurreccion.svg` | 2.8 KB |
| `iconos/honor.svg` | 3.5 KB |
| `iconos/llave.svg` | 3.2 KB |
| `iconos/mapa.svg` | 2.8 KB |
| `iconos/martillo-forja.svg` | 3.2 KB |
| `iconos/mochila.svg` | 3.1 KB |
| `iconos/nav-aprender.svg` | 3.0 KB |
| `iconos/nav-clan-24.svg` | 2.4 KB |
| `iconos/nav-clan.svg` | 2.9 KB |
| `iconos/nav-heroe-24.svg` | 2.5 KB |
| `iconos/nav-heroe.svg` | 3.8 KB |
| `iconos/nav-mercado-24.svg` | 2.5 KB |
| `iconos/nav-mercado.svg` | 3.4 KB |
| `iconos/nav-pelear.svg` | 5.1 KB |
| `iconos/pocion.svg` | 3.1 KB |
| `iconos/recurso-esmeralda.svg` | 3.1 KB |
| `iconos/recurso-oro-moneda-k.svg` | 3.1 KB |
| `iconos/recurso-palabra-aa.svg` | 3.3 KB |
| `iconos/recurso-piedra-defensa.svg` | 2.7 KB |
| `iconos/recurso-piedra-poder.svg` | 3.1 KB |
| `iconos/recurso-piedra-vida.svg` | 3.1 KB |
| `iconos/recurso-rubi.svg` | 3.1 KB |
| `iconos/recurso-zafiro.svg` | 3.1 KB |
| `iconos/tienda.svg` | 3.2 KB |
| `iconos/trofeo.svg` | 3.1 KB |

## equipamiento/ — 24 piezas · 70 KB
Uso: mochila/forja/ranuras del héroe, dentro de marco-item de su rareza; ornamentación escalada por nivel

| Archivo | Peso |
|---|---:|
| `equipamiento/armadura-comun.svg` | 2.2 KB |
| `equipamiento/armadura-epico.svg` | 3.2 KB |
| `equipamiento/armadura-legendario.svg` | 3.7 KB |
| `equipamiento/armadura-mitico.svg` | 3.6 KB |
| `equipamiento/armadura-poco-comun.svg` | 2.2 KB |
| `equipamiento/armadura-raro.svg` | 2.4 KB |
| `equipamiento/botas-comun.svg` | 2.4 KB |
| `equipamiento/botas-epico.svg` | 3.3 KB |
| `equipamiento/botas-legendario.svg` | 3.6 KB |
| `equipamiento/botas-mitico.svg` | 3.5 KB |
| `equipamiento/botas-poco-comun.svg` | 2.5 KB |
| `equipamiento/botas-raro.svg` | 2.8 KB |
| `equipamiento/casco-comun.svg` | 2.2 KB |
| `equipamiento/casco-epico.svg` | 3.2 KB |
| `equipamiento/casco-legendario.svg` | 3.9 KB |
| `equipamiento/casco-mitico.svg` | 3.8 KB |
| `equipamiento/casco-poco-comun.svg` | 2.5 KB |
| `equipamiento/casco-raro.svg` | 3.2 KB |
| `equipamiento/espada-comun.svg` | 2.1 KB |
| `equipamiento/espada-epico.svg` | 2.8 KB |
| `equipamiento/espada-legendario.svg` | 3.1 KB |
| `equipamiento/espada-mitico.svg` | 3.0 KB |
| `equipamiento/espada-poco-comun.svg` | 2.1 KB |
| `equipamiento/espada-raro.svg` | 2.6 KB |

## reliquias/ — 5 piezas · 40 KB
Uso: sala de reliquias del clan; pips de un solo color por vía (espada/corona rubí, casco zafiro, armadura/botas esmeralda)

| Archivo | Peso |
|---|---:|
| `reliquias/reliquia-armadura.svg` | 8.1 KB |
| `reliquias/reliquia-botas.svg` | 8.0 KB |
| `reliquias/reliquia-casco.svg` | 8.3 KB |
| `reliquias/reliquia-corona.svg` | 7.7 KB |
| `reliquias/reliquia-espada.svg` | 7.5 KB |

## cofre/ — 4 piezas · 19 KB
Uso: ceremonia de recompensa: cerrado → listo → abriéndose 25° → abierto 70° con tesoro visible

| Archivo | Peso |
|---|---:|
| `cofre/cofre-abierto.svg` | 6.2 KB |
| `cofre/cofre-abriendose.svg` | 6.1 KB |
| `cofre/cofre-cerrado.svg` | 3.0 KB |
| `cofre/cofre-listo.svg` | 3.5 KB |

## fondos/ — 8 piezas · 796 KB
Uso: fondo de pantalla/lugar pintado webp 720×1280 (constelación SVG provisional); mapa = territorio SIN nodos, nodos/rutas/corona son capa UI del constructor

| Archivo | Peso |
|---|---:|
| `fondos/escena-forja.webp` | 98.2 KB |
| `fondos/escena-heroe-nyc.webp` | 101.8 KB |
| `fondos/escena-jefe-mazmorra.webp` | 114.0 KB |
| `fondos/escena-mapa-mundo.webp` | 141.1 KB |
| `fondos/escena-mercado-plaza.webp` | 157.7 KB |
| `fondos/escena-sala-clan.webp` | 69.6 KB |
| `fondos/escena-salon-noble.webp` | 76.6 KB |
| `fondos/escena-tablero-constelacion.svg` | 37.5 KB |
