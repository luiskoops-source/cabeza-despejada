---
name: diseno-pantallas
description: Usar siempre que se cree, cambie o revise una pantalla, tarjeta, botón o estilo de Cabeza Despejada (index.html, css/estilos.css o HTML creado desde js).
---
# Diseñar y revisar una pantalla

1. Lee `DESIGN.md` y las "Reglas de diseño" y "Contenido" de `CLAUDE.md`.
2. Busca primero una clase que ya exista (`.card`, `.row`, `.stack`, `.contact`, `.chip`, `.pa`). Crea una nueva solo si ninguna sirve.
3. Usa `var(--esp-*)`, `var(--letra-*)`, `var(--esq-*)` y `var(--toque)`. Si parece faltar una medida, usa la más cercana; no agregues otra sin preguntar al dueño.
4. No cambies colores, dibujos, textos de salud ni teléfonos para resolver un problema de espacio.
5. Corre `node tests/diseno.js`, `node tests/pruebas.js` y `node tests/navegador.js`.
6. Abre la app con Playwright y saca capturas en 360 y 800 px, en claro y oscuro, con lo plegado cerrado y abierto. Míralas de verdad: cortes, alineación, aire, orden, y que nada tape un botón.
7. Corrige lo que veas y repite el paso 6. Si no puedes sacar capturas, dilo; no des la revisión por hecha.
8. Anota el cambio visible en `datos/novedades.js` y sube el número de `CACHE` en `sw.js`.
