# Icono de KELO Academy

La marca usa el retrato del gorro mostaza. El perfil personal del alumno sigue en el botón de cuenta.

1. [Academy](../site/academy/index.html) carga la imagen de 192 px en la cabecera. Inicio y los teléfonos de Business y la oficina reutilizan los PNG desde [icons](../site/academy/icons/).
2. Cada página de Academy apunta con una ruta relativa al mismo [manifiesto](../site/academy/manifest.webmanifest). El inicio, el ámbito y el identificador se resuelven en la carpeta de Academy. Los iconos de Business generados por Pages quedan separados.
3. La pestaña usa 48 px, la pantalla de inicio de iOS usa 180 px y la instalación convencional usa 192 o 512 px. Android dispone además de una variante adaptable con 48 px de margen superior adicional para la máscara.
4. Al renovar el retrato, exporta los cinco PNG cuadrados RGB sin transparencia. Si cambias los nombres, actualiza el manifiesto, las entradas HTML y los dos teléfonos. Los perfiles sociales se editan desde cada servicio.

Desde la raíz con Node 22 o superior ejecuta `node --test tests/academy-icons.test.mjs`. Comprueba la apertura desde Inicio y el teléfono KELO. Si ves el icono de Business, revisa que el acceso abra la ruta de Academy. Un acceso antiguo puede conservar la imagen anterior.
