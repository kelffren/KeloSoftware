# Limitaciones reales

- No hay checkout. El botón abre la academia. Los $1 y los $30 al mes están escritos como condiciones, pero esta página no cobra.
- No evalúa pronunciación. «Escuchar» usa la voz del sistema (`speechSynthesis`).
- Los escenarios son geometría procedural, no un set fotorealista.
- No hay bloom, profundidad de campo ni sombras: en el teléfono pesan más de lo que aportan. Hay niebla, viñeta CSS y un grano muy leve.
- three.js entra desde una CDN en la página de GitHub. Si esa CDN falla, queda la landing HTML.
- La calculadora es una simulación. No promete un salario.
- Pruebas de esta entrega: escritorio en el navegador del entorno de desarrollo y revisión visual de cocina, metro, cifras, amanecer, teléfono y oferta. No se probó en un iPhone físico.
- Presupuesto de peso: `app.js` pesa unos 24 KB. three.js (gzip, CDN) ronda 150 KB. La primera escena no descarga modelos.
