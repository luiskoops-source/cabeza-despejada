# Instrucciones para Claude Code en este proyecto

## Contexto
Cabeza Despejada es una app anónima de apoyo para dejar o reducir el consumo de sustancias (inspirada en I Am Sober), con enfoque de reducción de daños. Nació como app personal del dueño del repositorio y es también su proyecto para aprender a programar. Las dos cosas importan igual.

## Cómo trabajar aquí
- Responde siempre en español neutro, sin modismos.
- El dueño es principiante. Antes de cambiar algo, explica en 2 o 3 frases qué vas a hacer y por qué. Después del cambio, explica qué línea hace qué.
- Avanza de a una función por vez. No reescribas archivos enteros si basta con editar unas líneas.
- Sin frameworks ni herramientas de compilación mientras no se pidan. HTML, CSS y JavaScript puros.
- Mantén los nombres en español en el código nuevo (variables, funciones, comentarios).
- No agregues dependencias sin preguntar.
- Nunca pongas en el código datos personales del dueño (nombres de familiares, montos reales, episodios). Las razones personales se cargan desde la app, no desde el código.

## Reglas de diseño (revisar en cada cambio de pantalla)
- Antes de crear o cambiar una pantalla, leer `DESIGN.md` y seguir la skill `.claude/skills/diseno-pantallas`. Espacios, letras y esquinas salen siempre de las listas de `css/estilos.css` (`--esp-*`, `--letra-*`, `--esq-*`, `--toque`), nunca de números sueltos. `node tests/diseno.js` lo revisa.
- El progreso de la persona (días, hitos, historial) nunca se esconde ni se recorta para simplificar una pantalla.
- Menos es más (decisión del dueño, diciembre 2026): al abrir, cada pestaña muestra solo lo esencial. Lo demás va plegado con `js/simple.js` (lista `MAPA`). Una tarjeta nueva se suma a un grupo de `MAPA`, nunca suelta en pantalla. Siempre a la vista: el botón de ganas, los teléfonos, cuándo llamar al 131 y el Modo calma.
- Todo lo que la persona escribe o elige muestra que quedó guardado (un "Guardado", un "Listo ✓" o un resumen). Si se guarda solo, se dice.
- Cada tarjeta tiene un solo propósito claro. Lo opcional va aparte (separado con una línea) y dice que es opcional; nunca parece un paso que falta.
- La app puede enganchar (decisión del dueño, 25 de diciembre de 2026): que dé ganas de volver con belleza, el cactus que crece y algo nuevo cada día.
- Después de registrar un consumo, menos es todavía más: un cuidado a la vez (`VOLVER` en js/app.js), lo urgente primero, el 131 a la vista y nada de celebraciones (clase `volviendo` en body). El 0 nunca va solo: la tarjeta principal muestra lo que sigue contando.
- "Solo quiero dormir" (`DORMIR` en js/app.js): siempre oscura, un paso a la vez, no anota nada en el historial y deja a la vista el 131 y el *4141. Sobre remedios, solo "como te lo indicaron"; nunca nombres ni dosis.
- Un botón dice lo que hace. No hay botones que lleven a otra cosa sin explicar por qué están ahí.
- Nada tapa un botón: Kay y Floy, avisos y pantallas completas no se pisan (revisar z-index y momentoTranquilo en js/paseo.js).
- Probar a 360 px de ancho, en modo claro y oscuro: sin cortes raros, sin scroll horizontal, con contraste suficiente.
- Escuchar usa una voz natural ya grabada (decisión del dueño, 27 de diciembre de 2026). Si cambia o se agrega un texto que se lee, hay que grabarlo: `node scripts/textos-voz.js` y después `python3 scripts/grabar-voz.py` (las instrucciones para instalar la voz están arriba en ese archivo). Solo graba lo nuevo. Mientras no esté grabado, lo lee la voz del teléfono. Nunca se graba nada escrito por una persona. Los textos que se escuchan salen de una voz artificial: nunca decir que es una persona.
- Cada cambio visible se anota en datos/novedades.js y sube el número de CACHE en sw.js.

## Mantenimiento nocturno
Una tarea programada abre cada noche una sesión nueva que revisa la app con estas reglas y corrige lo pequeño y seguro. Nunca cambia contenido de salud, teléfonos, la política de privacidad ni agrega funciones: eso lo deja anotado en su resumen para el dueño.

## Modelo
- Gratis para siempre, sin suscripción ni anuncios ni compras. Solo donaciones voluntarias cuando el dueño decida la vía. Nunca agregar nada de pago.

