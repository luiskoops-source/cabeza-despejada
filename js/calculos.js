/* Cálculos puros de Cabeza Despejada.
   "Puro" significa: reciben datos, devuelven un resultado y no tocan la pantalla.
   Por eso se pueden probar solos con Node (ver tests/pruebas.js).
   Funciona en el navegador (window.Calculos) y en Node (module.exports). */
(function(raiz){
"use strict";

/* Convierte una fecha a texto AAAA-MM-DD en hora local.
   Se arma con año, mes y día locales. Antes se restaba la diferencia horaria y se usaba toISOString,
   pero la noche del cambio de hora de abril (Chile) daba el día anterior entre las 00:00 y las 00:59. */
function fechaTexto(d){
  const c=new Date(d), dos=n=>String(n).padStart(2,"0");
  return c.getFullYear()+"-"+dos(c.getMonth()+1)+"-"+dos(c.getDate());
}

/* El día (AAAA-MM-DD, hora local) de un registro guardado con su hora (ts, en formato ISO).
   Importante: cortar los primeros 10 caracteres de ts daba el día en hora universal, y en Chile
   todo lo anotado después de las 21:00 aprox. quedaba en el día siguiente. */
function diaDe(ts){ return fechaTexto(new Date(ts)); }

/* Días completos entre el Día 0 (texto AAAA-MM-DD) y hoy. Nunca negativo. */
function diasDesde(dia0, hoy){
  if(!dia0) return 0;
  const a=new Date(dia0+"T12:00:00");
  const b=hoy?new Date(hoy+"T12:00:00"):new Date(); b.setHours(12,0,0,0);
  return Math.max(0,Math.round((b-a)/86400000));
}

/* Días completos (de 24 horas) desde un momento exacto (inicio en formato ISO). Nunca negativo.
   Se usa cuando la persona dijo a qué hora fue su último consumo: si fue ayer a las 21:00,
   hoy a las 16:00 todavía es 0 días (19 horas), y a las 21:00 de hoy pasa a 1 día. */
function diasDesdeHora(inicio, ahora){
  const a=new Date(inicio).getTime(), b=ahora?new Date(ahora).getTime():Date.now();
  if(isNaN(a)||isNaN(b)) return 0;
  return Math.max(0,Math.floor((b-a)/86400000));
}

/* Dinero no gastado: gasto semanal dividido en 7, por los días limpios. */
function dineroAhorrado(gastoSemana, dias){
  const porDia=(Number(gastoSemana)||0)/7;
  return { porDia, total:porDia*dias, mes:porDia*30, anio:porDia*365 };
}

/* Horas de trabajo equivalentes: ahorro dividido por el valor hora (sueldo / 180 h). */
function horasTrabajo(ahorro, sueldoMensual){
  if(!sueldoMensual) return null;
  return Math.round(ahorro/(sueldoMensual/180));
}

/* Racha más larga en días, a partir de los consumos registrados y el Día 0 actual.
   Las rachas son los tramos entre consumos, más el tramo actual.
   inicioConocido (opcional): el Día 0 más antiguo, guardado antes de reiniciar por una recaída. Con él también cuenta
   el primer tramo, el que va desde ese día hasta el primer consumo: sin él, la primera recaída dejaba la racha en 0. */
function rachaMasLarga(eventos, dia0, hoy, inicioConocido){
  const consumos=eventos.filter(e=>e.type==="relapse").map(e=>diaDe(e.ts)).sort();
  if(inicioConocido&&consumos.length&&inicioConocido<consumos[0]) consumos.unshift(inicioConocido);
  let mejor=diasDesde(dia0,hoy);
  for(let i=1;i<consumos.length;i++){
    mejor=Math.max(mejor,diasDesde(consumos[i-1],consumos[i]));
  }
  return mejor;
}

/* Promedio de horas dormidas en los días con ganas o consumo, y en los días sin nada.
   Sirve para ver si dormir poco se relaciona con las ganas. */
function suenoVsGanas(eventos){
  const porDia={};
  eventos.forEach(e=>{
    const k=diaDe(e.ts);
    porDia[k]=porDia[k]||{sueno:null,ganas:false};
    if(e.type==="checkin"&&typeof e.sueno==="number") porDia[k].sueno=e.sueno;
    if(e.type==="crave"||e.type==="relapse") porDia[k].ganas=true;
  });
  const con=[],sin=[];
  Object.values(porDia).forEach(d=>{ if(d.sueno==null) return; (d.ganas?con:sin).push(d.sueno); });
  const prom=a=>a.length?Math.round(a.reduce((x,y)=>x+y,0)/a.length*10)/10:null;
  return { conGanas:prom(con), sinGanas:prom(sin), diasConDato:con.length+sin.length };
}

/* Hora del día (0 a 23) en que más se han registrado ganas o consumos. null si hay menos de 3 registros. */
function horaPico(eventos){
  const cr=eventos.filter(e=>e.type==="crave"||e.type==="relapse");
  if(cr.length<3) return null;
  const porHora=new Array(24).fill(0);
  cr.forEach(e=>porHora[new Date(e.ts).getHours()]++);
  let pico=0; porHora.forEach((v,i)=>{ if(v>porHora[pico]) pico=i; });
  return pico;
}

/* El día de la semana (0 domingo … 6 sábado, en hora local) en que más llegan las ganas o los consumos.
   Pide al menos 5 registros, y que ese día tenga al menos 2 y más que cualquier otro (si hay empate, no hay un día claro).
   Devuelve { dia, veces, total } o null. */
function diaPico(eventos){
  const cr=(Array.isArray(eventos)?eventos:[]).filter(e=>e&&(e.type==="crave"||e.type==="relapse")&&!isNaN(Date.parse(e.ts)));
  if(cr.length<5) return null;
  const porDia=new Array(7).fill(0);
  cr.forEach(e=>porDia[new Date(e.ts).getDay()]++);
  const max=Math.max(...porDia), dia=porDia.indexOf(max);
  if(max<2||porDia.filter(v=>v===max).length>1) return null;
  return { dia, veces:max, total:cr.length };
}

/* Resumen de los últimos 7 días: días sin consumo, olas superadas, sueño promedio y dinero no gastado. */
/* dia0 (opcional): los días antes del Día 0 no se cuentan como limpios ni suman dinero */
function resumenSemana(eventos, gastoSemana, hoy, dia0){
  const fin=hoy?new Date(hoy+"T12:00:00"):new Date(); fin.setHours(12,0,0,0);
  const dias=[]; for(let i=6;i>=0;i--){ const d=new Date(fin); d.setDate(d.getDate()-i); dias.push(fechaTexto(d)); }
  const consumos=new Set(eventos.filter(e=>e.type==="relapse").map(e=>diaDe(e.ts)));
  const diasLimpios=dias.filter(k=>!consumos.has(k)&&(!dia0||k>dia0)).length;
  const enSemana=e=>dias.includes(diaDe(e.ts));
  const olas=eventos.filter(e=>e.type==="win"&&enSemana(e)).length;
  const suenos=eventos.filter(e=>e.type==="checkin"&&enSemana(e)&&typeof e.sueno==="number").map(e=>e.sueno);
  const suenoProm=suenos.length?Math.round(suenos.reduce((a,b)=>a+b,0)/suenos.length*10)/10:null;
  const dinero=dineroAhorrado(gastoSemana,diasLimpios).total;
  return { diasLimpios, olas, suenoProm, dinero };
}

/* Hitos de días limpios. Devuelve el último alcanzado y el próximo, con cuánto falta. */
const HITOS=[1,3,7,14,30,60,90,180,365,730];
function hitos(dias){
  const logrados=HITOS.filter(h=>dias>=h);
  const proximo=HITOS.find(h=>dias<h)||null;
  return { logrados, ultimo:logrados[logrados.length-1]||null, proximo, faltan:proximo?proximo-dias:0, total:HITOS.length };
}

/* Modo reducción: consumos de esta semana (lunes a hoy) y de la anterior, comparados con la meta. */
function semanaReduccion(eventos, meta, hoy){
  const ref=hoy?new Date(hoy+"T12:00:00"):new Date(); ref.setHours(12,0,0,0);
  const dow=(ref.getDay()+6)%7; /* lunes=0 */
  const lunes=new Date(ref); lunes.setDate(ref.getDate()-dow);
  const lunesAnt=new Date(lunes); lunesAnt.setDate(lunes.getDate()-7);
  const k=d=>fechaTexto(d);
  const enRango=(ts,a,b)=>{ const t=diaDe(ts); return t>=k(a)&&t<k(b); };
  const finSemana=new Date(lunes); finSemana.setDate(lunes.getDate()+7);
  const consumos=eventos.filter(e=>e.type==="relapse");
  const actual=consumos.filter(e=>enRango(e.ts,lunes,finSemana)).length;
  const anterior=consumos.filter(e=>enRango(e.ts,lunesAnt,lunes)).length;
  return { actual, anterior, meta:Number(meta)||0, dentroDeMeta:actual<=(Number(meta)||0), mejora:anterior-actual };
}

/* Calendario de los últimos N días: por día, si hubo consumo, cuántas ganas, horas de sueño y si está antes del Día 0.
   inicioConocido (opcional): el Día 0 más antiguo, guardado antes de reiniciar por una recaída. Con él, los días limpios
   anteriores a la recaída siguen contando y no quedan como "antes del Día 0". */
function calendario(eventos, dia0, dias, hoy, inicioConocido){
  const inicio=inicioConocido&&dia0&&inicioConocido<dia0?inicioConocido:dia0;
  const fin=hoy?new Date(hoy+"T12:00:00"):new Date(); fin.setHours(12,0,0,0);
  const out=[];
  for(let i=dias-1;i>=0;i--){
    const d=new Date(fin); d.setDate(fin.getDate()-i); const k=fechaTexto(d);
    out.push({k, dia:d.getDate(), consumo:false, ganas:0, sueno:null, antes:!!inicio&&k<inicio});
  }
  const idx={}; out.forEach(x=>idx[x.k]=x);
  eventos.forEach(e=>{ const x=idx[diaDe(e.ts)]; if(!x) return;
    if(e.type==="relapse") x.consumo=true;
    if(e.type==="crave") x.ganas++;
    if(e.type==="checkin"&&typeof e.sueno==="number") x.sueno=e.sueno; });
  /* El Día 0 es el día del último consumo: no cuenta como limpio (igual que el contador de Hoy) */
  const limpios=out.filter(x=>!x.consumo&&!x.antes&&x.k!==dia0&&x.k!==inicio).length;
  return { dias:out, limpios, consumos:out.filter(x=>x.consumo).length, ganas:out.reduce((a,x)=>a+x.ganas,0) };
}

/* Días limpios acumulados: un consumo no borra los días anteriores.
   "inicio" es el día más antiguo que la app conoce (el primer registro o el Día 0, el que sea anterior).
   Cuenta los días sin consumo desde el inicio hasta hoy, en total y en los últimos "ventana" días.
   inicioConocido (opcional): el Día 0 más antiguo que tuvo la persona, guardado antes de reiniciar por una recaída.
   Sin él, quien nunca anotó nada en Registro perdería sus días limpios al reiniciar. Ese día fue de consumo: no cuenta. */
function limpiosAcumulados(eventos, dia0, ventana, hoy, inicioConocido){
  const hoyK=hoy||fechaTexto(new Date());
  const fechas=eventos.map(e=>diaDe(e.ts)); if(dia0) fechas.push(dia0); if(inicioConocido) fechas.push(inicioConocido);
  if(!fechas.length) return { total:0, enVentana:0, ventana, desde:null };
  const inicio=fechas.sort()[0];
  const consumos=new Set(eventos.filter(e=>e.type==="relapse").map(e=>diaDe(e.ts)));
  const fin=new Date(hoyK+"T12:00:00");
  const corte=new Date(fin); corte.setDate(fin.getDate()-(ventana-1));
  let total=0, enVentana=0;
  for(let d=new Date(inicio+"T12:00:00"); d<=fin; d.setDate(d.getDate()+1)){
    const k=fechaTexto(d);
    if(consumos.has(k)||k===dia0||k===inicioConocido) continue;
    total++;
    if(d>=corte) enVentana++;
  }
  return { total, enVentana, ventana, desde:inicio };
}

/* La historia por capítulos: se abre un capítulo por cada día del calendario, aunque no abras la app.
   "estado" guarda cuántos capítulos hay disponibles, la fecha de la última vez que se revisó,
   y "leido": el capítulo en que vas. Si pasaron tres días sin abrir la app, se abren tres capítulos,
   pero quedas en el siguiente que no has leído; los demás se leen con "Leer el siguiente" (siguienteCapitulo).
   Si se agregan capítulos nuevos más adelante, siguen abriéndose desde donde quedó. */
function avanzarHistoria(estado, hoy, total){
  const e={ disponibles:Number(estado&&estado.disponibles)||0, fecha:(estado&&estado.fecha)||null };
  /* Los estados guardados antes de que existiera "leido" iban siempre en el último capítulo abierto */
  e.leido=Math.min(Number(estado&&estado.leido)||e.disponibles, e.disponibles);
  if(e.fecha!==hoy&&e.disponibles<total){
    /* Cuántos días pasaron desde la última vez (al menos 1: la primera vez, o si el reloj del teléfono retrocedió) */
    const dias=e.fecha?Math.max(1,diasDesde(e.fecha,hoy)):1;
    e.disponibles=Math.min(total,e.disponibles+dias);
    e.leido=Math.min(e.leido+1,e.disponibles);
  }
  /* La fecha se anota aunque ya estén todos abiertos: si después se agregan capítulos, se cuentan desde hoy */
  e.fecha=hoy;
  return e;
}
/* Cuenta tu historia: una historia distinta por día del calendario, igual para todos (no depende de la persona).
   inicio: la fecha (AAAA-MM-DD) en que se publicó la historia 1; hoy: la fecha de hoy; total: cuántas historias hay.
   Devuelve cuál toca hoy (de 0 a total-1) y cuántas ya se abrieron (para releer las anteriores).
   Cuando ya salieron todas, vuelve a empezar desde la primera, y las anteriores quedan todas disponibles. */
function historiaDelDia(inicio, hoy, total){
  total=Number(total)||0;
  if(total<1) return { indice:0, abiertas:0 };
  const dias=diasDesde(inicio, hoy);
  return { indice:dias%total, abiertas:Math.min(total, dias+1) };
}
/* Buscar una pastilla de farmacia por el código grabado (letras o números), en el buscador de Drugs.com.
   Limpia lo escrito: solo letras, números, espacios y guiones, máximo 20 caracteres (así no viaja nada más que el código).
   traducir: lo abre a través del traductor de Google, en español. Devuelve la dirección, o null si no queda código. */
function enlaceCodigoPastilla(codigo, traducir){
  const limpio=String(codigo||"").toUpperCase().replace(/[^A-Z0-9 \-]/g,"").replace(/\s+/g," ").trim().slice(0,20);
  if(!limpio) return null;
  const drugs="https://www.drugs.com/imprints.php?imprint="+encodeURIComponent(limpio);
  return traducir?"https://translate.google.com/translate?sl=en&tl=es&u="+encodeURIComponent(drugs):drugs;
}

/* "Leer el siguiente": avanza al próximo capítulo ya abierto, si hay alguno esperando */
function siguienteCapitulo(estado){
  const e=Object.assign({},estado);
  if((e.leido||0)<(e.disponibles||0)) e.leido++;
  return e;
}

/* El próximo día de la semana pedido (dia: 0 domingo … 6 sábado) desde la fecha "AAAA-MM-DD", contando ese mismo día.
   Ejemplo: desde un miércoles, el próximo viernes (5) es en dos días; desde un viernes, es ese mismo viernes. Devuelve "AAAA-MM-DD". */
function proximoDiaSemana(desde, dia){
  const f=new Date(desde+"T12:00:00");
  f.setDate(f.getDate()+((dia-f.getDay()+7)%7));
  return fechaTexto(f);
}

/* Los dos tipos de aviso de calendario: el diario y el de los viernes.
   uid: siempre el mismo por tipo (si se agrega otra vez, muchos calendarios lo reemplazan en vez de duplicarlo).
   titulo: discreto a propósito, porque el calendario puede verlo otra persona o sincronizarse con una cuenta.
   dia: el día de la semana en que parte (solo el de los viernes; el diario parte el mismo día). */
const AVISOS={
  diario:{ uid:"recordatorio-diario", titulo:"Un momento para ti", regla:"RRULE:FREQ=DAILY", dia:null },
  viernes:{ uid:"recordatorio-viernes", titulo:"Tu plan de viernes", regla:"RRULE:FREQ=WEEKLY;BYDAY=FR", dia:5 }
};

/* Arma el texto de un archivo de calendario (.ics) con un recordatorio que se repite.
   hora (0 a 23) y minuto (0 a 59): cuándo suena. desde: "AAAA-MM-DD", el primer día posible. sello: momento en que se crea.
   tipo: "diario" (si no se dice nada) o "viernes" (todos los viernes; parte el próximo viernes).
   La hora va sin zona horaria: suena a esa hora en el lugar donde esté el teléfono.
   Devuelve null si la hora no es válida. */
function recordatorioICS(hora, minuto, desde, sello, tipo){
  if(!(Number.isInteger(hora)&&hora>=0&&hora<=23&&Number.isInteger(minuto)&&minuto>=0&&minuto<=59)) return null;
  const a=AVISOS[tipo]||AVISOS.diario;
  const dos=n=>String(n).padStart(2,"0");
  const primero=a.dia==null?desde:proximoDiaSemana(desde,a.dia);
  const inicio=primero.replace(/-/g,"")+"T"+dos(hora)+dos(minuto)+"00";
  const marca=new Date(sello).toISOString().replace(/[-:]/g,"").slice(0,15)+"Z";
  return [
    "BEGIN:VCALENDAR","VERSION:2.0","PRODID:-//Cabeza Despejada//ES","CALSCALE:GREGORIAN",
    "BEGIN:VEVENT",
    "UID:"+a.uid+"@cabeza-despejada",
    "DTSTAMP:"+marca,
    "DTSTART:"+inicio,
    "DURATION:PT15M",
    a.regla,
    "SUMMARY:"+a.titulo,
    "DESCRIPTION:Abre la app y mira tu plan.",
    "BEGIN:VALARM","ACTION:DISPLAY","DESCRIPTION:"+a.titulo,"TRIGGER:PT0M","END:VALARM",
    "END:VEVENT","END:VCALENDAR",""
  ].join("\r\n");
}

/* Enlace que abre Google Calendar con el recordatorio ya lleno (Google Calendar en Android no abre archivos .ics).
   Mismo título discreto, 15 minutos de duración y la misma repetición que el archivo (tipo: "diario" o "viernes").
   Devuelve null si la hora no es válida. */
function enlaceGoogleCalendar(hora, minuto, desde, tipo){
  if(!(Number.isInteger(hora)&&hora>=0&&hora<=23&&Number.isInteger(minuto)&&minuto>=0&&minuto<=59)) return null;
  const a=AVISOS[tipo]||AVISOS.diario;
  const dos=n=>String(n).padStart(2,"0");
  const primero=a.dia==null?desde:proximoDiaSemana(desde,a.dia);
  /* La hora se arma con los números, en un reloj sin cambio de hora (UTC), y se escribe tal cual.
     Antes pasaba por la hora del teléfono, y la noche del cambio de hora de septiembre (00:00 a 00:59 no existen en Chile)
     el recordatorio quedaba corrido a la 01:xx todos los días */
  const [y,m,d]=primero.split("-").map(Number);
  const inicio=new Date(Date.UTC(y,m-1,d,hora,minuto));
  const fin=new Date(inicio.getTime()+15*60000); /* Si empieza 23:50, termina al día siguiente */
  const formato=f=>""+f.getUTCFullYear()+dos(f.getUTCMonth()+1)+dos(f.getUTCDate())+"T"+dos(f.getUTCHours())+dos(f.getUTCMinutes())+"00";
  return "https://calendar.google.com/calendar/render?action=TEMPLATE"+
    "&text="+encodeURIComponent(a.titulo)+
    "&details="+encodeURIComponent("Abre la app y mira tu plan.")+
    "&dates="+formato(inicio)+"/"+formato(fin)+
    "&recur="+encodeURIComponent(a.regla);
}

/* Respiración 4-7-8: inhalar 4 segundos, sostener 7 y botar el aire en 8. Una vuelta dura 19 segundos.
   Recibe los segundos desde que empezó y cuántas vueltas se harán. Devuelve en qué vuelta y fase va,
   y cuántos segundos le quedan a esa fase (para mostrar la cuenta regresiva). */
const FASES_478=[{fase:"inhala",dura:4},{fase:"sosten",dura:7},{fase:"exhala",dura:8}];
/* Cortar la tos: tragar saliva, aguantar el aire y soltarlo lento por la nariz. Es la técnica que enseñan
   fonoaudiólogos y kinesiólogos para la tos nerviosa: sin aire saliendo de golpe, no hay tos. */
const FASES_TOS=[{fase:"traga",dura:2},{fase:"aguanta",dura:5},{fase:"suelta",dura:6}];

/* Dice en qué fase va un ejercicio de respiración según los segundos que pasaron.
   fases: la lista de fases de una vuelta. Devuelve la vuelta, la fase, cuánto dura y cuántos segundos le quedan. */
function faseRitmo(fases, segundos, vueltas){
  const largo=fases.reduce((suma,f)=>suma+f.dura,0), total=largo*vueltas;
  if(!(segundos>=0)) segundos=0;
  if(segundos>=total) return { terminado:true, vuelta:vueltas };
  const vuelta=Math.floor(segundos/largo)+1;
  let t=segundos%largo;
  for(const f of fases){
    if(t<f.dura) return { terminado:false, vuelta, fase:f.fase, dura:f.dura, quedan:Math.ceil(f.dura-t) };
    t-=f.dura;
  }
}
function fase478(segundos, vueltas){ return faseRitmo(FASES_478, segundos, vueltas); }
function faseTos(segundos, vueltas){ return faseRitmo(FASES_TOS, segundos, vueltas); }

/* Ejercicios que vienen de la terapia de supresión de tos (los mismos de la app "Tos en pausa"):
   Olfatea y sopla: una olfateada corta, un soplido corto y otro largo con labios fruncidos. Abre la garganta. 11 segundos por vuelta. */
const FASES_OLFATEA=[{fase:"olfatea",dura:2},{fase:"sopla",dura:2},{fase:"soplaLargo",dura:4},{fase:"descansa",dura:3}];
/* Antes de hablar: 32 segundos para soltar la garganta antes de una llamada o una conversación. Se hace una sola vez. */
const FASES_HABLAR=[{fase:"sorbo",dura:5},{fase:"bosteza",dura:6},{fase:"hombros",dura:5},{fase:"tararea",dura:6},{fase:"inhala",dura:4},{fase:"exhala",dura:6}];
/* Bajar los nervios: unos 5 minutos en cinco partes distintas, para que no se haga repetitivo.
   Cada parte empieza con 3 segundos que dicen su nombre (fases "parte1" a "parte5") y repite su ritmo unas veces. */
const repetir=(lista,veces)=>Array.from({length:veces},()=>lista).flat();
const FASES_NERVIOS=[].concat(
  [{fase:"parte1",dura:3}], repetir([{fase:"inhala",dura:4},{fase:"exhala",dura:6}],6),
  [{fase:"parte2",dura:3}], repetir([{fase:"inhala",dura:4},{fase:"soplaLento",dura:8}],5),
  [{fase:"parte3",dura:3}], repetir([{fase:"inhala",dura:3},{fase:"otroPoco",dura:1},{fase:"sueltaTodo",dura:7},{fase:"descansa",dura:3}],4),
  [{fase:"parte4",dura:3}], repetir([{fase:"hombrosArriba",dura:4},{fase:"hombrosCaen",dura:4},{fase:"aprietaManos",dura:4},{fase:"abreManos",dura:4},{fase:"mandibula",dura:4},{fase:"traga",dura:3}],3),
  [{fase:"parte5",dura:3}], repetir([{fase:"inhala",dura:4},{fase:"cuenta",dura:6}],6)
);
/* Pranayama suave: unos 5 minutos en tres partes, sin aguantar el aire ni soplar con fuerza (las respiraciones rápidas pueden gatillar la tos).
   Parte A, nariz alterna (nadi shodhana): entra por un lado de la nariz y sale por el otro. Parte B, abeja (bhramari): sale el aire tarareando.
   Parte C, cierre: entra en 4 y sale en 6. Cada parte empieza con 3 segundos que dicen su nombre. */
const FASES_PRANAYAMA=[].concat(
  [{fase:"pranaA",dura:3}], repetir([{fase:"izqInhala",dura:4},{fase:"derSuelta",dura:6},{fase:"derInhala",dura:4},{fase:"izqSuelta",dura:6}],6),
  [{fase:"pranaB",dura:3}], repetir([{fase:"inhala",dura:4},{fase:"zumba",dura:8},{fase:"descansa",dura:3}],8),
  [{fase:"pranaC",dura:3}], repetir([{fase:"inhala",dura:4},{fase:"exhala",dura:6}],5)
);
function fasePranayama(segundos){ return faseRitmo(FASES_PRANAYAMA, segundos, 1); }
function duracionPranayama(){ return FASES_PRANAYAMA.reduce((s,f)=>s+f.dura,0); }
function faseOlfatea(segundos, vueltas){ return faseRitmo(FASES_OLFATEA, segundos, vueltas); }
/* Estos dos se hacen una vez completa: no usan el número de vueltas que se elige abajo */
function faseHablar(segundos){ return faseRitmo(FASES_HABLAR, segundos, 1); }
function faseNervios(segundos){ return faseRitmo(FASES_NERVIOS, segundos, 1); }
/* Cuántos segundos dura un ejercicio completo (para mostrar cuánto queda) */
function duracionNervios(){ return FASES_NERVIOS.reduce((s,f)=>s+f.dura,0); }
function duracionHablar(){ return FASES_HABLAR.reduce((s,f)=>s+f.dura,0); }

/* Hora sugerida para el recordatorio: media hora antes de la hora difícil, para alcanzar a prepararse.
   Sin hora difícil todavía (menos de 3 registros), propone las 20:00. Devuelve texto "HH:MM". */
function horaRecordatorio(horaDificil){
  if(horaDificil==null) return "20:00";
  return String((horaDificil+23)%24).padStart(2,"0")+":30";
}

/* El cactus de la portada crece con todos los días que llevas usando la app (desde el primer Día 0, no desde el último):
   una recaída nunca lo achica. El primer día mide 0,62 de su tamaño final, como un cactus de llavero; crece rápido
   al principio y más lento después (curva logarítmica), y llega a su tamaño completo a los 90 días. */
function tamanoCactus(dias){
  const d=Math.max(0,Number(dias)||0);
  return Math.round((0.62+0.38*Math.min(1,Math.log(1+d)/Math.log(91)))*1000)/1000;
}

/* De madrugada (de las 0:00 a las 5:59): la app invita a dormir y el salchicha no aparece de sorpresa.
   Recibe la hora (0 a 23). Cualquier otra cosa no es madrugada. */
function esMadrugada(hora){ return Number.isInteger(hora)&&hora>=0&&hora<6; }

/* "Un rato contigo": cuántos minutos dura la próxima práctica, según cuántas veces se terminó bien.
   Empieza corto a propósito y sube de a poco: 2 veces de 3 minutos, 2 de 5, 3 de 10, y después 15. Nunca pasa de 15. */
function minutosRato(completados){
  const n=Math.max(0,Math.floor(Number(completados)||0));
  return n<2?3:n<4?5:n<7?10:15;
}

/* "Hora de salida": la tarjeta aparece desde una hora antes de la salida (del trabajo, de clases) hasta cuatro horas después,
   solo los días que la persona eligió. ahora: un Date. hora: "HH:MM". dias: números como los de getDay() (0 domingo … 6 sábado).
   Devuelve { mostrar, viernes, desfase }: viernes es true solo si la tarjeta se muestra por una salida de viernes;
   desfase dice de qué día es esa salida (0 hoy, -1 ayer, 1 mañana), para guardar las respuestas en el día correcto.
   La ventana puede cruzar la medianoche (salida a las 22:00 → se ve hasta las 2:00 del día siguiente). */
function momentoSalida(ahora, hora, dias){
  const no={ mostrar:false, viernes:false, desfase:0 };
  const m=/^(\d{1,2}):(\d{2})$/.exec(hora||"");
  if(!m||!(ahora instanceof Date)||isNaN(ahora)||!Array.isArray(dias)) return no;
  const hh=Number(m[1]), mm=Number(m[2]); if(hh>23||mm>59) return no;
  const salida=hh*60+mm, minuto=ahora.getHours()*60+ahora.getMinutes(), dia=ahora.getDay();
  /* Se revisa la salida de hoy, la de ayer (si la ventana pasó la medianoche) y la de mañana (si empieza antes de la medianoche) */
  for(const [d,min,desfase] of [[dia,minuto,0],[(dia+6)%7,minuto+1440,-1],[(dia+1)%7,minuto-1440,1]]){
    if(dias.includes(d)&&min>=salida-60&&min<salida+240) return { mostrar:true, viernes:d===5, desfase };
  }
  return no;
}

/* "Mi plan de viernes": en qué momento de la semana estamos. Recibe un Date.
   "armar": el jueves desde las 6:00 y el viernes hasta las 11:59, para dejar listo (o revisar) el plan con la cabeza tranquila.
   "viernes": del viernes a las 12:00 al sábado a las 5:59, cuando el plan se muestra para seguirlo.
   Cualquier otro momento devuelve null (la tarjeta no aparece). */
function momentoViernes(ahora){
  if(!(ahora instanceof Date)||isNaN(ahora)) return null;
  const d=ahora.getDay(), h=ahora.getHours();
  if((d===4&&h>=6)||(d===5&&h<12)) return "armar";
  if((d===5&&h>=12)||(d===6&&h<6)) return "viernes";
  return null;
}

/* "¿Cómo te fue el viernes?": la pregunta aparece los sábados en la mañana, de las 6:00 a las 13:59. Recibe un Date. */
function mananaSabado(ahora){
  return ahora instanceof Date&&!isNaN(ahora)&&ahora.getDay()===6&&ahora.getHours()>=6&&ahora.getHours()<14;
}

/* "Qué hay de nuevo": las novedades que la persona todavía no ve. La lista va de la más nueva a la más vieja;
   se muestran las que están antes de la última vista, hasta "max". Si la última vista ya no está en la lista
   (o nunca vio ninguna), se muestra solo la más reciente. Devuelve un arreglo (vacío si ya vio todo). */
function novedadesPendientes(lista, vista, max){
  if(!Array.isArray(lista)||!lista.length) return [];
  const i=lista.findIndex(n=>n&&n.id===vista);
  if(i===0) return [];
  return i>0?lista.slice(0,Math.min(i,max||4)):lista.slice(0,1);
}

/* Discusiones y consumo: de los consumos registrados, cuántos pasaron dentro de las "horas" siguientes a una discusión.
   Cuenta como discusión: usar la pantalla "Después de una discusión", o anotar ganas o un consumo con el gatillante
   "Tema familiar" o "Discusión o algo que me dijeron". Devuelve { discusiones, consumos, tras }. */
const GATILLANTES_DISCUSION=["Tema familiar","Discusión o algo que me dijeron"];
function consumosTrasDiscusion(eventos, horas){
  const lista=Array.isArray(eventos)?eventos:[];
  const ventana=(Number(horas)||24)*3600000;
  const momentos=lista.filter(e=>e&&(e.type==="discusion"||GATILLANTES_DISCUSION.includes(e.trig))).map(e=>Date.parse(e.ts)).filter(t=>!isNaN(t));
  const consumos=lista.filter(e=>e&&e.type==="relapse");
  const tras=consumos.filter(c=>{ const t=Date.parse(c.ts); return momentos.some(d=>t>=d&&t-d<=ventana); }).length;
  return { discusiones:momentos.length, consumos:consumos.length, tras };
}

/* Un día en calma: arma la frase corta de un día guardado, con lo que la persona marcó.
   "cosas" son ids (ej. ["descanse","corazon"]) y "catalogo" la lista { id, t } con sus textos.
   Une con comas y una "y" al final: "Descansé, dormí bien y corazón tranquilo". Ignora ids que no existen. */
function resumenCalma(cosas, catalogo){
  const lista=Array.isArray(catalogo)?catalogo:[];
  const textos=(Array.isArray(cosas)?cosas:[]).map(id=>{ const c=lista.find(x=>x&&x.id===id); return c?c.t:null; }).filter(Boolean);
  if(!textos.length) return "";
  const minus=textos.map((t,i)=>i===0?t:t.charAt(0).toLowerCase()+t.slice(1));
  return minus.length===1?minus[0]:minus.slice(0,-1).join(", ")+" y "+minus[minus.length-1];
}

/* Formato pesos chilenos. */
function pesos(n){ return "$"+Math.round(n).toLocaleString("es-CL"); }

/* Año Nuevo: la cuenta que se muestra en Hoy desde el 26 de diciembre hasta el 6 de enero. Fuera de esas fechas, vacío.
   Cuenta días del calendario (el 27 de diciembre faltan 5 para el 1 de enero). */
function textoAnoNuevo(fecha){
  if(!(fecha instanceof Date)||isNaN(fecha)) return "";
  const mes=fecha.getMonth()+1, dia=fecha.getDate(), ano=fecha.getFullYear();
  if(mes===12&&dia>=26){ const faltan=32-dia; return faltan===1?"Mañana empieza "+(ano+1):"Faltan "+faltan+" días para "+(ano+1); }
  if(mes===1&&dia<=6) return dia===1?"Feliz "+ano:ano+" recién empieza";
  return "";
}

/* Cuenta regresiva del 31 de diciembre: cuánto falta para las 00:00 en Chile (zona America/Santiago), esté donde esté el teléfono.
   Devuelve {horas, minutos, segundos, ano} mientras en Chile sea 31 de diciembre; cualquier otro día, null.
   Mira el reloj de Chile y resta: así no hay que saber cuántas horas de diferencia hay con otros países. */
function cuentaAnoNuevoChile(fecha){
  if(!(fecha instanceof Date)||isNaN(fecha)) return null;
  let p={};
  try{
    new Intl.DateTimeFormat("en-US",{timeZone:"America/Santiago",hourCycle:"h23",year:"numeric",month:"numeric",day:"numeric",hour:"numeric",minute:"numeric",second:"numeric"})
      .formatToParts(fecha).forEach(x=>{ p[x.type]=Number(x.value); });
  }catch(e){ /* un teléfono muy antiguo sin zonas horarias: se usa su propio reloj */
    p={year:fecha.getFullYear(),month:fecha.getMonth()+1,day:fecha.getDate(),hour:fecha.getHours(),minute:fecha.getMinutes(),second:fecha.getSeconds()};
  }
  if(p.month!==12||p.day!==31) return null;
  const faltan=86400-(p.hour*3600+p.minute*60+p.second);
  return { horas:Math.floor(faltan/3600), minutos:Math.floor(faltan%3600/60), segundos:faltan%60, ano:p.year+1 };
}

/* Fiestas de fin de año: en qué parte de la temporada estamos, según el día (mes y día locales).
   "previa" del 20 de noviembre al 23 de diciembre, "navidad" el 24 y 25, "entre" del 26 al 30,
   "anonuevo" el 31 y la madrugada del 1, "primero" el 1 de enero desde las 6:00, "despues" del 2 al 6 de enero. Fuera de eso, null (no hay temporada). */
function temporadaFiestas(fecha){
  if(!(fecha instanceof Date)||isNaN(fecha)) return null;
  const mes=fecha.getMonth()+1, dia=fecha.getDate();
  if(mes===11) return dia>=20?"previa":null;
  if(mes===12){
    if(dia<=23) return "previa";
    if(dia<=25) return "navidad";
    if(dia<=30) return "entre";
    return "anonuevo";
  }
  if(mes===1){
    if(dia===1) return fecha.getHours()<6?"anonuevo":"primero"; /* de madrugada la noche todavía no termina */
    if(dia<=6) return "despues";
  }
  return null;
}

const Calculos={ textoAnoNuevo, cuentaAnoNuevoChile, fechaTexto, diaDe, diaPico, diasDesde, diasDesdeHora, dineroAhorrado, horasTrabajo, rachaMasLarga, suenoVsGanas, horaPico, resumenSemana, hitos, semanaReduccion, calendario, limpiosAcumulados, avanzarHistoria, siguienteCapitulo, historiaDelDia, enlaceCodigoPastilla, recordatorioICS, enlaceGoogleCalendar, proximoDiaSemana, horaRecordatorio, fase478, faseTos, faseOlfatea, faseHablar, faseNervios, duracionNervios, fasePranayama, duracionPranayama, duracionHablar, tamanoCactus, esMadrugada, minutosRato, momentoSalida, momentoViernes, mananaSabado, novedadesPendientes, consumosTrasDiscusion, resumenCalma, temporadaFiestas, HITOS, pesos };
if(typeof module!=="undefined"&&module.exports) module.exports=Calculos;
else raiz.Calculos=Calculos;
})(typeof window!=="undefined"?window:globalThis);
