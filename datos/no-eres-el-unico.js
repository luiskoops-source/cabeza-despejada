/* No eres el único: lo que cuenta el salchicha cuando cruza la pantalla (js/paseo.js) y en su visita de la esquina.
   Personas conocidas que contaron en público su recuperación, historia de cómo la gente se ayudó a dejar, y datos.
   Reglas: solo cosas verdaderas y que la persona contó en público; nunca cómo consumía ni detalles que lo hagan atractivo;
   la fama no es el punto: el punto es que mucha gente pasó por esto y salió. Textos cortos (se leen en unos segundos).
   tipo: "persona", "historia" o "dato". f: de dónde sale (se muestra chiquito debajo).
   Revisado contra fuentes en octubre de 2026 (y las siete nuevas en diciembre de 2026): si una persona vuelve a consumir y lo cuenta en público, su entrada se quita. */
window.NO_ERES_EL_UNICO=[
  {tipo:"persona", t:"Elton John dejó el alcohol y la cocaína en 1990. Lleva más de 30 años sin consumir y ha contado que pedir ayuda le salvó la vida.", f:"Elton John, autobiografía «Yo» (2019) y redes sociales (2020)"},
  {tipo:"persona", t:"Robert Downey Jr. estuvo preso y pasó varias veces por rehabilitación por drogas. Lo dejó en julio de 2003 y lleva más de 20 años sin consumir.", f:"Entrevistas del actor"},
  {tipo:"persona", t:"Eric Clapton dejó la heroína y después el alcohol. Sobrio desde 1987, años después fundó un centro de tratamiento en la isla de Antigua.", f:"Eric Clapton, autobiografía (2007) y ericclapton.com"},
  {tipo:"persona", t:"Anthony Hopkins dejó de beber en diciembre de 1975. Lleva décadas sin tomar y anima a los más jóvenes a pedir ayuda.", f:"Anthony Hopkins, video en redes sociales (2020)"},
  {tipo:"persona", t:"Stephen King tuvo una adicción al alcohol y la cocaína. Su familia lo enfrentó hacia 1987 y lo dejó. Después escribió que creer que la droga ayuda a crear es un mito.", f:"Stephen King, «Mientras escribo» (2000)"},
  {tipo:"persona", t:"Jamie Lee Curtis fue adicta a analgésicos durante unos diez años, después de una operación. Está sobria desde 1999 y dice que es lo que más le enorgullece.", f:"Revista People (2018)"},
  {tipo:"persona", t:"Samuel L. Jackson entró a rehabilitación por drogas en 1991. Salió y a los pocos días empezó a filmar; después llegaron sus papeles más conocidos.", f:"The Hollywood Reporter (2019)"},
  {tipo:"persona", t:"Daniel Radcliffe dejó el alcohol después de un par de intentos, desde 2010. Contó que bebía para sobrellevar la fama, que le llegó siendo muy joven.", f:"Daniel Radcliffe, entrevistas en GQ (2011) y Off Camera (2019)"},
  {tipo:"persona", t:"Eminem tuvo una sobredosis que casi lo mata a fines de 2007. Está sobrio desde el 20 de abril de 2008 y cada año celebra la fecha en público con su ficha de aniversario.", f:"Publicaciones del artista (2018 a 2024), reportadas por CBS News y Global News"},
  {tipo:"persona", t:"Bradley Cooper dejó el alcohol y la cocaína en 2004, a los 29 años. Cuenta que todo empezó cuando un amigo se atrevió a tener con él una conversación difícil.", f:"The Hollywood Reporter (2012), GQ (2013) y podcast SmartLess (2022)"},
  {tipo:"persona", t:"Rob Lowe entró a tratamiento el 10 de mayo de 1990, a los 26 años, después de no contestarle el teléfono a su mamá en una emergencia familiar. Lleva más de 30 años sobrio.", f:"Entrevistas y publicaciones del actor por sus aniversarios"},
  {tipo:"persona", t:"Edie Falco, de «Los Soprano», dejó de beber a los 29 años. Cuenta que un día se despertó y vio que había dejado la puerta de su casa abierta: ahí supo que tenía que parar.", f:"NPR (2014) y The Daily Beast (2010)"},
  {tipo:"persona", t:"Anthony Kiedis, cantante de Red Hot Chili Peppers, pasó años entrando y saliendo de la adicción. Está limpio desde el 24 de diciembre de 2000 y lo contó en su libro «Scar Tissue».", f:"Anthony Kiedis, «Scar Tissue» (2004)"},
  {tipo:"persona", t:"Tony Adams, capitán del Arsenal y de Inglaterra, dejó el alcohol en 1996 y jugó sus últimos seis años sobrio. En 2000 fundó Sporting Chance, una clínica para deportistas con adicciones.", f:"Tony Adams, «Addicted» (1998) y Sporting Chance"},
  {tipo:"persona", t:"Chris Herren jugó en la NBA y perdió casi todo por la adicción. Está limpio desde el 1 de agosto de 2008 y hoy da charlas en colegios y dirige una fundación que ayuda a entrar a tratamiento.", f:"Herren Project, herrenproject.org"},
  {tipo:"historia", t:"En 1935, dos hombres que luchaban con el alcohol se juntaron a conversar en Akron, Estados Unidos. De eso nació Alcohólicos Anónimos, que hoy está en más de 180 países.", f:"Alcohólicos Anónimos, aa.org"},
  {tipo:"historia", t:"En 1840, seis amigos que bebían de más se prometieron dejarlo juntos en Baltimore. Su idea, que uno que ya pasó por eso ayuda al que empieza, sigue viva hoy.", f:"Papers of Abraham Lincoln, Sociedad Washingtoniana"},
  {tipo:"historia", t:"Narcóticos Anónimos nació en 1953 en California, para personas con adicción a cualquier droga. Hoy tiene miles de reuniones cada semana en más de cien países.", f:"Narcóticos Anónimos, na.org"},
  {tipo:"dato", t:"En Chile, el fono 1412 de SENDA es gratis, anónimo y confidencial, y atiende las 24 horas, todos los días. Contestan profesionales que orientan sin pedir tus datos.", f:"SENDA, Ventanilla Única Social del Gobierno de Chile"},
  {tipo:"dato", t:"En Estados Unidos, cerca de 1 de cada 10 adultos dice haber superado un problema importante con el alcohol u otras drogas. Son más de 20 millones de personas.", f:"Kelly y otros, Drug and Alcohol Dependence (2017)"},
  {tipo:"dato", t:"Entre 40 y 60 de cada 100 personas en tratamiento por una adicción recaen alguna vez, algo parecido a lo que pasa con el asma o la presión alta. Recaer no es fracasar.", f:"NIDA, «Las drogas, el cerebro y la conducta»"},
  {tipo:"dato", t:"Un gran estudio en Estados Unidos estimó que la mayoría de quienes tienen dependencia del alcohol, el cannabis o la cocaína la superan con el tiempo, aunque a veces toma años.", f:"López-Quintero y otros, revista Addiction (2011)"},
  {tipo:"dato", t:"Las ganas son como una ola: suben, llegan a un máximo y bajan. Mirarlas pasar sin seguirlas es una técnica que se enseña en terapia para prevenir recaídas.", f:"Marlatt y Bowen, prevención de recaídas basada en mindfulness"}
];