## Contenido
- Respeto y cuidado (decisión del dueño, diciembre 2026): quien lee puede estar frágil, con ganas o en peligro de muerte. Sin risas, bromas, "jaja" ni juegos de palabras sobre consumo, recaídas o muertes. Nunca hablar desde arriba, retar ni dar lecciones: se acompaña de igual a igual. Evitar palabras con doble sentido de consumo (raya, línea, harina en la nariz) y frases que hagan ver el efecto como algo atractivo. Decir "sin consumir" en vez de "limpio".
- Nada en la app puede dar instrucciones de consumo, dosis, formas de uso ni cómo conseguir droga. La guía de `datos/sustancias.js` es de reducción de daños: qué es, qué daña, mezclas peligrosas como advertencia, señales de emergencia y cómo dejarla con seguridad. Nunca cantidades.
- Anonimato: la app no pide nombre, correo ni cuenta, y no envía datos a ningún servidor. Cualquier función nueva debe respetar eso. Única excepción, decidida por el dueño: el respaldo automático en la nube (`js/respaldo.js`, servidor en `servidor/supabase.sql`), que es opcional y cifra todo en el teléfono con un código secreto que solo tiene la persona; el servidor nunca debe recibir nada legible.
- Enlaces a sitios externos que reciben algo que la persona escribió (como el código de pastilla en Drugs.com, en "¿Qué me ofrecieron?"): solo después de un aviso que diga qué se envía y a quién, con "Sí, abrir"; nunca se envía nada más que eso y la app no guarda la búsqueda.
- Lo que se guarda en el teléfono va en `localStorage` con claves que empiezan con `cd.` (así "Borrar todos mis datos" lo borra todo). Si es un dato de la persona y no una preferencia del aparato, tiene que viajar en la copia de seguridad: lo más simple es guardarlo dentro del estado de `js/app.js` (`cd.v1`); si un archivo aparte lo guarda en su propia clave (como `js/rato.js` con `cd.rato`), sumarlo en `estadoParaCopia()` y en `aplicarRestauracion()`.
- Los hechos de `datos/hechos.js` deben ser verdaderos y basados en evidencia médica. Si no estás seguro de una cifra, descríbelo sin cifra.
- `datos/primeros-auxilios.js`: pasos de primeros auxilios basados en protocolos de reducción de daños y primeros auxilios generales; siempre con el 131 como primer paso en situaciones graves. Nunca indicar medicamentos salvo naloxona para opioides y aspirina masticada en dolor de pecho (práctica estándar), ambos con la indicación de avisar al 131.
- `datos/actualidad.js`: solo entradas verificadas en la fuente enlazada, con fecha y fuente. Si una cifra no está en la fuente, no se pone. Las columnas de opinión se marcan como "Análisis".
- Modo calma (crisis de paranoia/psicosis): nunca discutir las ideas de la persona ni decir "no es real"; acompañar, bajar estímulos, no tomar nada más, dormir, y 131 ante riesgo. Mantener ese tono en cualquier cambio.
- `datos/historia.js`: la historia de Mati, ficción que se abre de a un capítulo por día del calendario, aunque no se abra la app; los que se juntan se leen de a uno con "Leer el siguiente" (decisión del dueño, octubre 2026). Nunca describir cómo se consume ni glorificarlo; las recaídas se cuentan sin culpa y sin borrar lo avanzado; cada capítulo termina con una pregunta que invite a volver mañana, sin suspenso angustiante.
- Foto de una sustancia (futuro, diseño en README.md, "Foto de lo que me ofrecieron"): una foto no identifica una sustancia, así que nunca decir "es X", "es seguro" ni "es puro"; solo "podría ser", elegido entre las fichas de `datos/ofrecieron.js`, con el aviso de que sin análisis no se puede saber. La foto se limpia en el teléfono (sin ubicación ni datos ocultos), no se guarda en ningún lado y el servidor la descarta apenas responde.
- Teléfonos de ayuda en Chile que la app muestra: SENDA 1412, emergencias 131, Salud Responde 600 360 7777, línea de prevención del suicidio *4141 (Minsal, gratis, 24 horas, verificada en minsal.cl). En "Después de una discusión", ante violencia: Carabineros 133, Fono Familia 149 (violencia intrafamiliar) y 1455 (orientación por violencia contra las mujeres), verificados en ChileAtiende.
- "Después de una discusión" (temas de familia o pareja): sin culpar a la persona ni a su familia, sin decirle qué sentir; primero el cuerpo, no decidir nada en caliente, y la seguridad antes que todo si hubo violencia.

## Comandos útiles
- Pruebas de cálculos: `node tests/pruebas.js` (correrlas después de cada cambio en js/calculos.js)
- Prueba en navegador: `node tests/navegador.js` (necesita `npm i --no-save playwright`; GitHub la corre sola en cada push)
- Construir la versión de un archivo: `node scripts/construir.js`
- Abrir: `index.html` en el navegador.
