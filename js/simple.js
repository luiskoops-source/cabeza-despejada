/* Vista simple: al abrir cada pestaña se ve solo lo esencial; el resto queda en líneas plegadas que se abren al tocarlas.
   Decisión del dueño (diciembre 2026): las personas decían que la app era útil, pero con demasiada información.
   No borra ni cambia ninguna tarjeta: solo las mueve adentro de un plegable (<details>).
   Para mover una tarjeta de lugar, se cambia de línea en MAPA. Una tarjeta que no está en MAPA queda siempre a la vista. */
"use strict";
(function(){
  /* Cada tarjeta se escribe como [id, título]: el id puede ser el de la tarjeta o el de cualquier cosa que tenga adentro.
     Lo tercero es opcional: una función que dice si la línea parte abierta.
     {grupo, temas} junta varias tarjetas bajo una sola línea. */
  const MAPA={
    "s-hoy":[
      ["planViernesCard","Mi plan de viernes",()=>document.getElementById("pvLista").children.length>0], /* si ya hay plan, parte abierto */
      ["fiestasCard","Fiestas de fin de año"],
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
  const limpio=t=>t.trim().replace(/\s+/g," ").toLowerCase();
  /* Si la tarjeta parte con el mismo título de la línea ("Esta semana" en "Esta semana y mi racha"), se esconde el repetido */
  function esconderRepetido(tarjeta,titulo){
    const h=tarjeta.querySelector("h2, .eyebrow"); if(!h) return;
    const a=limpio(h.textContent), b=limpio(titulo);
    if(a&&(a.startsWith(b)||b.startsWith(a))) h.hidden=true;
  }
  function plegable(clase,titulo){
    const d=document.createElement("details"), s=document.createElement("summary");
    d.className=clase; s.textContent=titulo; d.append(s);
    return d;
  }
  /* Devuelve la tarjeta metida en su plegable. Las que ya eran plegables (.fold) se reutilizan tal cual. */
  function tema([id,titulo,abierta]){
    const dentro=document.getElementById(id); if(!dentro) return null;
    const ya=dentro.closest("details.fold");
    if(ya){ ya.classList.replace("fold","tema"); ya.open=false; ya.querySelector("summary").textContent=titulo; esconderRepetido(ya.querySelector(".card"),titulo); return ya; }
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
  for(const pantalla in MAPA){
    const s=document.getElementById(pantalla); if(!s) continue;
    MAPA[pantalla].forEach(x=>{
      if(Array.isArray(x)){ const t=tema(x); if(t){ t.classList.add("suelto"); s.append(t); } return; }
      const g=plegable("grupo",x.grupo);
      x.temas.map(tema).filter(Boolean).forEach(t=>g.append(t));
      s.append(g);
    });
  }
})();
