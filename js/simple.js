/* Vista simple: al abrir cada pestaña se ve solo lo esencial; el resto queda en líneas plegadas que se abren al tocarlas.
   Decisión del dueño (diciembre 2026): las personas decían que la app era útil, pero con demasiada información.
   No borra ni cambia ninguna tarjeta: solo las mueve adentro de un plegable (<details>).
   Para mover una tarjeta de lugar, se cambia de línea en MAPA. Una tarjeta que no está en MAPA queda siempre a la vista. */
"use strict";
(function(){
  /* Cada tarjeta se escribe como [id, título]: el id puede ser el de la tarjeta o el de cualquier cosa que tenga adentro.
     Lo tercero es opcional: una función que dice si la línea parte abierta.
     {grupo, temas} junta varias tarjetas bajo una sola línea. */
  /* Desde el 26 de diciembre la línea de las fiestas se llama "Año Nuevo" */
  const LINEA_FIESTAS=Calculos.textoAnoNuevo(new Date())?"Año Nuevo":"Fiestas de fin de año";
  const MAPA={
    "s-hoy":[
      ["planViernesCard","Mi plan de viernes",()=>document.getElementById("pvLista").children.length>0], /* si ya hay plan, parte abierto */
      ["fiestasCard",LINEA_FIESTAS,()=>Calculos.temporadaFiestas(new Date())==="anonuevo"], /* la noche del 31 parte abierta: el plan queda a la vista */
      {grupo:"Leer algo hoy",temas:[["buenaDia","Mensaje y buena noticia del día"],["historiaCard","La historia de Mati"],["loQueViene","Lo que viene en estos días"],["soloLine","No estás solo en esto"]]},
      {grupo:"Anotar mi día",temas:[["checkinForm","Cómo amanecí"],["aprendiCard","Lo que aprendí"],["calmaCard","Un día en calma"]]},
      {grupo:"Mi plan y mis ajustes",temas:[["planText","Mi plan, hora de salida y avisos"],["reasons","Mis razones"],["wkClean","Esta semana y mi racha"],["saved","Mi dinero"],["day0","Ajustar mi Día 0 y configuración"]]}
    ],
    "s-noche":[
      ["antesSalirCard","Antes de salir"],
      ["pastillaCard","¿Qué me ofrecieron?"],
      ["reconocerCard","En la fiesta: reconocer qué tomó alguien"],
      ["mananaCard","La mañana siguiente"]
    ],
    "s-saber":[
      ["sustList","Guía de sustancias"],
      {grupo:"Dejarlo y no recaer",temas:[["siRecaisteCard","Si recaíste"],["noRecaerCard","Aprender a no recaer"],["descubrenCard","Lo que casi todos descubren al dejarlo"],["comunidadesList","Comunidades y servicios activos"]]},
      {grupo:"Familia",temas:[["familiaCard","Familia: lo que nadie te explica"],["limitesCard","Poner límites con la familia"]]},
      {grupo:"Historias de otras personas",temas:[["cuentanCard","Cuenta tu historia"],["forosCard","Lo que cuentan en los foros"],["artistasCard","Artistas y sustancias: casos reales"]]},
      {grupo:"Aprender en un minuto",temas:[["rapidoCard","En 15 segundos"],["dailyFact","Dato de hoy"],["quizQ","Pregunta del día"],["matiCard","Mati por dentro"],["aiCard","Explícame algo nuevo"]]},
      {grupo:"Biblioteca y estudios",temas:[["factList","Mi biblioteca"],["actualidadList","Lo que está pasando ahora"],["estudiosCard","Estudios y fuentes serias"]]}
    ],
    "s-registro":[
      {grupo:"Ver cómo voy",temas:[["chart","Últimos 14 días"],["cal","Últimos 30 días"],["patterns","Patrones que ya ves"]]},
      ["log","Historial"],
      ["cartaCard","Una carta que no se envía"],
      ["respaldoCard","Tu respaldo"]
    ],
    "s-ayuda":[
      ["paList","Si alguien está mal: qué hacer, paso a paso"],
      ["acompanarCard","Si acompañas a alguien"],
      {grupo:"Entender la paranoia y la psicosis",temas:[["psicosisCard","Psicosis por sustancias"],["paranoiaCard","¿Por qué las drogas dan paranoia?"]]},
      ["pinNew","Tu privacidad y PIN"],
      {grupo:"Sobre la app",temas:[["evidenciaCard","Lo que dice la evidencia sobre pedir ayuda"],["offlineCard","Funciona sin internet"],["compartir","Compartir la app"],["historialCambios","Acerca de esta app"]]}
    ]
  };
  /* El dibujo de cada línea principal: [ícono de index.html, color]. Colores: verde (cuidarte), calido (atención) y azul (calma y personas) */
  const DIBUJOS={
    "Mi plan de viernes":["bandera","verde"],"Fiestas de fin de año":["estrella","calido"],"Año Nuevo":["fuegos","calido"],"Leer algo hoy":["saber","calido"],"Anotar mi día":["lapiz","verde"],"Mi plan y mis ajustes":["ajustes","azul"],
    "Antes de salir":["puerta","verde"],"¿Qué me ofrecieron?":["pregunta","calido"],"En la fiesta: reconocer qué tomó alguien":["ojo","azul"],"La mañana siguiente":["amanecer","calido"],
    "Guía de sustancias":["matraz","calido"],"Dejarlo y no recaer":["brote","verde"],"Familia":["casa","azul"],"Historias de otras personas":["cita","calido"],"Aprender en un minuto":["rayo","verde"],"Biblioteca y estudios":["libros","azul"],
    "Ver cómo voy":["grafico","verde"],"Historial":["reloj","azul"],"Una carta que no se envía":["sobre","calido"],"Tu respaldo":["nube","verde"],
    "Si alguien está mal: qué hacer, paso a paso":["maletin","calido"],"Si acompañas a alguien":["personas","azul"],"Entender la paranoia y la psicosis":["cabeza","azul"],"Tu privacidad y PIN":["candado","verde"],"Sobre la app":["info","verde"]
  };
  function ponerDibujo(d,titulo){
    const x=DIBUJOS[titulo]; if(!x) return;
    d.querySelector("summary").insertAdjacentHTML("afterbegin",`<span class="insignia ${x[1]}" aria-hidden="true"><svg class="ic"><use href="#ic-${x[0]}"/></svg></span>`);
  }
  const limpio=t=>t.trim().replace(/\s+/g," ").toLowerCase();
  /* Si la tarjeta parte con el mismo título de la línea ("Esta semana" en "Esta semana y mi racha"), se esconde el repetido */
  function esconderRepetido(tarjeta,titulo){
    const h=tarjeta.querySelector("h2, .eyebrow"); if(!h) return;
    const a=limpio(h.textContent), b=limpio(titulo);
    if(a&&(a.startsWith(b)||b.startsWith(a))) h.hidden=true;
  }
  function plegable(clase,titulo){
    const d=document.createElement("details"), s=document.createElement("summary");
    d.className=clase; s.innerHTML="<span></span>"; s.firstChild.textContent=titulo; d.append(s);
    return d;
  }
  /* Devuelve la tarjeta metida en su plegable. Las que ya eran plegables (.fold) se reutilizan tal cual. */
  function tema([id,titulo,abierta]){
    const dentro=document.getElementById(id); if(!dentro) return null;
    const ya=dentro.closest("details.fold");
    if(ya){ ya.classList.replace("fold","tema"); ya.open=false; ya.querySelector("summary").innerHTML="<span></span>"; ya.querySelector("summary span").textContent=titulo; esconderRepetido(ya.querySelector(".card"),titulo); return ya; }
    const tarjeta=dentro.closest(".card"); if(!tarjeta) return null;
    const d=plegable("tema",titulo);
    d.open=!!(abierta&&abierta()); /* se pregunta antes de mover la tarjeta: después ya no está en la página */
    d.append(tarjeta);
    esconderRepetido(tarjeta,titulo);
    /* Si la app esconde la tarjeta (por ejemplo, las fiestas fuera de temporada), se esconde también su línea */
    const igualar=()=>{ d.hidden=tarjeta.hidden; };
    igualar(); new MutationObserver(igualar).observe(tarjeta,{attributes:true,attributeFilter:["hidden"]});
    return d;
  }
  /* "Nuevo hoy": cada día hay un mensaje y un capítulo distintos. La marca se va al abrir la línea y vuelve al día siguiente.
     No cuenta los días que no se abrió ni avisa por fuera de la app. Se recuerda solo en este teléfono (cd.leidoHoy) */
  function marcarNuevo(g){
    const hoy=()=>new Date().toDateString();
    const marca=document.createElement("span"); marca.className="pill good nuevo"; marca.textContent="Nuevo hoy";
    g.querySelector("summary").append(marca);
    const revisar=()=>{ let leido=null; try{ leido=localStorage.getItem("cd.leidoHoy"); }catch(e){} marca.hidden=leido===hoy(); };
    g.addEventListener("toggle",()=>{ if(!g.open) return; try{ localStorage.setItem("cd.leidoHoy",hoy()); }catch(e){} marca.hidden=true; });
    document.addEventListener("visibilitychange",()=>{ if(!document.hidden) revisar(); });
    revisar();
  }
  for(const pantalla in MAPA){
    const s=document.getElementById(pantalla); if(!s) continue;
    /* Todas las líneas de una pestaña van juntas en una sola lista, con separadores finos */
    const lista=document.createElement("div"); lista.className="lista"; s.append(lista);
    MAPA[pantalla].forEach(x=>{
      if(Array.isArray(x)){ const t=tema(x); if(t){ t.classList.add("suelto"); ponerDibujo(t,x[1]); lista.append(t); } return; }
      const g=plegable("grupo",x.grupo);
      x.temas.map(tema).filter(Boolean).forEach(t=>g.append(t));
      ponerDibujo(g,x.grupo);
      lista.append(g);
      if(x.grupo==="Leer algo hoy") marcarNuevo(g);
    });
  }
  /* Barra de arriba: se muestra cuando el título de la pestaña ya quedó atrás. inert la saca del teclado y del lector mientras no se ve */
  const barra=document.getElementById("barraTitulo"), texto=document.getElementById("barraTexto");
  function mirarBarra(){
    const pestana=document.querySelector('.tabs [aria-selected="true"]'), dias=document.getElementById("days"), palabra=document.getElementById("daysLabel");
    const ver=window.scrollY>140;
    barra.classList.toggle("ver",ver); barra.inert=!ver;
    if(!ver||!pestana) return;
    texto.textContent=pestana.dataset.tab==="hoy"?`${dias.textContent} ${palabra.textContent}`:pestana.textContent.trim();
  }
  document.getElementById("barraGanas").onclick=()=>document.getElementById("openCrave").click();
  window.addEventListener("scroll",mirarBarra,{passive:true});
  document.querySelectorAll(".tabs [data-tab]").forEach(b=>b.addEventListener("click",()=>setTimeout(mirarBarra,0)));
  mirarBarra();
})();
