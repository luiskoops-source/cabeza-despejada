/* Datos freak: artistas y sustancias (tarjeta en Saber, js/app.js renderArtistas).
   Casos públicos y documentados (informes forenses, fiscalías o lo que el propio artista contó), contados con nuestras palabras.
   Tono: informar sin morbo y sin glorificar. Nunca cómo se consume ni cantidades para consumir.
   Cada caso: n (nombre), a (años), d (el dato freak), e (lo que enseña), f (fuente: n nombre, u enlace).
   Los estudios van aparte, arriba de los casos. Los que salieron van al final, para cerrar con esperanza. */
window.ARTISTAS={
  estudios:[
    {t:"El \"club de los 27\" es un mito",
     b:"Un estudio de 2011 revisó a más de mil músicos famosos y no encontró ningún pico de muertes a los 27 años. Lo que sí encontró: entre los 20 y los 39, los músicos famosos mueren dos a tres veces más que el resto de la gente. El peligro no es una edad, es el estilo de vida.",
     f:{n:"BMJ, 2011 (Wolkewitz y otros)",u:"https://pmc.ncbi.nlm.nih.gov/articles/PMC3243755"}},
    {t:"Los solistas mueren antes que los que tocan en banda",
     b:"Otro estudio siguió a casi 1.500 estrellas de rock y pop durante 50 años. Los solistas tuvieron cerca del doble de muertes tempranas que los integrantes de bandas. Los autores creen que tener compañeros cerca protege. Y los que murieron por alcohol o drogas habían tenido, más seguido, una infancia difícil.",
     f:{n:"BMJ Open, 2012 (Bellis y otros)",u:"https://www.eurekalert.org/news-releases/861051"}}
  ],
  casos:[
    {n:"Amy Winehouse",a:"1983 a 2011",
     d:"Había dejado las drogas en 2008, pero no el alcohol. Murió después de unas tres semanas sin tomar: volvió a beber y su cuerpo ya no lo aguantaba como antes. El informe forense habló de intoxicación accidental.",
     e:"Después de un tiempo sin consumir, el cuerpo pierde la costumbre. Volver \"a lo de antes\" es justamente cuando más peligro hay.",
     f:{n:"CBS News, 2011",u:"https://www.cbsnews.com/sacramento/news/coroner-amy-winehouse-died-from-too-much-alcohol"}},
    {n:"Whitney Houston",a:"1963 a 2012",
     d:"Murió en la tina de un hotel la noche antes de los Grammy. El forense dijo que se ahogó, pero que la cocaína y una enfermedad del corazón (arterias tapadas) fueron parte de la causa, y que el consumo era de años.",
     e:"La cocaína daña el corazón en silencio. Muchas veces no hay aviso antes.",
     f:{n:"NPR, 2012",u:"https://www.npr.org/sections/thetwo-way/2012/03/22/149174735/coroner-whitney-houstons-death-ruled-accidental-drowning"}},
    {n:"Elvis Presley",a:"1935 a 1977",
     d:"Todo lo que tomaba era recetado. Solo en los primeros ocho meses de 1977, su médico le firmó más de 10.000 dosis de estimulantes, calmantes y opioides. Años después, a ese médico le quitaron la licencia.",
     e:"Que algo venga de una farmacia no lo hace seguro. Las pastillas también enganchan.",
     f:{n:"PBS NewsHour",u:"https://www.pbs.org/newshour/health/elvis-addiction-was-the-perfect-prescription-for-an-early-death"}},
    {n:"Prince",a:"1958 a 2016",
     d:"Creía que estaba tomando un analgésico común para el dolor. Las pastillas eran falsas, una copia exacta, y tenían fentanilo. La fiscalía concluyó que, con toda probabilidad, él no sabía lo que tomaba.",
     e:"Lo que te pasan no siempre es lo que dicen. Ni siquiera una pastilla que se ve \"de farmacia\".",
     f:{n:"NBC News, 2018",u:"https://nbcnews.com/news/us-news/no-criminal-charges-prince-s-overdose-death-prosecutor-announces-n867491"}},
    {n:"Philip Seymour Hoffman",a:"1967 a 2014",
     d:"Ganador del Óscar. Estuvo 23 años sin consumir, recayó y murió menos de dos años después. El informe habló de una mezcla de varias drogas.",
     e:"La adicción no se borra con los años: se cuida todos los días. Y mezclar sustancias multiplica el riesgo.",
     f:{n:"Time, 2014",u:"https://time.com/10836/philip-seymour-hoffman-died-of-toxic-drug-mix-medical-examiner-says"}},
    {n:"Eminem",a:"Vive",salio:true,
     d:"En diciembre de 2007 casi muere: tomó unas pastillas que le dieron como si fueran otras, y eran metadona. Los médicos le dijeron que estuvo a unas dos horas de morir. Está sin consumir desde el 20 de abril de 2008.",
     e:"Tocar fondo no es el final. Él dice que empezó a tratar la sobriedad como un superpoder.",
     f:{n:"Global News, 2020",u:"https://globalnews.ca/news/6847339/eminem-12-years-sober/amp"}},
    {n:"Elton John",a:"Vive",salio:true,
     d:"Llamaba a la cocaína su \"peor mejor amiga\". El 29 de julio de 1990 se internó en un hospital de Chicago y desde ese día está sobrio. Después ayudó a otros artistas a salir, Eminem entre ellos.",
     e:"Él dice que la frase que le cambió la vida fue de tres palabras: \"necesito ayuda\".",
     f:{n:"CBS News, 2020",u:"https://www.cbsnews.com/news/elton-john-30-years-of-sobriety-says-he-would-be-dead-if-he-didnt-ask-for-help/"}}
  ]
};
