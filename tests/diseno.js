/* Revisa que los estilos usen las medidas de DESIGN.md y no números sueltos.
   Se corre con:  node tests/diseno.js   (tests/pruebas.js también lo corre) */
const fs=require("fs");
const path=require("path");
const css=fs.readFileSync(path.join(__dirname,"..","css","estilos.css"),"utf8").replace(/\/\*[\s\S]*?\*\//g,"");
/* Dibujos y animaciones: tienen medidas propias, no entran en la revisión */
const DIBUJOS=/portada|paseo|yoga|polvo|\.compa\b|mini-cactus|guirnalda|lluvia|curita|respira-pareja|perro-respira|mati-globo|mati-estado|\.gorro|\.chart|\.dot|\.cal div|mark/;
const fallas=[];
for(const [,selector,cuerpo] of css.matchAll(/([^{}]+)\{([^{}]*)\}/g)){
  if(DIBUJOS.test(selector)) continue;
  for(const linea of cuerpo.split(";")){
    const [propiedad,...resto]=linea.split(":"), valor=resto.join(":").trim(), p=propiedad.trim();
    const anotar=que=>fallas.push(selector.trim()+" { "+p+": "+valor+" }  "+que);
    /* Letra: de la lista. Se permiten los números gigantes (3rem o más) y los tamaños relativos (em) */
    if(p==="font-size"&&/rem|px/.test(valor)&&!valor.includes("var(")&&!(parseFloat(valor)>=3&&valor.endsWith("rem"))&&valor!=="16px") anotar("usa --letra-*");
    /* Esquinas: de la lista. Se permiten 0, círculos (50%) y 3 px de detalles */
    if(p==="border-radius"&&/\d+px/.test(valor)&&!/^3px/.test(valor)) anotar("usa --esq-*");
    /* Espacios entre cosas: de la lista. calc() y los huecos de más de 32 px (reservas de lugar) quedan libres */
    if(/^(gap|padding|margin)(-(top|bottom|left|right))?$/.test(p)&&!valor.includes("calc")&&(valor.match(/(?<![\w.-])\d+px/g)||[]).some(x=>parseInt(x)<=32)) anotar("usa --esp-*");
  }
}
if(fallas.length){ console.error("Medidas sueltas en css/estilos.css (ver DESIGN.md):\n  "+fallas.join("\n  ")); process.exitCode=1; }
else console.log("OK: los estilos usan las medidas de DESIGN.md.");
