/* Prueba en navegador: abre la app, toca lo esencial y falla si hay un error de JavaScript.
   Se corre con:  node tests/navegador.js   (necesita Playwright: npm i --no-save playwright)
   En GitHub Actions se corre sola en cada versión (.github/workflows/pruebas.yml). */
const { chromium } = require("playwright");
const path = require("path");
(async () => {
  const errores = [];
  const navegador = await chromium.launch();
  const pagina = await navegador.newPage({ viewport: { width: 400, height: 860 }, locale: "es-CL" });
  pagina.on("pageerror", e => errores.push("Error de página: " + e.message));
  pagina.on("console", m => { if (m.type() === "error" && !/font|googleapis|net::/i.test(m.text())) errores.push("Consola: " + m.text()); });
  const url = "file://" + path.resolve(__dirname, "..", "index.html");
  await pagina.goto(url);
  /* 1. Primera vez: bienvenida visible */
  if (!(await pagina.isVisible("#welcome"))) errores.push("La bienvenida no aparece la primera vez");
  await pagina.selectOption("#welcomeSust", "cocaina");
  /* El Día 0 de ejemplo es siempre 20 días atrás: con una fecha fija, la prueba cambiaba sola al cumplirse un hito o pasar los 90 días */
  const dia0 = new Date(); dia0.setDate(dia0.getDate() - 20);
  await pagina.fill("#welcomeDay0", dia0.toLocaleDateString("sv-SE"));
  /* 1-. Sin confirmar la edad no se puede empezar */
  await pagina.click("#welcomeGo"); await pagina.waitForTimeout(100);
  if (!(await pagina.isVisible("#welcome"))) errores.push("Se pudo empezar sin confirmar que es mayor de 18");
  await pagina.check("#welcomeEdad");
  await pagina.click("#welcomeGo");
  await pagina.waitForTimeout(200);
  if (await pagina.isVisible("#welcome")) errores.push("La bienvenida sigue visible tras marcar el Día 0");
  /* 1-a. Vista simple: al abrir, lo esencial se ve y lo demás está plegado (js/simple.js) */
  for (const id of ["openCrave", "openRespira", "pledgeBtn", "days"]) if (!(await pagina.isVisible("#" + id))) errores.push("Vista simple: no se ve #" + id);
  for (const id of ["buenaDia", "historiaCard", "aprendiCard", "checkinForm"]) if (await pagina.isVisible("#" + id)) errores.push("Vista simple: #" + id + " debería estar plegado");
  for (const t of ["hoy", "noche", "saber", "registro", "ayuda"]) {
    await pagina.click(`[data-tab="${t}"]`);
    const sueltas = await pagina.evaluate(() => [...document.querySelectorAll(".screen.active > .card")].filter(c => c.offsetParent && c.id !== "tour").length);
    if (sueltas > 3) errores.push(`Vista simple: ${t} muestra ${sueltas} tarjetas abiertas (máximo 3)`);
  }
  if (!(await pagina.isVisible('#s-ayuda a[href="tel:1412"]')) || !(await pagina.isVisible('#s-ayuda a[href="tel:131"]')) || !(await pagina.isVisible("#openCalma"))) errores.push("Vista simple: en Ayuda faltan a la vista los teléfonos o el Modo calma");
  /* Un enlace a una tarjeta plegada la abre */
  await pagina.evaluate(() => window.irHasta(document.getElementById("limitesCard"), {}));
  await pagina.click('[data-tab="saber"]');
  if (!(await pagina.isVisible("#limitesCard"))) errores.push("Vista simple: ir a una tarjeta plegada no la abre");
  await pagina.click('[data-tab="hoy"]');
  /* Para lo que sigue, se abren todas las líneas: así cada prueba puede tocar su tarjeta */
  const abrirTodo = () => pagina.evaluate(() => document.querySelectorAll("details.grupo, details.tema").forEach(d => { d.open = true; }));
  await abrirTodo();
  /* 1a-. Diseño (DESIGN.md): a 360 px nada se sale hacia el lado y lo que se toca mide 48 px. Las pastillas (.chip) se ven de 40 y responden en 48 */
  await pagina.setViewportSize({ width: 360, height: 780 });
  for (const t of ["hoy", "noche", "saber", "registro", "ayuda"]) {
    await pagina.click(`[data-tab="${t}"]`);
    const r = await pagina.evaluate(() => {
      const chicos = [...document.querySelectorAll(".screen.active button, .screen.active select, .screen.active summary, .screen.active a.boton, .screen.active a.llamar")].filter(e => {
        /* offsetWidth y offsetHeight dan la medida real aunque la tarjeta todavía esté creciendo por su animación (como la de un hito) */
        const c = { width: e.offsetWidth, height: e.offsetHeight }, minimo = e.classList.contains("chip") ? 40 : 48;
        return e.checkVisibility() && c.width && (c.height < minimo - .5 || c.width < (e.matches(".chip,.logo-boton") ? 40 : 48) - .5) && !e.classList.contains("logo-boton");
      }).map(e => (e.id || e.className || e.tagName) + " «" + e.textContent.trim().slice(0, 25) + "»");
      return { chicos: [...new Set(chicos)].slice(0, 8), sobra: document.documentElement.scrollWidth - innerWidth };
    });
    if (r.chicos.length) errores.push(`Diseño: en ${t} hay cosas muy pequeñas para tocar: ${r.chicos.join(", ")}`);
    if (r.sobra > 0) errores.push(`Diseño: ${t} se sale ${r.sobra} px hacia el lado`);
  }
  await pagina.setViewportSize({ width: 400, height: 860 });
  await pagina.click('[data-tab="hoy"]');
  /* 1a+. El cactus de Hoy: está, responde al tocarlo y cambia de flor si cambian los días sin cerrar la app */
  if (!(await pagina.isVisible("#heroCactus svg"))) errores.push("El cactus no aparece en la tarjeta de los días");
  await pagina.click("#heroCactus"); await pagina.waitForTimeout(100);
  if (!(await pagina.evaluate(() => document.querySelector(".toast").classList.contains("show")))) errores.push("Al tocar el cactus no dice nada");
  if ((await pagina.evaluate(() => new Set([...document.querySelectorAll("[id]")].map(e => e.id)).size - document.querySelectorAll("[id]").length)) !== 0) errores.push("Hay id repetidos en la página");
  if (await pagina.evaluate(() => { const d = +document.getElementById("days").textContent; return (d >= 90 ? "3" : d >= 30 ? "2" : d >= 7 ? "1" : undefined) !== document.getElementById("heroCactus").dataset.flor; })) errores.push("La flor del cactus no corresponde a los días");
  if (await pagina.evaluate(() => [...document.querySelectorAll("use[href^='#ic-']")].some(u => !document.querySelector(u.getAttribute("href"))))) errores.push("Falta un ícono en index.html");
  /* 1a++. Barra de arriba: escondida al inicio, aparece al bajar y abre el Modo ganas */
  if (await pagina.isVisible("#barraGanas")) errores.push("La barra de arriba se ve sin haber bajado");
  await pagina.evaluate(() => window.scrollTo(0, 400)); await pagina.waitForTimeout(500);
  if (!(await pagina.isVisible("#barraGanas"))) errores.push("La barra de arriba no aparece al bajar");
  else { await pagina.click("#barraGanas"); if (!(await pagina.isVisible("#crave"))) errores.push("Tengo ganas, en la barra de arriba, no abre el Modo ganas"); await pagina.click("#closeCrave"); }
  await pagina.evaluate(() => window.scrollTo(0, 0)); await pagina.waitForTimeout(400);
  /* 1a. Las novedades no interrumpen en Hoy: viven plegadas en Ayuda > Acerca de, como historial de cambios */
  if (await pagina.evaluate(() => !!document.getElementById("novedades"))) errores.push("La tarjeta Qué hay de nuevo volvió a Hoy");
  if ((await pagina.evaluate(() => document.querySelectorAll("#historialCambios h3").length)) < 1) errores.push("El historial de cambios está vacío");
  /* 1b. Lo que viene: visible en los primeros días */
  if (!(await pagina.isVisible("#loQueViene"))) errores.push("La tarjeta Lo que viene no aparece");
  /* 1c. La historia: el primer día se abre el capítulo 1 */
  if (!(await pagina.isVisible("#historiaCard"))) errores.push("La tarjeta de la historia no aparece");
  else if (!/Capítulo 1 de/.test(await pagina.textContent("#historiaPill"))) errores.push("La historia no parte en el capítulo 1");
  /* 1d. Otras historias: todas disponibles desde el primer día (si su archivo se carga después de app.js, quedan vacías) */
  if ((await pagina.evaluate(() => document.querySelectorAll("#otrasLista > details").length)) < 1) errores.push("Otras historias está vacía");
  /* 1e. Lo que aprendí: se guarda, queda en la lista y aparece en el Modo ganas */
  await pagina.fill("#aprendiTexto", "Los domingos en la tarde son mi momento difícil");
  await pagina.click("#aprendiGuardar");
  if (!(await pagina.textContent("#aprendiLista")).includes("domingos en la tarde")) errores.push("Lo que aprendí no queda en la lista");
  if (!(await pagina.evaluate(() => JSON.parse(localStorage.getItem("cd.v1")).aprendizajes.length === 1))) errores.push("Lo que aprendí no se guarda en cd.v1");
  /* 1e1. Un día en calma: sin marcar nada no guarda; con algo marcado se guarda en cd.v1 y aparece en el Modo ganas */
  await pagina.click("#calmaGuardar");
  if (await pagina.evaluate(() => (JSON.parse(localStorage.getItem("cd.v1")).diasCalma || []).length !== 0)) errores.push("Un día en calma se guardó sin marcar nada");
  await pagina.click('[data-calma="descanse"]');
  await pagina.click('[data-calma="corazon"]');
  if ((await pagina.getAttribute('[data-calma="corazon"]', "aria-pressed")) !== "true") errores.push("Un día en calma no marca el botón elegido");
  await pagina.fill("#calmaTexto", "Me quedé en la cama viendo series");
  await pagina.click("#calmaGuardar");
  if (!/Guardado/.test(await pagina.textContent("#calmaMsg"))) errores.push("Un día en calma no dice que quedó guardado");
  if (!(await pagina.evaluate(() => { const d = JSON.parse(localStorage.getItem("cd.v1")).diasCalma; return d.length === 1 && d[0].cosas.join() === "descanse,corazon"; }))) errores.push("Un día en calma no se guarda bien en cd.v1");
  await pagina.click("#openCrave");
  if (!(await pagina.isVisible("#craveCalmaCard")) || !/descansé y corazón tranquilo/.test(await pagina.textContent("#craveCalma"))) errores.push("El Modo ganas no muestra el día en calma");
  /* 1e1b. Un paso a la vez: "Hecho" avanza, y al terminar se esconden los botones; al volver a abrir parte del primero */
  if (!/^1 de 6$/.test(await pagina.textContent("#pasoCuenta"))) errores.push("El Modo ganas no parte en el primer paso");
  await pagina.click("#pasoListo");
  if (!/^2 de 6$/.test(await pagina.textContent("#pasoCuenta"))) errores.push("Hecho no pasa al segundo paso");
  for (let i = 0; i < 5; i++) await pagina.click("#pasoSaltar");
  if (await pagina.isVisible("#pasoListo") || !/Hiciste un paso/.test(await pagina.textContent("#pasoTexto"))) errores.push("Los pasos no terminan bien");
  await pagina.click("#closeCrave"); await pagina.click("#openCrave");
  if (!/^1 de 6$/.test(await pagina.textContent("#pasoCuenta"))) errores.push("Al volver a abrir, los pasos no parten de cero");
  await pagina.click("#closeCrave");
  /* 1e2. Código de pastilla: nada se abre antes de "Sí, abrir" */
  await pagina.evaluate(() => { window.__abiertos = []; window.open = u => { window.__abiertos.push(u); return null; }; });
  await pagina.evaluate(() => { document.getElementById("pastillaCard").open = true; document.getElementById("pastillaCodigo").value = "M 367"; document.getElementById("pastillaBuscar").click(); });
  if ((await pagina.evaluate(() => window.__abiertos.length)) > 0) errores.push("El código de pastilla abrió el sitio sin pedir permiso");
  await pagina.evaluate(() => document.getElementById("pastillaAbrir").click());
  if (!(await pagina.evaluate(() => (window.__abiertos[0] || "").includes("drugs.com")))) errores.push("Sí, abrir no abre Drugs.com");
  /* 1f. Aprender a no recaer: las tres etapas en Saber */
  if ((await pagina.evaluate(() => document.querySelectorAll("#noRecaerEtapas > details").length)) !== 3) errores.push("Aprender a no recaer no muestra las tres etapas");
  /* 2. Botones principales */
  await pagina.click("#pledgeBtn");
  /* 2a. Reiniciar desde Hoy: dos toques dejan el Día 0 en hoy y el contador parte en 00 h */
  await pagina.click("#reiniciarHoy"); await pagina.click("#reiniciarHoy"); await pagina.waitForTimeout(1200);
  const vivo = await pagina.textContent("#liveTime");
  if (!/^00 h 00 min/.test(vivo)) errores.push("Tras reiniciar, el contador no parte desde cero: " + vivo);
  await pagina.click("#openCrave"); await pagina.waitForTimeout(200);
  if (!(await pagina.isVisible("#crave"))) errores.push("El Modo ganas no abre");
  /* Lectores de pantalla: el Modo ganas es una ventana y el foco pasa a su título */
  await pagina.waitForTimeout(50);
  if ((await pagina.evaluate(() => document.getElementById("crave").getAttribute("role") + "|" + document.activeElement.id)) !== "dialog|craveTitle") errores.push("El Modo ganas no se anuncia como ventana o no lleva el foco al título");
  if (!(await pagina.textContent("#craveAprendi")).includes("domingos en la tarde")) errores.push("El Modo ganas no muestra lo que aprendiste");
  /* El reloj del Modo ganas le pasa su avance al círculo (--calma), para que vaya del naranjo al azul */
  await pagina.waitForTimeout(1100);
  const calmaOla = Number(await pagina.evaluate(() => document.getElementById("crave").style.getPropertyValue("--calma")));
  if (!(calmaOla > 0 && calmaOla < 0.05)) errores.push("El círculo del Modo ganas no sigue al reloj: " + calmaOla);
  await pagina.click("#closeCrave");
  /* 3. Las cuatro pestañas */
  for (const t of ["noche", "saber", "registro", "ayuda", "hoy"]) { await pagina.click(`[data-tab="${t}"]`); await pagina.waitForTimeout(100); }
  /* 4. Registro: anotar ganas y check-in */
  await pagina.click('[data-tab="registro"]'); await pagina.click("#addCrave");
  await pagina.click('[data-tab="hoy"]'); await pagina.click("#saveCheckin");
  /* 5. Saber: buscador y guía */
  await pagina.click('[data-tab="saber"]'); await pagina.fill("#buscar", "infarto"); await pagina.waitForTimeout(150);
  const n = await pagina.evaluate(() => document.querySelectorAll("#buscarOut .res").length);
  if (n < 1) errores.push("El buscador no encuentra 'infarto'");
  const fichas = await pagina.evaluate(() => document.querySelectorAll("#sustList .sust").length);
  if (fichas < 11) errores.push("Faltan fichas de sustancias: " + fichas);
  /* 5b. Noche: atajos */
  await pagina.click('[data-tab="noche"]'); await pagina.click("#nocheCalma"); await pagina.waitForTimeout(200);
  if (!(await pagina.isVisible("#calma"))) errores.push("El Modo calma no abre desde Noche");
  await pagina.click("#closeCalma");
  /* 5b-1. Solo quiero dormir: abre desde Noche, va de a un paso, no anota nada, y el Modo calma se abre encima y vuelve aquí */
  const antesDormir = await pagina.evaluate(() => JSON.parse(localStorage.getItem("cd.v1")).events.length);
  await pagina.click("#openDormir"); await pagina.waitForTimeout(150);
  if (!(await pagina.isVisible("#dormir"))) errores.push("Solo quiero dormir no abre desde Noche");
  if (!(await pagina.isVisible('#dormirAlarma a[href="tel:131"]')) || !(await pagina.isVisible('#dormirAlarma a[href="tel:*4141"]'))) errores.push("Solo quiero dormir no muestra cómo llamar al 131 y al *4141");
  const paso1 = await pagina.textContent("#dormirTexto");
  await pagina.click("#dormirOtro");
  if ((await pagina.textContent("#dormirTexto")) === paso1) errores.push("Solo quiero dormir no cambia de paso con Ahora no, otro");
  for (let i = 0; i < 5; i++) await pagina.click("#dormirHecho");
  if (await pagina.isVisible("#dormirHecho") || !/cerrar los ojos/.test(await pagina.textContent("#dormirTexto"))) errores.push("Solo quiero dormir no llega al final: un paso saltado debe volver una sola vez");
  if ((await pagina.evaluate(() => JSON.parse(localStorage.getItem("cd.v1")).events.length)) !== antesDormir) errores.push("Solo quiero dormir anotó algo en el historial");
  await pagina.click("#dormirMiedo"); await pagina.waitForTimeout(150);
  await pagina.click("#closeCalma");
  if (!(await pagina.isVisible("#dormir")) || (await pagina.evaluate(() => document.body.style.overflow)) !== "hidden") errores.push("Al salir del Modo calma no se vuelve a Solo quiero dormir");
  await pagina.click("#dormirCerrar");
  if (await pagina.isVisible("#dormir") || (await pagina.evaluate(() => document.body.style.overflow)) !== "") errores.push("Solo quiero dormir no se cierra");
  /* 5c. Escuchar: hay botones de parlante si el navegador tiene voz */
  const conVoz = await pagina.evaluate(() => "speechSynthesis" in window);
  if (conVoz) { const nb = await pagina.evaluate(() => document.querySelectorAll(".leer").length); if (nb < 5) errores.push("Faltan botones de Escuchar: " + nb); }
  /* 5d. Al salir de una pantalla completa, la voz deja de leer (js/escuchar.js) */
  if (conVoz) {
    await pagina.click('[data-tab="hoy"]'); await pagina.click("#openCrave"); await pagina.click("#pasoCard > .leer");
    await pagina.click("#closeCrave"); await pagina.waitForTimeout(100);
    if ((await pagina.getAttribute("#pasoCard > .leer", "aria-label")) !== "Escuchar esta parte") errores.push("La voz sigue leyendo después de salir del Modo ganas");
  }
  /* 6. Sin scroll horizontal en celular */
  const ancho = await pagina.evaluate(() => document.documentElement.scrollWidth);
  if (ancho > 400) errores.push("La página se desborda a lo ancho: " + ancho + "px");
  /* 6-. Respiración 4-7-8: se abre desde Hoy, corre y se detiene al salir */
  await pagina.click('[data-tab="hoy"]'); await pagina.click("#openRespira"); await pagina.waitForTimeout(150);
  if (!(await pagina.isVisible("#respira"))) errores.push("La respiración 4-7-8 no abre");
  await pagina.click("#respiraEmpezar"); await pagina.waitForTimeout(500);
  if ((await pagina.textContent("#respiraFase")) !== "Inhala") errores.push("La respiración no empieza inhalando");
  /* Cortar la tos: al elegirlo, parte tragando; después se vuelve al 4-7-8 para no cambiar lo que viene */
  await pagina.selectOption("#respiraEjercicio","tos"); await pagina.waitForTimeout(500);
  if ((await pagina.textContent("#respiraFase")) !== "Traga") errores.push("Cortar la tos no empieza tragando");
  if ((await pagina.textContent("#respiraPill")) !== "Cortar la tos") errores.push("El título no cambia a Cortar la tos");
  /* Los ejercicios de tos en pausa: Bajar los nervios parte diciendo la parte 1 y no deja elegir vueltas */
  await pagina.selectOption("#respiraEjercicio","nervios"); await pagina.waitForTimeout(500);
  if ((await pagina.textContent("#respiraFase")) !== "Respira 4 y 6") errores.push("Bajar los nervios no empieza en la parte 1");
  if (await pagina.isVisible("#respiraVueltas")) errores.push("Bajar los nervios no debería mostrar vueltas");
  await pagina.selectOption("#respiraEjercicio","hablar"); await pagina.waitForTimeout(500);
  if ((await pagina.textContent("#respiraFase")) !== "Un sorbo") errores.push("Antes de hablar no empieza con un sorbo");
  await pagina.selectOption("#respiraEjercicio","olfatea"); await pagina.waitForTimeout(500);
  if ((await pagina.textContent("#respiraFase")) !== "Olfatea") errores.push("Olfatea y sopla no empieza olfateando");
  if (!(await pagina.isVisible("#respiraVueltas"))) errores.push("Olfatea y sopla debería mostrar vueltas");
  await pagina.selectOption("#respiraEjercicio","478");
  await pagina.click("#respiraCerrar");
  if (await pagina.isVisible("#respira")) errores.push("La respiración no se cierra");
  /* 6-a00. Después de una discusión: se abre desde Hoy, al elegir lo que se siente responde, y queda en el historial con su nombre */
  await pagina.click("#openDiscusion"); await pagina.waitForTimeout(150);
  if (!(await pagina.isVisible("#discusion"))) errores.push("Después de una discusión no abre");
  if ((await pagina.evaluate(() => document.querySelectorAll("#discusionSentir [data-sentir]").length)) < 5) errores.push("Después de una discusión no muestra las emociones");
  await pagina.click('[data-sentir="rabia"]');
  if (!(await pagina.textContent("#discusionRespuesta")).trim()) errores.push("Después de una discusión no responde al elegir una emoción");
  const evDisc = await pagina.evaluate(() => JSON.parse(localStorage.getItem("cd.v1")).events[0]);
  if (!evDisc || evDisc.type !== "discusion" || !/rabia/.test(evDisc.did || "")) errores.push("Después de una discusión no queda anotada con la emoción");
  const telsDisc = await pagina.evaluate(() => [...document.querySelectorAll("#discusion a.llamar")].map(a => a.getAttribute("href")));
  for (const t of ["tel:133", "tel:149", "tel:1455", "tel:1412"]) if (!telsDisc.includes(t)) errores.push("Después de una discusión no tiene el botón Llamar para " + t);
  await pagina.click("#discusionCerrar");
  if (await pagina.isVisible("#discusion")) errores.push("Después de una discusión no se cierra");
  if (!(await pagina.evaluate(() => document.getElementById("log").textContent.includes("después de una discusión")))) errores.push("El historial no nombra Después de una discusión");
  if (!(await pagina.evaluate(() => [...document.querySelectorAll("#cTrig option")].some(o => o.textContent === "Tema familiar")))) errores.push("Falta el gatillante Tema familiar");
  /* 6-a01. Frases para poner límites: están en Saber y dentro de Después de una discusión */
  const nLim = await pagina.evaluate(() => [...document.querySelectorAll(".limites-lista")].map(el => el.querySelectorAll("details").length));
  if (nLim.length !== 2 || nLim.some(n => n < 5)) errores.push("Faltan las frases para poner límites: " + nLim.join(","));
  /* 6-a02. Una carta que no se envía: el borrador se guarda solo, Guardar la pasa a la lista, Soltarla borra sin guardar */
  await pagina.click('[data-tab="registro"]');
  await pagina.fill("#cartaPara", "a alguien"); await pagina.fill("#cartaTexto", "Lo que no te dije.");
  if ((await pagina.evaluate(() => JSON.parse(localStorage.getItem("cd.v1")).cartaBorrador.texto)) !== "Lo que no te dije.") errores.push("La carta no guarda el borrador mientras se escribe");
  await pagina.click("#cartaGuardar");
  const cartas = await pagina.evaluate(() => JSON.parse(localStorage.getItem("cd.v1")).cartas);
  if (!cartas || cartas.length !== 1 || cartas[0].texto !== "Lo que no te dije.") errores.push("Guardar no guarda la carta");
  if (!(await pagina.isVisible("#cartasGuardadas"))) errores.push("La carta guardada no aparece en la lista");
  await pagina.fill("#cartaTexto", "Esta la suelto."); await pagina.click("#cartaSoltar");
  if ((await pagina.evaluate(() => JSON.parse(localStorage.getItem("cd.v1")).cartas.length)) !== 1 || (await pagina.inputValue("#cartaTexto")) !== "") errores.push("Soltarla no borra la carta sin guardarla");
  await pagina.click('[data-tab="hoy"]');
  /* 6-a03. La búsqueda de Saber encuentra lo nuevo (límites, herramientas) y "Abrir" abre la herramienta */
  await pagina.click('[data-tab="saber"]');
  await pagina.fill("#buscar", "familia"); await pagina.waitForTimeout(100);
  if (!(await pagina.evaluate(() => [...document.querySelectorAll("#buscarOut .pill")].some(p => p.textContent === "Poner límites")))) errores.push("Buscar familia no encuentra las frases para poner límites");
  await pagina.fill("#buscar", "rato contigo"); await pagina.waitForTimeout(100);
  await pagina.click('#buscarOut [data-abrir="openRato"]'); await pagina.waitForTimeout(150);
  if (!(await pagina.isVisible("#rato"))) errores.push("Abrir desde la búsqueda no abre Un rato contigo");
  await pagina.click("#ratoCerrar");
  /* Lo nuevo sobre vergüenza y conductas bajo efecto se encuentra en la búsqueda */
  await pagina.fill("#buscar", "sobrio no haría"); await pagina.waitForTimeout(100);
  if (!(await pagina.evaluate(() => document.getElementById("buscarOut").textContent.includes("Por qué hice cosas que sobrio no haría")))) errores.push("La búsqueda no encuentra Por qué hice cosas que sobrio no haría");
  await pagina.fill("#buscar", "");
  await pagina.click('[data-tab="hoy"]');
  /* 6-a0. Hora de salida: sin hora no hay tarjeta; al poner la hora de ahora (todos los días) aparece, y lo escrito se guarda */
  if (await pagina.isVisible("#salidaCard")) errores.push("La tarjeta de la hora de salida aparece sin hora configurada");
  await pagina.evaluate(() => document.querySelectorAll("#salidaDias input").forEach(i => { if (!i.checked) i.click(); }));
  const ahoraHHMM = await pagina.evaluate(() => { const d = new Date(); return String(d.getHours()).padStart(2, "0") + ":" + String(d.getMinutes()).padStart(2, "0"); });
  await pagina.evaluate(h => { const i = document.getElementById("salidaHora"); i.value = h; i.dispatchEvent(new Event("change")); }, ahoraHHMM);
  if (!(await pagina.isVisible("#salidaCard"))) errores.push("La tarjeta de la hora de salida no aparece a la hora configurada");
  if (!/^Guardado: .* a las /.test(await pagina.textContent("#salidaResumen"))) errores.push("La hora de salida no muestra que quedó guardada con sus días");
  await pagina.fill("#salidaVuelta", "En metro, directo");
  if ((await pagina.evaluate(() => JSON.parse(localStorage.getItem("cd.v1")).salidaPlan.vuelta)) !== "En metro, directo") errores.push("La respuesta de la hora de salida no se guarda");
  await pagina.evaluate(() => document.getElementById("salidaQuitar").click());
  if (await pagina.isVisible("#salidaCard")) errores.push("La tarjeta de la hora de salida no se va al quitar la hora");
  /* 6-a05. Mi plan de viernes: el jueves aparece para armarlo (lo escrito se guarda); el viernes en la noche lo muestra como lista */
  const fijarFecha = async (...f) => { await pagina.evaluate(f => { const R = window.__DateReal || Date; window.__DateReal = R; const fijo = new R(...f).getTime(); class F extends R { constructor(...a) { super(...(a.length ? a : [fijo])); } static now() { return fijo; } } window.Date = F; document.dispatchEvent(new Event("visibilitychange")); }, f); await pagina.waitForTimeout(150); };
  await fijarFecha(2026, 9, 15, 9, 0);
  if (!(await pagina.isVisible("#planViernesCard"))) errores.push("El plan de viernes no aparece el jueves");
  else {
    await pagina.fill("#pvHacer", "Ver una serie en la cama");
    if ((await pagina.evaluate(() => JSON.parse(localStorage.getItem("cd.v1")).planViernes.hacer)) !== "Ver una serie en la cama") errores.push("El plan de viernes no se guarda");
  }
  await fijarFecha(2026, 9, 16, 20, 0);
  if (!(await pagina.isVisible("#planViernesCard"))) errores.push("El plan de viernes no aparece el viernes en la noche");
  else if (!/Ver una serie/.test(await pagina.textContent("#pvLista")) || await pagina.isVisible("#pvEditor")) errores.push("El viernes en la noche el plan no se muestra como lista");
  await fijarFecha(2026, 9, 13, 20, 0);
  if (await pagina.isVisible("#planViernesCard")) errores.push("El plan de viernes aparece un martes");
  await pagina.evaluate(() => { window.Date = window.__DateReal; document.dispatchEvent(new Event("visibilitychange")); });
  /* 6-a1. ¿Cómo te fue el viernes?: aparece un sábado en la mañana y responde sin reiniciar el Día 0 */
  const dia0Antes = await pagina.evaluate(() => JSON.parse(localStorage.getItem("cd.v1")).day0);
  await pagina.evaluate(() => { const R = Date; window.__DateReal = R; const fijo = new R(2026, 9, 17, 9, 0).getTime(); class F extends R { constructor(...a) { super(...(a.length ? a : [fijo])); } static now() { return fijo; } } window.Date = F; document.dispatchEvent(new Event("visibilitychange")); });
  await pagina.waitForTimeout(150);
  if (!(await pagina.isVisible("#viernesCard"))) errores.push("La pregunta del sábado no aparece un sábado en la mañana");
  else {
    await pagina.click('[data-viernes="consumi"]');
    if (!/no borra/.test(await pagina.textContent("#viernesRespuesta"))) errores.push("La pregunta del sábado no responde sin culpa");
    if ((await pagina.evaluate(() => JSON.parse(localStorage.getItem("cd.v1")).day0)) !== dia0Antes) errores.push("Responder Consumí reinició el Día 0 solo");
  }
  await pagina.evaluate(() => { window.Date = window.__DateReal; document.dispatchEvent(new Event("visibilitychange")); });
  /* 6-a. Un rato contigo: se abre desde Hoy con 3 minutos, corre, al terminar pregunta cómo estuvo, y se cierra */
  await pagina.click("#openRato"); await pagina.waitForTimeout(150);
  if (!(await pagina.isVisible("#rato"))) errores.push("Un rato contigo no abre");
  if ((await pagina.textContent("#ratoReloj")) !== "3:00") errores.push("Un rato contigo no empieza con 3 minutos");
  await pagina.click("#ratoEmpezar"); await pagina.waitForTimeout(1300);
  if (!/^2:5\d$/.test(await pagina.textContent("#ratoReloj"))) errores.push("El reloj de Un rato contigo no corre: " + (await pagina.textContent("#ratoReloj")));
  if (!(await pagina.textContent("#ratoFrase")).trim()) errores.push("Un rato contigo no muestra su frase");
  /* Se adelanta el reloj para no esperar 3 minutos: al llegar a cero aparece la pregunta */
  await pagina.evaluate(() => { const r = Date.now; window.__ahoraReal = r; Date.now = () => r() + 4 * 60 * 1000; });
  await pagina.waitForTimeout(700);
  if (!(await pagina.isVisible("#ratoComo"))) errores.push("Al terminar Un rato contigo no pregunta cómo estuvo");
  await pagina.click('[data-rato-como="normal"]');
  if (!(await pagina.textContent("#ratoRespuesta")).trim()) errores.push("Un rato contigo no responde a cómo estuvo");
  await pagina.evaluate(() => { Date.now = window.__ahoraReal; });
  await pagina.click("#ratoCerrar");
  if (await pagina.isVisible("#rato")) errores.push("Un rato contigo no se cierra");
  /* 6-b. El salchicha que pasea y el que visita tienen sus estilos (flotan sobre la pantalla) */
  const estilosSalchicha = await pagina.evaluate(() => {
    const r = []; for (const c of ["paseo", "compa"]) { const d = document.createElement("div"); d.className = c; document.body.appendChild(d); r.push(getComputedStyle(d).position); d.remove(); } return r;
  });
  if (estilosSalchicha.some(p => p !== "fixed")) errores.push("Faltan los estilos del paseo o del compañero: " + estilosSalchicha);
  /* 6-c. Al tocar al salchicha no aparece el recuadro del teléfono */
  const resaltado = await pagina.evaluate(() => { const d = document.createElement("div"); d.className = "paseo"; document.body.appendChild(d); const c = getComputedStyle(d).webkitTapHighlightColor; d.remove(); return c; });
  if (resaltado !== "rgba(0, 0, 0, 0)") errores.push("El salchicha vuelve a mostrar el recuadro al tocarlo: " + resaltado);
  /* 6-c1. Al tocar el logo se abre "¿Por qué abraza al cactus?", y al tocarlo otra vez se cierra */
  await pagina.click('[data-tab="hoy"]'); await pagina.click("#porQue");
  if (!(await pagina.isVisible("#porQueCard"))) errores.push("Tocar el logo no abre ¿Por qué abraza al cactus?");
  await pagina.click("#porQue");
  if (await pagina.isVisible("#porQueCard")) errores.push("Tocar el logo otra vez no cierra la explicación");
  /* 6-c2. Las sorpresas del salchicha: corre y se va solo; en yoga aparece el globo "Perro boca abajo"; cada toque suelta un corazón */
  await pagina.click('[data-tab="hoy"]');
  if (!(await pagina.evaluate(() => window.paseoSalchicha("corre")))) errores.push("El salchicha no sale corriendo");
  await pagina.waitForTimeout(3200);
  if (await pagina.evaluate(() => !!document.querySelector(".paseo"))) errores.push("El salchicha que corre no se va solo");
  await pagina.evaluate(() => window.paseoSalchicha("yoga")); await pagina.waitForTimeout(300);
  if (!/Perro boca abajo/.test(await pagina.evaluate(() => (document.querySelector(".paseo.yoga .yoga-globo") || {}).textContent || ""))) errores.push("Falta el salchicha haciendo yoga");
  /* Los tres toques van seguidos dentro de la página: el salchicha se va solo a los 7 segundos, y en un computador lento la prueba llegaba tarde */
  await pagina.evaluate(() => { const s = document.querySelector(".paseo.yoga"); for (let i = 0; s && i < 3; i++) s.click(); });
  if ((await pagina.evaluate(() => document.querySelectorAll(".paseo-corazon").length)) < 3) errores.push("Tocar varias veces al salchicha no suelta varios corazones");
  await pagina.waitForFunction(() => !document.querySelector(".paseo"), null, { timeout: 12000 });
  /* 6-d. El Modo calma y la respiración son azules, y la barra del sistema toma ese color mientras están abiertos */
  await pagina.click('[data-tab="noche"]'); await pagina.click("#nocheCalma"); await pagina.waitForTimeout(200);
  const calma = await pagina.evaluate(() => ({ bg: getComputedStyle(document.getElementById("calma")).getPropertyValue("--bg").trim(), barra: document.querySelector('meta[name="theme-color"]').content }));
  if (!/^#[0-9a-f]{6}$/i.test(calma.bg) || parseInt(calma.bg.slice(5, 7), 16) <= parseInt(calma.bg.slice(1, 3), 16)) errores.push("El Modo calma ya no es azul: " + calma.bg);
  if (calma.barra !== calma.bg) errores.push("La barra del sistema no toma el color del Modo calma: " + calma.barra);
  await pagina.click("#closeCalma"); await pagina.waitForTimeout(100);
  if ((await pagina.evaluate(() => document.querySelector('meta[name="theme-color"]').content)) === calma.bg) errores.push("La barra del sistema sigue azul después de cerrar el Modo calma");
  /* 6a. Para quien acompaña: la tarjeta está en Ayuda con sus cuatro partes */
  const partes = await pagina.evaluate(() => document.querySelectorAll("#acompanarCard details").length);
  if (partes !== 4) errores.push("La tarjeta Si acompañas a alguien no tiene sus 4 partes: " + partes);
  /* 6b. Teléfonos de ayuda: cada uno tiene su botón Llamar (131 emergencias, 1412 SENDA, Salud Responde) */
  const tels = await pagina.evaluate(() => [...document.querySelectorAll("a.llamar")].map(a => a.getAttribute("href")));
  for (const t of ["tel:131", "tel:1412", "tel:6003607777", "tel:*4141"]) if (!tels.includes(t)) errores.push("Falta el botón Llamar para " + t);
  /* 6c. Una recaída no borra lo avanzado: el Día 0 vuelve a hoy, pero los días limpios anteriores siguen contando */
  await pagina.evaluate(() => { const d = new Date(); d.setDate(d.getDate() - 10); const s = JSON.parse(localStorage.getItem("cd.v1")); s.day0 = d.toISOString().slice(0, 10); s.events = []; localStorage.setItem("cd.v1", JSON.stringify(s)); });
  await pagina.reload(); await pagina.waitForTimeout(300);
  await pagina.click("#reiniciarHoy"); await pagina.click("#reiniciarHoy"); await pagina.waitForTimeout(300);
  if (!(await pagina.isVisible("#volver"))) errores.push("Tras una recaída no aparece Volver a empezar");
  const total = Number(await pagina.textContent("#volverTotal"));
  if (!(total >= 9)) errores.push("La recaída borró los días limpios anteriores: " + total);
  /* 6c0. Volver a empezar: la pantalla baja hasta la tarjeta, muestra un cuidado a la vez y lo marcado se guarda en la lista completa */
  await pagina.waitForTimeout(1200);
  const arribaVolver = await pagina.evaluate(() => document.getElementById("volver").getBoundingClientRect().top);
  if (arribaVolver < 0 || arribaVolver > 200) errores.push("Al reiniciar el Día 0, la pantalla no baja hasta Volver a empezar: " + Math.round(arribaVolver));
  if (await pagina.isVisible("#volverList")) errores.push("La lista completa de cuidados debería partir plegada");
  const primero = await pagina.textContent("#volverTexto");
  await pagina.click("#volverOtro");
  const segundo = await pagina.textContent("#volverTexto");
  if (primero === segundo) errores.push("\"Ahora no, otro\" no cambia el cuidado");
  await pagina.click("#volverHecho");
  if (!/^1 de 8/.test(await pagina.textContent("#volverCount")) || (await pagina.textContent("#volverTexto")) === segundo) errores.push("\"Hecho\" no marca el cuidado ni pasa al siguiente");
  if ((await pagina.evaluate(() => JSON.parse(localStorage.getItem("cd.v1")).volverOk.length)) !== 1) errores.push("El cuidado marcado no quedó guardado");
  if (!(await pagina.isVisible('#volver a[href="tel:131"]'))) errores.push("En Volver a empezar falta el 131 a la vista");
  for (let i = 0; i < 7; i++) await pagina.click("#volverHecho");
  if (await pagina.isVisible("#volverHecho") || !/Listo/.test(await pagina.textContent("#volverCount"))) errores.push("Con todos los cuidados hechos, la tarjeta no dice Listo");
  /* 6c00. El 0 no va solo: la tarjeta principal dice cuántos de los últimos 30 días fueron sin consumir y marca los hitos ya logrados */
  if (!(await pagina.isVisible("#sigueContando")) || !(Number(await pagina.textContent("#sigueContando b")) >= 9)) errores.push("Tras una recaída, la tarjeta principal no muestra lo que sigue contando");
  if (!(await pagina.evaluate(() => document.querySelectorAll("#hitoRow .antes").length >= 2))) errores.push("Los hitos de la racha anterior no quedan marcados");
  if (await pagina.evaluate(() => getComputedStyle(document.getElementById("guirnalda")).display !== "none")) errores.push("Tras una recaída siguen los adornos de las fiestas");
  /* 6c-. El cactus de la portada tampoco se achica con la recaída: crece desde el primer Día 0, no desde el último */
  await pagina.reload(); await pagina.waitForTimeout(300);
  const tamano = await pagina.evaluate(() => { const m = (document.getElementById("cactusCrece").getAttribute("transform") || "").match(/scale\(([\d.]+)\)/); return m ? Number(m[1]) : 0; });
  if (!(tamano > 0.62)) errores.push("Tras una recaída el cactus volvió a ser chiquito: " + tamano);
  /* 6d. Superar una ola suma una al contador y el perrito celebra */
  await pagina.click("#openCrave"); await pagina.click("#craveWon"); await pagina.click('[data-ayudo="esperar"]'); await pagina.waitForTimeout(200);
  if (!(await pagina.isVisible("#craveCelebra"))) errores.push("Al superar una ola no aparece la celebración");
  await pagina.click("#craveCelebraOk");
  /* 6e. De madrugada, Noche invita a dormir (el reloj del navegador se pone a las 2:30) */
  const madrugada = await navegador.newPage({ viewport: { width: 400, height: 860 }, locale: "es-CL" });
  madrugada.on("pageerror", e => errores.push("Error de página (madrugada): " + e.message));
  await madrugada.clock.setFixedTime(new Date(2026, 9, 17, 2, 30));
  await madrugada.goto(url); await madrugada.waitForTimeout(300);
  await madrugada.click('[data-tab="noche"]');
  if (!(await madrugada.isVisible("#nocheDormir"))) errores.push("De madrugada, Noche no invita a dormir");
  await madrugada.close();
  await pagina.click('[data-tab="noche"]');
  if (await pagina.isVisible("#nocheDormir") && !(new Date().getHours() < 6)) errores.push("La invitación a dormir aparece de día");
  /* 7. Atajo "Tengo ganas" del ícono: abre el Modo ganas, pero con PIN nunca se salta el bloqueo */
  await pagina.goto(url + "?ir=ganas"); await pagina.waitForTimeout(300);
  if (!(await pagina.isVisible("#crave"))) errores.push("El atajo Tengo ganas no abre el Modo ganas");
  await pagina.evaluate(() => { const s = JSON.parse(localStorage.getItem("cd.v1")); s.pin = "1234"; localStorage.setItem("cd.v1", JSON.stringify(s)); });
  await pagina.goto(url + "?ir=ganas"); await pagina.waitForTimeout(300);
  if (await pagina.isVisible("#crave")) errores.push("El atajo abrió el Modo ganas sin pedir el PIN");
  await pagina.fill("#lockPin", "1234"); await pagina.click("#lockGo"); await pagina.waitForTimeout(200);
  if (!(await pagina.isVisible("#crave"))) errores.push("Tras el PIN, el atajo no abre el Modo ganas");
  /* 8. La copia lleva el historial de Un rato contigo, y restaurarla lo devuelve a su lugar */
  await pagina.evaluate(() => localStorage.setItem("cd.rato", JSON.stringify({ historial: [{ fecha: "2026-10-17T12:00:00.000Z", minutos: 3, como: "normal" }] })));
  const [descarga] = await Promise.all([pagina.waitForEvent("download", { timeout: 5000 }).catch(() => null), pagina.evaluate(() => document.getElementById("guardarCopia").click())]);
  if (!descarga) errores.push("Guardar copia no descargó el archivo");
  else {
    const copia = JSON.parse(require("fs").readFileSync(await descarga.path(), "utf8"));
    if (!copia.datos.rato || copia.datos.rato.historial.length !== 1) errores.push("La copia no lleva el historial de Un rato contigo");
    await pagina.evaluate(() => localStorage.removeItem("cd.rato"));
    await pagina.evaluate(t => { document.getElementById("textoCopia").value = t; }, JSON.stringify(copia));
    await pagina.evaluate(() => document.getElementById("restaurarTexto").click());
    await Promise.all([pagina.waitForNavigation(), pagina.evaluate(() => document.querySelector("#copiaMsg button.primary").click())]);
    if (!(await pagina.evaluate(() => localStorage.getItem("cd.rato")))) errores.push("Restaurar la copia no devuelve el historial de Un rato contigo");
    if (await pagina.evaluate(() => "rato" in JSON.parse(localStorage.getItem("cd.v1")))) errores.push("El historial de Un rato contigo quedó mezclado con los datos de la app");
  }
  /* 9. Borrar todos mis datos borra todo lo de la app en este aparato (también Un rato contigo y el código de la nube) */
  await pagina.evaluate(() => { localStorage.setItem("cd.nube", JSON.stringify({ codigo: "X", ultimo: null })); localStorage.setItem("cd.rato", "{}"); localStorage.setItem("otra.app", "1"); });
  await pagina.evaluate(() => document.getElementById("wipeAll").click());
  await Promise.all([pagina.waitForNavigation(), pagina.evaluate(() => document.getElementById("wipeAll").click())]);
  const quedan = await pagina.evaluate(() => Object.keys(localStorage));
  for (const k of ["cd.nube", "cd.rato"]) if (quedan.includes(k)) errores.push("Borrar todos mis datos dejó " + k);
  if (!quedan.includes("otra.app")) errores.push("Borrar todos mis datos borró cosas que no son de la app");
  /* 10. Colores navideños: con el reloj del navegador fijo en Navidad, <html> lleva data-fiestas y se ve la guirnalda;
         del 26 de diciembre al 6 de enero es Año Nuevo, y fijo en julio no hay nada de eso y la paleta es la de siempre (css/estilos.css, js/app.js renderFiestas) */
  const conFecha = async (fecha, espera) => {
    const p = await navegador.newPage({ viewport: { width: 360, height: 780 }, locale: "es-CL" });
    await p.clock.setFixedTime(new Date(fecha));
    await p.goto(url);
    await p.selectOption("#welcomeSust", "cocaina"); await p.fill("#welcomeDay0", "2026-03-01"); await p.check("#welcomeEdad"); await p.click("#welcomeGo");
    await p.waitForTimeout(200);
    const fiestas = await p.evaluate(() => document.documentElement.getAttribute("data-fiestas"));
    const guirnalda = await p.isVisible("#guirnalda"), cuenta = await p.isVisible("#cuentaAno");
    if (fiestas !== espera) errores.push(`El ${fecha} data-fiestas es ${fiestas} y debería ser ${espera}`);
    if (guirnalda !== !!espera) errores.push(`El ${fecha} el adorno de temporada ${guirnalda ? "se ve" : "no se ve"}`);
    if (cuenta !== (espera === "ano-nuevo")) errores.push(`El ${fecha} la cuenta de Año Nuevo ${cuenta ? "se ve" : "no se ve"}`);
    await p.close();
  };
  await conFecha("2026-12-24T12:00:00", "navidad");
  await conFecha("2026-12-27T12:00:00", "ano-nuevo");
  await conFecha("2026-12-31T12:00:00", "ano-nuevo"); /* el 31 la cuenta es el reloj hasta la medianoche de Chile, y también se ve */
  await conFecha("2027-01-07T12:00:00", null);
  await conFecha("2026-07-15T12:00:00", null);
  await navegador.close();
  if (errores.length) { console.error("FALLÓ:\n  " + errores.join("\n  ")); process.exit(1); }
  console.log("OK: la app abre y lo esencial funciona.");
})();
