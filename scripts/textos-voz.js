/* Junta todas las frases que lee el botón de escuchar y las guarda en una lista para grabarlas (scripts/grabar-voz.py).
   Abre la app en un navegador, recorre los próximos días (hay textos que cambian cada día) y pregunta a js/escuchar.js qué leería.
   Usa datos de ejemplo: nunca entra nada escrito por una persona.
   Se corre con:  node scripts/textos-voz.js [días]      Deja: dist/textos-voz.json  */
const { chromium }=require("playwright");
const http=require("http"), fs=require("fs"), path=require("path");
const raiz=path.join(__dirname,".."), dias=Number(process.argv[2])||30;
/* Tarjetas que no vale la pena grabar: números de la persona y el historial de versiones */
const FUERA=["wkClean","saved","chart","cal","historialCambios","patterns"];
/* Lo primero en grabarse: ayuda, momentos de ganas y noche */
const orden=(pantalla,id)=>pantalla==="s-ayuda"||!pantalla||pantalla==="s-noche"?0:pantalla==="s-hoy"&&id!=="historiaCard"?1:/siRecaiste|noRecaer|descubren|familia|limites|comunidades|quiz|daily/.test(id)?2:3;
(async()=>{
  const servidor=http.createServer((q,r)=>{
    const f=path.join(raiz,decodeURIComponent(q.url.split("?")[0]).replace(/\/$/,"/index.html"));
    if(!f.startsWith(raiz)||!fs.existsSync(f)){ r.writeHead(404); r.end(); return; }
    r.setHeader("Content-Type",{".html":"text/html",".js":"text/javascript",".css":"text/css",".json":"application/json",".svg":"image/svg+xml"}[path.extname(f)]||"application/octet-stream");
    r.end(fs.readFileSync(f));
  }).listen(0);
  const url="http://localhost:"+servidor.address().port+"/index.html";
  const nav=await chromium.launch(process.env.CHROME?{executablePath:process.env.CHROME,args:["--no-sandbox"]}:{});
  const frases=new Map();
  for(let i=0;i<dias;i++){
    const c=await nav.newContext({viewport:{width:360,height:780},timezoneId:"America/Santiago",locale:"es-CL",serviceWorkers:"block"}), p=await c.newPage();
    const dia=new Date(); dia.setDate(dia.getDate()+i); dia.setHours(12);
    await p.clock.setFixedTime(dia);
    await p.route(/^https?:\/\/(?!localhost)/,r=>r.abort());
    await p.goto(url);
    const leer=()=>p.evaluate(FUERA=>{
      /* Se muestra todo: pantallas, plegables y pantallas completas escondidas */
      document.querySelectorAll(".screen,.crave").forEach(s=>{ s.hidden=false; s.style.display="block"; });
      const o=[];
      document.querySelectorAll(".card.con-leer").forEach(card=>{
        for(let e=card;e&&e!==document.body;e=e.parentElement){ e.hidden=false; if(e.tagName==="DETAILS") e.open=true; if(getComputedStyle(e).display==="none") e.style.display="block"; }
        if(FUERA.some(id=>card.id===id||card.querySelector("#"+id))) return;
        const id=card.id||(card.querySelector("[id]")||{}).id||"", s=card.closest(".screen"), pantalla=s?s.id:"";
        const cerrado=window.textosVoz.textoDe(card);
        card.querySelectorAll("details").forEach(d=>{ d.open=true; });
        cerrado.concat(window.textosVoz.textoDe(card)).forEach(t=>o.push([pantalla,id,window.textosVoz.claveVoz(t),t]));
      });
      /* Solo quiero dormir muestra un paso a la vez: la lista completa sale de js/app.js (DORMIR) */
      (window.FRASES_DORMIR||[]).forEach(t=>o.push(["s-noche","dormir",window.textosVoz.claveVoz(t),t]));
      (window.FRASES_RESPIRA||[]).forEach(t=>o.push(["s-ayuda","respira",window.textosVoz.claveVoz(t),t]));
      return o;
    },FUERA);
    let todo=i===0?await leer():[]; /* la bienvenida, antes de empezar */
    if(i===0) await p.reload();
    if(await p.isVisible("#welcome")){ await p.selectOption("#welcomeSust","cocaina"); await p.fill("#welcomeDay0","2026-12-01"); await p.check("#welcomeEdad"); await p.click("#welcomeGo"); await p.waitForTimeout(150); }
    todo=todo.concat(await leer());
    if(i===0){ /* Volver a empezar solo existe después de registrar un consumo: se anota uno de ejemplo, con todos los cuidados hechos, para leer la tarjeta completa */
      await p.evaluate(()=>{ const s=JSON.parse(localStorage.getItem("cd.v1")), a=new Date(), hoy=a.toLocaleDateString("sv-SE");
        s.inicio=s.day0; s.day0=hoy; s.events=[{type:"relapse",ts:a.toISOString(),did:"",trig:""}]; s.volverDia=hoy; s.volverOk=["noseguir","comer","dormir","hablar","contacto","anotar","separar","bajon"]; localStorage.setItem("cd.v1",JSON.stringify(s)); });
      await p.reload(); todo=todo.concat(await leer());
    }
    for(const [pantalla,id,k,t] of todo){
      if(!/\p{L}{2}/u.test(t)&&!/^(\*4141|1412|1455|131|133|149|600 360 7777)$/.test(t)) continue; /* de los números sueltos, solo los teléfonos de ayuda */
      if(id==="cuentanCard"&&i>=7&&!frases.has(k)) continue; /* las historias que rotan son muy largas: se graban las de la semana */
      if(!frases.has(k)) frases.set(k,{k,t,o:orden(pantalla,id),id,dia:i});
    }
    await c.close();
  }
  await nav.close(); servidor.close();
  const lista=[...frases.values()].sort((a,b)=>a.o-b.o);
  fs.mkdirSync(path.join(raiz,"dist"),{recursive:true});
  fs.writeFileSync(path.join(raiz,"dist/textos-voz.json"),JSON.stringify(lista,null,1));
  const n=o=>lista.filter(x=>x.o===o);
  console.log(lista.length+" frases. Por orden: "+[0,1,2,3].map(o=>n(o).length+" ("+n(o).reduce((s,x)=>s+x.t.length,0)+" letras)").join(", "));
})();
