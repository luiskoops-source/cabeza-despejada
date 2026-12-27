# Guía de diseño de Cabeza Despejada

Quien abre esta app puede estar con ganas, con miedo o sin dormir. El diseño existe para una cosa: que encuentre ayuda sin esfuerzo y no falle al tocar.

## Qué guías usamos
Google y Apple juntos, cada uno en lo suyo (decisión del dueño):

- **De Material Design 3 (Google):** los pasos de 4 px, los tamaños de letra, el toque mínimo de 48 px, la pastilla detrás del ícono activo y el velo al tocar.
- **De Human Interface Guidelines (Apple):** las listas agrupadas con separador que parte en el texto, la flecha para abrir, las barras traslúcidas, el título que aparece arriba al bajar y el orden de la información.
- **Si se contradicen,** gana la opción más fácil de tocar y de leer.
- **No mezclamos más sistemas.** Fluent, Carbon, Atlassian y Ant Design están pensados sobre todo para programas de trabajo y tablas de datos.

La identidad es propia: fondo crema, sombra corta tipo sticker, Kay, Floy y el cactus. Las guías ordenan medidas; no cambian colores, dibujos ni textos.

## Medidas (están en `css/estilos.css`)

| Qué | Valores | Cuándo |
|---|---|---|
| Espacio `--esp-*` | 2, 4, 8, 12, 16, 20, 24, 32 | 8 entre cosas muy unidas, 12 dentro de una tarjeta, 16 entre tarjetas y en los bordes |
| Letra `--letra-*` | 12, 14, 15, 16, 18, 20, 24, 28 | 12 etiquetas, 14 texto de apoyo, 15 botones, 16 lectura, 18 a 28 títulos |
| Esquinas `--esq-*` | 4, 8, 12, 16, 24, total | 8 avisos internos, 12 botones y cajas, 16 tarjetas, 24 tarjeta principal, total en pastillas |
| Toque `--toque` | 48 | alto y ancho mínimo de todo lo que se toca |

Los números muy grandes (contador de días, reloj) y los dibujos animados tienen medidas propias.

## Reglas
1. Nada se escribe con letra menor de 12 px. Los campos usan 16 px o más, para que el iPhone no agrande la pantalla al escribir.
2. Lo que se toca mide 48 px. Una pastilla puede verse de 40, si su zona de toque llega a 48. Los enlaces dentro de un texto quedan fuera de esta regla.
3. Una caja dentro de otra lleva esquinas iguales o menores que la de afuera.
4. Un solo botón principal (relleno) por decisión. Los demás van con borde.
5. Las mayúsculas son solo para etiquetas de pocas palabras. Una frase va en letra normal.
6. Lo relacionado va más cerca entre sí que de lo demás.
7. El color nunca es la única señal: siempre hay texto, forma o borde.

8. Los íconos salen de la lista `ic-` de `index.html` (24 px, trazo redondo, dos tonos: la parte cerrada lleva la clase `tono`). Nada de emojis ni signos de texto como ícono.
9. Cada línea principal lleva una insignia de color lleno con el dibujo claro encima: verde para cuidarse, azul para calma y personas, cálida para lo que pide atención o destaca.
10. El cactus de Hoy es el centro de la app: crece con los días y nunca se achica por una recaída. Sí cambia su flor, que sigue la cuenta actual.

## Anchos
- Hasta 599 px: una columna, 16 px a los lados. Se prueba en 360.
- Desde 600 px: 24 px a los lados. El contenido no pasa de 720 px, para leer cómodo.

## Revisión antes de publicar
1. `node tests/diseno.js`, `node tests/pruebas.js` y `node tests/navegador.js`.
2. Capturas en 360 y 800 px, en claro y oscuro, con lo plegado cerrado y abierto.
3. Mirar: ¿se corta algo?, ¿algo tapa un botón?, ¿qué se ve primero?, ¿los bordes calzan?
4. Corregir y volver a mirar.

## Fuentes
- Apple, Layout: https://developer.apple.com/design/human-interface-guidelines/layout
- Google, letra de Material 3: https://developer.android.com/develop/ui/compose/designsystems/material3
- Google, espacios: https://m2.material.io/design/layout y toque: https://material.io/design/layout/applying-density.html
- Microsoft, Fluent 2 (comparación): https://fluent2.microsoft.design/layout
