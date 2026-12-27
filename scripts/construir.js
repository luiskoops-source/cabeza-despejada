/* Construye la versión de un solo archivo (dist/cabeza-despejada.html) para publicarla como artefacto en claude.ai.
   Toma index.html y mete adentro el CSS y los JS, en el mismo orden en que se cargan.
   Se corre con:  node scripts/construir.js */
const fs=require("fs");
const path=require("path");
const raiz=path.join(__dirname,"..");
const leer=p=>fs.readFileSync(path.join(raiz,p),"utf8");

let html=leer("index.html");
/* 1. Hoja de estilos → <style> en línea. Las tipografías (fuentes/*.woff2) se meten adentro como texto base64,
   porque la versión de un solo archivo no tiene carpetas al lado */
const css=leer("css/estilos.css").replace(/url\("\.\.\/fuentes\/([^"]+)"\)/g,(m,f)=>'url("data:font/woff2;base64,'+fs.readFileSync(path.join(raiz,"fuentes",f)).toString("base64")+'")');
html=html.replace('<link rel="stylesheet" href="css/estilos.css">',"<style>\n"+css+"</style>");
/* 1b. Las líneas de app instalable (manifest, ícono) no aplican dentro de claude.ai */
html=html.replace(/<link rel="manifest"[^>]*>\n?/,"").replace(/<link rel="apple-touch-icon"[^>]*>\n?/,"");
/* 2. Cada <script src="..."> → su contenido en línea */
html=html.replace(/<script src="([^"]+)"><\/script>/g,(m,src)=>"<script>\n"+leer(src)+"\n</script>");
/* 2b. El service worker tampoco aplica dentro de claude.ai (se filtra después de pegar los scripts) */
html=html.split("\n").filter(l=>!l.includes("navigator.serviceWorker.register")).join("\n");
/* 3. El artefacto pone su propio esqueleto: quitamos doctype, html, head y body, y dejamos el <title> primero */
const titulo='<title>Cabeza Despejada</title>';
html=html.replace(/<!doctype html>\s*<html[^>]*>\s*<head>[\s\S]*?<\/head>\s*<body>/i,m=>{
  const estilos=m.match(/<style>[\s\S]*?<\/style>/)[0];
  return titulo+"\n"+estilos;
}).replace(/<\/body>\s*<\/html>\s*$/i,"");

fs.mkdirSync(path.join(raiz,"dist"),{recursive:true});
fs.writeFileSync(path.join(raiz,"dist/cabeza-despejada.html"),html);
/* La carpeta voz/ va aparte, al lado: son muchas grabaciones para meterlas dentro del archivo. Sin ella, lee la voz del teléfono */
console.log("Listo: dist/cabeza-despejada.html ("+Math.round(html.length/1024)+" KB)");
