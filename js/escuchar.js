/* Escuchar: una voz natural, ya grabada, lee cada tarjeta.
   Separado de app.js porque no depende de nada más de la app: solo de las tarjetas (.card) de la página.
   Se carga después de app.js, cuando las tarjetas ya están dibujadas. */
"use strict";
/* Las grabaciones vienen con la app (carpeta voz/): no se envía a ningún lado lo que la persona escucha ni lo que escribe.
   voz/indice.json dice en qué archivo y en qué parte de él está cada frase.
   Lo que no está grabado (lo que escribió la persona, un número que cambia, o si no hay internet) lo lee la voz del teléfono.
   Para grabar textos nuevos: scripts/textos-voz.js y scripts/grabar-voz.py */
(function(){
  const voz=window.speechSynthesis||null, Audio2=window.AudioContext||window.webkitAudioContext;
  if(!voz&&!Audio2) return; /* Si el teléfono no puede hablar de ninguna forma, no se muestran los botones */
  /* El dibujo del botón sale de la lista de íconos de index.html */
  const dibujo=n=>`<svg class="ic" aria-hidden="true"><use href="#ic-${n}"/></svg>`;
  let leyendo=null; /* La tarjeta que se está leyendo ahora (o null) */
  let turno=0;      /* Sube cada vez que algo parte o se detiene: así una lectura vieja sabe que ya no le toca */
  let contexto=null, sonando=null, indice=null, pidiendo=null;
  const VOLUMEN=1.9; /* las grabaciones vienen bajitas, con espacio para subirlas sin que se rompa el sonido */
  const paquetes={}; /* Archivos de voz ya bajados */

  /* ---------- Los textos ---------- */
  /* Saca el texto que se ve en la tarjeta, sin los botones ni los campos.
     La clase "leyendo-texto" los esconde un instante solo para leer innerText (no alcanza a verse en pantalla). */
  function textoDe(card){
    card.classList.add("leyendo-texto");
    const t=card.innerText;
    card.classList.remove("leyendo-texto");
    /* Cada línea se vuelve una frase: así la voz hace una pausa entre títulos y párrafos */
    /* Los títulos se ven en MAYÚSCULAS por estilo; se pasan a minúsculas para que la voz no los deletree */
    return t.split("\n").map(x=>x.replace(/\s+/g," ").trim().replace(/\b[A-ZÁÉÍÓÚÑ]{2,}\b/g,w=>w.toLowerCase())).filter(x=>/[\p{L}\d]/u.test(x));
  }
  /* La clave de una frase: un código corto que sale de sus letras. Si el texto cambia, cambia la clave y hay que grabarlo de nuevo */
  function claveVoz(t){
    let a=0xdeadbeef, b=0x41c6ce57;
    for(const c of t.toLowerCase()){ const n=c.codePointAt(0); a=Math.imul(a^n,2654435761); b=Math.imul(b^n,1597334677); }
    a=Math.imul(a^(a>>>16),2246822507)^Math.imul(b^(b>>>13),3266489909);
    b=Math.imul(b^(b>>>16),2246822507)^Math.imul(a^(a>>>13),3266489909);
    return (4294967296*(2097151&b)+(a>>>0)).toString(36);
  }
  window.textosVoz={ textoDe, claveVoz }; /* los usa scripts/textos-voz.js para saber qué grabar */

  /* ---------- La voz grabada ---------- */
  function pedirIndice(){
    if(location.protocol==="file:") return Promise.resolve(null); /* abierta como archivo suelto, el navegador no deja leer la carpeta voz/ */
    if(!pidiendo) pidiendo=fetch("./voz/indice.json").then(r=>{ if(!r.ok) throw 0; return r.json(); }).then(j=>indice=j).catch(()=>{ pidiendo=null; return null; });
    return pidiendo;
  }
  /* Tiene que llamarse dentro del toque de la persona: los teléfonos no dejan sonar nada antes */
  function abrirAudio(){
    if(!Audio2) return;
    try{
      if(!contexto) contexto=new Audio2();
      if(contexto.state!=="running") contexto.resume();
      if(navigator.audioSession) navigator.audioSession.type="playback"; /* iPhone: que se oiga aunque esté en silencio */
    }catch(e){ contexto=null; }
  }
  /* Devuelve el sonido de una frase, o null si no está grabada o no se pudo bajar */
  async function sonidoDe(texto){
    const x=indice&&contexto&&indice.lineas[claveVoz(texto)]; if(!x) return null;
    const nombre=indice.paquetes[x[0]];
    try{
      if(!paquetes[nombre]) paquetes[nombre]=fetch("./voz/"+nombre).then(r=>{ if(!r.ok) throw 0; return r.arrayBuffer(); });
      const todo=await paquetes[nombre];
      return await new Promise((si,no)=>{ const p=contexto.decodeAudioData(todo.slice(x[1],x[1]+x[2]),si,no); if(p&&p.catch) p.catch(no); });
    }catch(e){ delete paquetes[nombre]; return null; }
  }
  /* Hace sonar una frase y avisa cuando termina */
  function sonar(sonido){
    return new Promise(listo=>{
      const n=contexto.createBufferSource(), g=contexto.createGain();
      n.buffer=sonido; g.gain.value=VOLUMEN; n.connect(g); g.connect(contexto.destination);
      n.onended=listo; sonando={n,g}; n.start();
    });
  }

  /* ---------- La voz del teléfono, de repuesto ---------- */
  /* Elige la más natural en español (la misma regla de js/respira.js); si no, cualquiera en español */
  function vozEspanol(){
    if(window.vozMasNatural){ const v=window.vozMasNatural(); if(v) return v; }
    return voz.getVoices().find(v=>/^es/i.test(v.lang))||null;
  }
  function decirTelefono(l){
    return new Promise(listo=>{
      if(!voz){ listo(); return; }
      const u=new SpeechSynthesisUtterance(l), v=vozEspanol();
      u.lang=v?v.lang:"es-CL"; if(v) u.voice=v; u.rate=0.95;
      u.onend=u.onerror=listo; voz.speak(u);
    });
  }

  /* ---------- Leer y detener ---------- */
  function callar(){
    turno++;
    if(voz) voz.cancel();
    /* Baja el volumen en una décima de segundo, para que no se corte en seco */
    if(sonando){ try{ const t=contexto.currentTime; sonando.g.gain.setValueAtTime(VOLUMEN,t); sonando.g.gain.linearRampToValueAtTime(0,t+.09); sonando.n.stop(t+.1); }catch(e){} sonando=null; }
  }
  function detener(){
    callar();
    if(leyendo){ const b=leyendo.querySelector(":scope > .leer"); if(b){ b.innerHTML=dibujo("escuchar"); b.setAttribute("aria-label","Escuchar esta parte"); } }
    leyendo=null;
  }
  /* Otras partes de la app que usan la voz (js/respira.js) la llaman para que el botón de escuchar no quede pegado en "detener" */
  window.detenerLectura=detener;
  /* La respiración guiada pide sus frases aquí. prepararVoz va en el toque que la abre; decirGrabado devuelve false si no la tiene */
  window.prepararVoz=(textos)=>{ abrirAudio(); pedirIndice().then(()=>{ if(indice&&textos&&textos[0]) sonidoDe(textos[0]); }); };
  window.decirGrabado=texto=>{
    if(!indice||!contexto||!indice.lineas[claveVoz(texto)]) return false;
    detener(); const mio=turno;
    sonidoDe(texto).then(s=>{ if(mio!==turno) return; if(s) sonar(s); else decirTelefono(texto); });
    return true;
  };
  async function leer(card,boton){
    if(leyendo===card){ detener(); return; } /* Tocar de nuevo la misma tarjeta la detiene */
    detener();
    const lineas=textoDe(card); if(!lineas.length) return;
    leyendo=card; boton.innerHTML=dibujo("parar"); boton.setAttribute("aria-label","Detener la lectura");
    const mio=turno; abrirAudio();
    await pedirIndice(); if(mio!==turno) return;
    /* Si casi nada está grabado (una carta escrita por la persona), lee todo la voz del teléfono, para no saltar de una voz a otra */
    const largo=l=>l.reduce((s,x)=>s+x.length,0), grabadas=indice?lineas.filter(l=>indice.lineas[claveVoz(l)]):[];
    const usar=largo(grabadas)>=largo(lineas)/2;
    let siguiente=usar?sonidoDe(lineas[0]):null;
    for(let i=0;i<lineas.length;i++){
      const sonido=usar?await siguiente:null; if(mio!==turno) return;
      if(usar&&i+1<lineas.length) siguiente=sonidoDe(lineas[i+1]); /* la próxima se prepara mientras suena esta */
      if(sonido) await sonar(sonido); else await decirTelefono(lineas[i]);
      if(mio!==turno) return;
      await new Promise(r=>setTimeout(r,280)); if(mio!==turno) return; /* un respiro entre frases */
    }
    detener();
  }
  /* Un botón por tarjeta. Solo las tarjetas de primer nivel, para no leer lo mismo dos veces. */
  document.querySelectorAll(".card").forEach(card=>{
    if(card.parentElement.closest(".card")) return;
    if(!card.querySelector("p,h2,li,.contact")) return; /* sin texto que leer (el buscador), no hace falta el botón */
    const b=document.createElement("button");
    b.className="leer"; b.type="button"; b.innerHTML=dibujo("escuchar"); b.setAttribute("aria-label","Escuchar esta parte");
    b.onclick=e=>{ e.stopPropagation(); leer(card,b); };
    card.classList.add("con-leer"); card.prepend(b);
  });
  /* Al cambiar de pestaña o cerrar la app, se calla */
  document.querySelectorAll('.tabs [role="tab"]').forEach(t=>t.addEventListener("click",detener));
  document.addEventListener("visibilitychange",()=>{ if(document.hidden) detener(); });
  /* También al abrir o cerrar una pantalla completa (Modo ganas, Modo calma...): lo que se leía ya no está a la vista */
  const alCambiar=new MutationObserver(()=>{ if(leyendo) detener(); });
  document.querySelectorAll(".crave").forEach(p=>alCambiar.observe(p,{attributes:true,attributeFilter:["hidden"]}));
  if(voz) voz.getVoices(); /* Pide la lista de voces de antemano: en Android llega con un pequeño atraso */
})();
