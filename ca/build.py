# Genera ca/index.html y ca/empresas/index.html a partir de las paginas en castellano: `python3 ca/build.py`
# Si cambia el texto en castellano, se actualiza aqui la pareja y se vuelve a lanzar.
# Falla en alto si una frase ya no existe, para que no quede nada sin traducir sin darse cuenta.
from pathlib import Path

root = Path(__file__).resolve().parent.parent

# (castellano, catala). Primero frases largas, luego terminos sueltos.
INDEX = [
    # head
    ('<html lang="es">', '<html lang="ca">'),
    ('<link rel="canonical" href="https://flyandgrow.es/">', '<link rel="canonical" href="https://flyandgrow.es/ca/">'),
    ('<meta property="og:url" content="https://flyandgrow.es/">', '<meta property="og:url" content="https://flyandgrow.es/ca/">'),
    ('Gratis. Empresas del sector aeronáutico, charlas y Entrevistas Express en el día. 5 de mayo de 2027, Campus Sabadell (UAB).',
     'Gratuït. Empreses del sector aeronàutic, xerrades i Entrevistes Express el mateix dia. 5 de maig de 2027, Campus Sabadell (UAB).'),
    ('Fly and Grow Sabadell es el congreso aeronáutico universitario de la UAB. 5 de mayo de 2027: empresas del sector, ponencias y Entrevistas Express. Gratis para estudiantes.',
     'Fly and Grow Sabadell és el congrés aeronàutic universitari de la UAB. 5 de maig de 2027: empreses del sector, ponències i Entrevistes Express. Gratuït per a estudiants.'),
    ('Fly & Grow Sabadell | Congreso Aeronáutico de la UAB 2027', 'Fly & Grow Sabadell | Congrés Aeronàutic de la UAB 2027'),
    ('Fly & Grow Sabadell | Congreso Aeronáutico Universitario UAB', 'Fly & Grow Sabadell | Congrés Aeronàutic Universitari UAB'),
    ('Fly & Grow Sabadell, 5 de mayo de 2027, 15:00, Campus Sabadell', 'Fly & Grow Sabadell, 5 de maig de 2027, 15:00, Campus Sabadell'),
    ('2º Congreso Aeronáutico Universitario, organizado por estudiantes del Grau en Gestió Aeronàutica de la UAB (Campus Sabadell).',
     '2n Congrés Aeronàutic Universitari, organitzat per estudiants del Grau en Gestió Aeronàutica de la UAB (Campus Sabadell).'),
    # rutas relativas (la pagina vive un nivel mas abajo)
    ('src="assets/', 'src="../assets/'),
    ('srcset="assets/', 'srcset="../assets/'),
    (', assets/fotos/', ', ../assets/fotos/'),
    ('alt="IVAO España"', 'alt="IVAO Espanya"'),
    ('https://flyandgrow.es/assets/og-2027.png', 'https://flyandgrow.es/assets/og-2027-ca.png'),
    ('href="assets/', 'href="../assets/'),
    ('href="/entrevistas/"', 'href="/entrevistas/?l=ca"'),
    ('La noticia en la web de la UAB', 'La notícia al web de la UAB'),
    # selector de idioma
    ('<a href="ca/" lang="ca" hreflang="ca" class="nav-lang">Català</a>', '<a href="../" lang="es" hreflang="es" class="nav-lang">Castellano</a>'),
    ('<a href="ca/" lang="ca" hreflang="ca" class="menu-lang">Català</a>', '<a href="../" lang="es" hreflang="es" class="menu-lang">Castellano</a>'),
    # hero
    ('2º Congreso Aeronáutico Universitario de la UAB. Empresas del sector, charlas y Entrevistas Express, gratis para estudiantes de cualquier grado.',
     '2n Congrés Aeronàutic Universitari de la UAB. Empreses del sector, xerrades i Entrevistes Express, gratuït per a estudiants de qualsevol grau.'),
    ('<span class="lbl">Fecha</span><span class="val">05 MAY 2027</span>', '<span class="lbl">Data</span><span class="val">05 MAI 2027</span>'),
    ('<span class="lbl">Lugar</span>', '<span class="lbl">Lloc</span>'),
    ('>Días<', '>Dies<'),
    ('>Horas<', '>Hores<'),
    ('El congreso es hoy. Te esperamos en el Campus Sabadell.',
     "El congrés és avui. T'esperem al Campus Sabadell."),
    # sobre
    ('Del aula al hangar', "De l'aula a l'hangar"),
    ('Lo organizan estudiantes del Grau en Gestió Aeronàutica de la UAB, una titulación prácticamente única en España. Su objetivo es reunir a las empresas del sector con quienes se están formando para trabajar en él, a través de stands, ponencias, Entrevistas Express y una simulación de control aéreo en directo con IVAO España.',
     "L'organitzen estudiants del Grau en Gestió Aeronàutica de la UAB, una titulació pràcticament única a Espanya. El seu objectiu és reunir les empreses del sector amb qui s'està formant per treballar-hi, a través d'estands, ponències, Entrevistes Express i una simulació de control aeri en directe amb IVAO Espanya."),
    ('Abierto a estudiantes de cualquier universidad o grado.', 'Obert a estudiants de qualsevol universitat o grau.'),
    ('Entidades del sector en la 1ª edición', 'Entitats del sector a la 1a edició'),
    ('Asistentes en la 1ª edición', 'Assistents a la 1a edició'),
    ('Entrada, con inscripción previa', 'Entrada, amb inscripció prèvia'),
    # galeria
    ('Así fue la 1ª edición', 'Així va ser la primera edició'),
    ('150 asistentes y 8 entidades del sector en una jornada en el Campus Sabadell.',
     '150 assistents i 8 entitats del sector en una jornada al Campus Sabadell.'),
    ('alt="Equipo organizador de Fly & Grow Sabadell con las camisetas del congreso en el hall"', 'alt="Equip organitzador de Fly & Grow Sabadell amb les samarretes del congrés al hall"'),
    ('alt="Aula llena durante la ponencia de Aena"', "alt=\"Aula plena durant la ponència d'Aena\""),
    ('alt="Pantalla de la mesa redonda Experiencias en el sector"', 'alt="Pantalla de la taula rodona Experiències en el sector"'),
    ('alt="Estudiantes y empresas en los stands del hall"', 'alt="Estudiants i empreses als estands del hall"'),
    ('alt="Estudiantes probando un simulador de vuelo con joystick"', 'alt="Estudiants provant un simulador de vol amb joystick"'),
    ('alt="Miembros de la organización a los mandos de un simulador"', "alt=\"Membres de l'organització als comandaments d'un simulador\""),
    ('alt="Pantalla de radar del control aéreo en directo con IVAO España"', "alt=\"Pantalla de radar del control aeri en directe amb IVAO Espanya\""),
    ('>Equipo organizador<', '>Equip organitzador<'),
    ('>Ponencia de Aena<', ">Ponència d'Aena<"),
    ('>Mesa redonda con exalumnos<', '>Taula rodona amb exalumnes<'),
    ('>Stands en el hall<', '>Estands al hall<'),
    ('>Simuladores de vuelo<', '>Simuladors de vol<'),
    ('>A los mandos<', ">Als comandaments<"),
    # programa
    ('>Apertura<', '>Obertura<'),
    ('Stands abiertos, ponencias de empresas en el Aula 12 y actividades lúdicas en paralelo, entre ellas el control aéreo en directo con IVAO España.',
     "Estands oberts, ponències d'empreses a l'Aula 12 i activitats lúdiques en paral·lel, entre les quals el control aeri en directe amb IVAO Espanya."),
    ('Charlas del sector', 'Xerrades del sector'),
    ('Profesionales en activo y exalumnos del grado comparten su experiencia sobre la realidad laboral del sector.',
     'Professionals en actiu i exalumnes del grau comparteixen la seva experiència sobre la realitat laboral del sector.'),
    ('Networking y Entrevistas Express', 'Networking i Entrevistes Express'),
    ('Espacio abierto de contacto con empresas y, en paralelo, entrevistas de 5 a 10 minutos con estudiantes preinscritos.',
     'Espai obert de contacte amb empreses i, en paral·lel, entrevistes de 5 a 10 minuts amb estudiants preinscrits.'),
    ('Cierre de stands', "Tancament d'estands"),
    ('Fin de la actividad de exhibición en el hall.', "Fi de l'activitat d'exhibició al hall."),
    ('Fin de la jornada', 'Fi de la jornada'),
    ('Cierre del congreso.', 'Cloenda del congrés.'),
    # atc
    ('Control aéreo en directo', 'Control aeri en directe'),
    ('Durante toda la tarde, controladores de IVAO España simulan en directo el tráfico del aeropuerto de Barcelona-El Prat (LEBL), con posiciones reales de torre y aproximación. Parte del equipo tiene también licencia ATC real.',
     "Durant tota la tarda, controladors d'IVAO Espanya simulen en directe el trànsit de l'aeroport de Barcelona-El Prat (LEBL), amb posicions reals de torre i aproximació. Part de l'equip també té llicència ATC real."),
    ('Aeropuerto simulado', 'Aeroport simulat'),
    ('Posiciones ATC', 'Posicions ATC'),
    ('Organización colaboradora', 'Organització col·laboradora'),
    # colaboradores
    ('Colaboraron en la 1ª edición', 'Van col·laborar a la primera edició'),
    ('¿Representa a una empresa del sector?',
     'Representa una empresa del sector?'),
    ('Consulte cómo participar',
     'Consulti com participar'),
    # entrevistas
    ('<b>Crea tu perfil</b> con tu correo UAB, tu curso y tu CV antes del 25 de abril.',
     "<b>Crea el teu perfil</b> amb el teu correu UAB, el teu curs i el teu CV abans del 25 d'abril."),
    ('<b>Elige empresas</b> hasta el 3 de mayo. Solo verán tu CV las que elijas.',
     "<b>Tria empreses</b> fins al 3 de maig. Només veuran el teu CV les que triïs."),
    ('<b>Entrevista</b> el día del congreso, en formato rotativo.', '<b>Entrevista</b> el dia del congrés, en format rotatiu.'),
    ('Tarjeta de embarque', "Targeta d'embarcament"),
    ('<span class="lbl">Destino</span>', '<span class="lbl">Destinació</span>'),
    ('<span class="code">Futuro</span>', '<span class="code">Futur</span>'),
    ('<span class="lbl">Pasajero</span><b>Estudiante UAB</b>', '<span class="lbl">Passatger</span><b>Estudiant UAB</b>'),
    ('<span class="lbl">Equipaje</span><b>Tu CV</b>', '<span class="lbl">Equipatge</span><b>El teu CV</b>'),
    ('<span class="lbl">Fecha</span><b>05 May 2027</b>', '<span class="lbl">Data</span><b>05 Mai 2027</b>'),
    ('<span class="lbl">Duración</span>', '<span class="lbl">Durada</span>'),
    ('data-closed="Cerrado"><span class="lbl">Embarque</span><b>Abierto</b>', 'data-closed="Tancat"><span class="lbl">Embarcament</span><b>Obert</b>'),
    ('Apúntate a las entrevistas', 'Apunta’t a les entrevistes'),
    ('Entrevistas con empresas, con correo UAB y perfil hasta el 25 de abril.', 'Entrevistes amb empreses, amb correu UAB i perfil fins al 25 d’abril.'),
    ('>Cómo funcionan<', '>Com funcionen<'),
    ('>Entrevistas<', '>Entrevistes<'),
    ('aria-label="Accesos rápidos"', 'aria-label="Accessos ràpids"'),
    ('>Crear mi perfil<', '>Crear el meu perfil<'),
    ('href="entrevistas-express/">Entrevistas Express<', 'href="entrevistes-express/">Entrevistes Express<'),
    ('href="como-llegar/">Cómo llegar<', 'href="com-arribar/">Com arribar-hi<'),
    ('href="edicion-2026/">Edición 2026<', 'href="edicio-2026/">Edició 2026<'),
    ('>Para empresas<', '>Per a empreses<'),
    ('href="aviso-legal/"', 'href="avis-legal/"'),
    ('>Aviso legal<', '>Avís legal<'),
    ('href="bases-sorteo/"', 'href="bases-sorteig/"'),
    ('>Bases del sorteo<', '>Bases del sorteig<'),
    ('href="accesibilidad/"', 'href="accessibilitat/"'),
    ('>Accesibilidad<', '>Accessibilitat<'),
    ('aria-label="Páginas"', 'aria-label="Pàgines"'),
    ('Hoy se han inscrito muchas personas: el correo de confirmación te llegará mañana.', 'Avui s’hi han inscrit moltes persones: el correu de confirmació t’arribarà demà.'),
    # faq
    ('Preguntas frecuentes', 'Preguntes freqüents'),
    ('¿Puedo asistir si no estudio en la UAB?',
     'Hi puc assistir si no estudio a la UAB?'),
    ('Sí. El congreso está abierto a estudiantes de cualquier universidad o grado; solo es necesaria la inscripción previa. Las Entrevistas Express sí requieren correo UAB.',
     'Sí. El congrés és obert a estudiants de qualsevol universitat o grau; només cal la inscripció prèvia. Les Entrevistes Express sí que requereixen correu UAB.'),
    ('¿Tiene algún coste?',
     'Té algun cost?'),
    ('No. La entrada es gratuita, con inscripción previa.',
     "No. L'entrada és gratuïta, amb inscripció prèvia."),
    ('¿Es necesario asistir toda la tarde?',
     'Cal assistir-hi tota la tarda?'),
    ('No. Puedes asistir libremente entre las 15:00 y las 20:30. Consulta el <a href="#programa">programa</a> para organizar tu visita.',
     'No. Pots assistir-hi lliurement entre les 15:00 i les 20:30. Consulta el <a href="#programa">programa</a> per organitzar la teva visita.'),
    ('¿Es necesario llevar el CV?',
     'Cal portar el CV?'),
    ('Para las Entrevistas Express se adjunta al crear el perfil. Aun así, te recomendamos llevar un par de copias impresas por si alguna empresa de los stands lo solicita.',
     "Per a les Entrevistes Express s'adjunta en crear el perfil. Tot i així, et recomanem portar-ne un parell de còpies impreses per si alguna empresa dels estands el sol·licita."),
    ('¿Hay código de vestimenta?',
     'Hi ha codi de vestimenta?'),
    ('No. Si participas en las Entrevistas Express, te recomendamos la vestimenta que llevarías a una entrevista de prácticas.',
     'No. Si participes a les Entrevistes Express, et recomanem la vestimenta que portaries a una entrevista de pràctiques.'),
    ('¿Se entrega certificado de asistencia?',
     "S'entrega certificat d'assistència?"),
    ('Sí. Quien lo solicite al final de la jornada lo recibirá por correo electrónico.',
     'Sí. Qui el sol·liciti al final de la jornada el rebrà per correu electrònic.'),
    ('¿Cómo llegar?',
     'Com arribar-hi?'),
    ("Escola d'Enginyeria de la UAB, Carrer dels Emprius 2, en el centro de Sabadell, a pocos minutos a pie de las estaciones de Renfe y FGC.",
     "Escola d'Enginyeria de la UAB, Carrer dels Emprius 2, al centre de Sabadell, a pocs minuts a peu de les estacions de Renfe i FGC."),
    ('Ver en el mapa', "Veure-ho al mapa"),
    # formulario
    ('>Nombre completo<', '>Nom complet<'),
    ('<label for="email">Email</label>', '<label for="email">Correu electrònic</label>'),
    ('Universidad / Grado', 'Universitat / Grau'),
    ('placeholder="Ej: UAB, Gestió Aeronàutica"', 'placeholder="Ex.: UAB, Gestió Aeronàutica"'),
    ('Quiero hacer Entrevistas Express', 'Vull fer Entrevistes Express'),
    ('Requiere correo UAB y preinscripción antes del 25 de abril. En el correo de confirmación encontrarás cómo crear tu perfil de candidato, necesario para optar a las entrevistas.',
     "Requereix correu UAB i preinscripció abans del 25 d'abril. Al correu de confirmació trobaràs com crear el teu perfil de candidat, necessari per optar a les entrevistes."),
    ('<h2>Reserva tu plaza</h2>', '<h2>Reserva la teva plaça</h2>'),
    ('Inscripción confirmada',
     'Inscripció confirmada'),
    ('Tu plaza para el 5 de mayo de 2027 a las 15:00 en el Campus Sabadell está confirmada. <span id="okAhora">Hemos enviado la confirmación a <b id="successEmail"></b>. Si no la recibes en unos minutos, revisa la carpeta de correo no deseado.',
     'La teva plaça per al 5 de maig de 2027 a les 15:00 al Campus Sabadell està confirmada. <span id="okAhora">Hem enviat la confirmació a <b id="successEmail"></b>. Si no la reps en uns minuts, revisa la carpeta de correu brossa.'),
    ('<b>Te falta el perfil para las Entrevistas Express.</b> Con tu correo UAB, antes del 25 de abril. Lo revisamos y después eliges empresas.',
     "<b>Et falta el perfil per a les Entrevistes Express.</b> Amb el teu correu UAB, abans del 25 d'abril. El revisem i després tries empreses."),
    ('https://calendar.google.com/calendar/render?action=TEMPLATE&amp;text=Fly%20%26%20Grow%20Sabadell%202027&amp;dates=20270505T130000Z/20270505T183000Z&amp;ctz=Europe/Madrid&amp;details=2%C2%BA%20Congreso%20Aeron%C3%A1utico%20Universitario%20de%20la%20UAB.%20Una%20tarde%20con%20empresas%20del%20sector%20aeron%C3%A1utico%2C%20ponencias%2C%20mesa%20redonda%20con%20exalumnos%2C%20control%20a%C3%A9reo%20en%20directo%20con%20IVAO%20Espa%C3%B1a%20y%20Entrevistas%20Express.%0A%0APrograma%3A%0A15%3A00%20Apertura%3A%20stands%20y%20ponencias%0A17%3A30%20Charlas%20del%20sector%0A19%3A30%20Networking%20y%20Entrevistas%20Express%0A20%3A30%20Fin%20de%20la%20jornada%0A%0ALugar%3A%20Escola%20d%27Enginyeria%20UAB%2C%20Carrer%20dels%20Emprius%202%2C%2008202%20Sabadell%0AC%C3%B3mo%20llegar%3A%20https%3A//maps.app.goo.gl/AoXZpFzdLGN8G7he6%0A%0ASi%20vas%20a%20las%20Entrevistas%20Express%2C%20trae%20un%20par%20de%20CV%20impresos.%0AM%C3%A1s%20info%3A%20https%3A//flyandgrow.es%0A%0ANos%20vemos%20en%20pista.&amp;location=Escola%20d%27Enginyeria%20UAB%2C%20Carrer%20dels%20Emprius%202%2C%2008202%20Sabadell', 'https://calendar.google.com/calendar/render?action=TEMPLATE&amp;text=Fly%20%26%20Grow%20Sabadell%202027&amp;dates=20270505T130000Z/20270505T183000Z&amp;ctz=Europe/Madrid&amp;details=2n%20Congr%C3%A9s%20Aeron%C3%A0utic%20Universitari%20de%20la%20UAB.%20Una%20tarda%20amb%20empreses%20del%20sector%20aeron%C3%A0utic%2C%20pon%C3%A8ncies%2C%20taula%20rodona%20amb%20exalumnes%2C%20control%20aeri%20en%20directe%20amb%20IVAO%20Espanya%20i%20Entrevistes%20Express.%0A%0APrograma%3A%0A15%3A00%20Obertura%3A%20estands%20i%20pon%C3%A8ncies%0A17%3A30%20Xerrades%20del%20sector%0A19%3A30%20Networking%20i%20Entrevistes%20Express%0A20%3A30%20Fi%20de%20la%20jornada%0A%0ALloc%3A%20Escola%20d%27Enginyeria%20UAB%2C%20Carrer%20dels%20Emprius%202%2C%2008202%20Sabadell%0ACom%20arribar-hi%3A%20https%3A//maps.app.goo.gl/AoXZpFzdLGN8G7he6%0A%0ASi%20vas%20a%20les%20Entrevistes%20Express%2C%20porta%20un%20parell%20de%20CV%20impresos.%0AM%C3%A9s%20info%3A%20https%3A//flyandgrow.es/ca/%0A%0AEns%20veiem%20a%20pista.&amp;location=Escola%20d%27Enginyeria%20UAB%2C%20Carrer%20dels%20Emprius%202%2C%2008202%20Sabadell'),
    ('href="../assets/flyandgrow-2027.ics" download="flyandgrow-2027.ics"', 'href="../assets/flyandgrow-2027-ca.ics" download="flyandgrow-2027.ics"'),
    ('Confirmar inscripción', 'Confirmar la inscripció'),
    # js
    ("'Cerrar menú' : 'Abrir menú'", "'Tanca el menú' : 'Obre el menú'"),
    ('aria-label="Abrir menú"', 'aria-label="Obre el menú"'),
    ("'Enviando...'", "'Enviant...'"),
    ("'Revisa el nombre y el email: alguno no es válido o es demasiado largo.'",
     "'Revisa el nom i el correu: algun no és vàlid o és massa llarg.'"),
    ("'No se ha podido enviar la inscripción. Vuelve a intentarlo en unos minutos o escríbenos a ",
     "'No s\\'ha pogut enviar la inscripció. Torna-ho a provar d\\'aquí a uns minuts o escriu-nos a "),
    # botones y nav (al final, son trozos cortos que aparecen varias veces)
    ('Inscríbete gratis', 'Inscriu-te gratis'),
    ('>Empresas<', '>Empreses<'),
    ('>Compartir por WhatsApp<', '>Compartir per WhatsApp<'),
    ('https://wa.me/?text=Me%20he%20inscrito%20en%20Fly%20%26%20Grow%20Sabadell%2C%20el%20congreso%20aeron%C3%A1utico%20universitario%20de%20la%20UAB%3A%20mi%C3%A9rcoles%205%20de%20mayo%2C%2015%3A00%2C%20Campus%20Sabadell.%20La%20entrada%20es%20gratuita%3A%20https%3A//flyandgrow.es', 'https://wa.me/?text=M%27he%20inscrit%20a%20Fly%20%26%20Grow%20Sabadell%2C%20el%20congr%C3%A9s%20aeron%C3%A0utic%20universitari%20de%20la%20UAB%3A%20dimecres%205%20de%20maig%2C%2015%3A00%2C%20Campus%20Sabadell.%20L%27entrada%20%C3%A9s%20gratu%C3%AFta%3A%20https%3A//flyandgrow.es/ca/'),
    ('data-tpl="Ya hay {n} estudiantes inscritos."', 'data-tpl="Ja hi ha {n} estudiants inscrits."'),
    ('>Política de privacidad<', '>Política de privacitat<'),
    ('data-wa="Me he inscrito en Fly & Grow Sabadell, el congreso aeronáutico universitario de la UAB: miércoles 5 de mayo, 15:00, Campus Sabadell. La entrada es gratuita: {url}"',
     'data-wa="M\'he inscrit a Fly & Grow Sabadell, el congrés aeronàutic universitari de la UAB: dimecres 5 de maig, 15:00, Campus Sabadell. L\'entrada és gratuïta: {url}"'),
    ('>Invita a tus compañeros<', '>Convida els teus companys<'),
    ('Si se inscriben tres personas con tu enlace personal, participarás en el sorteo de premios de Fly &amp; Grow Sabadell.',
     "Si s'inscriuen tres persones amb el teu enllaç personal, participaràs en el sorteig de premis de Fly &amp; Grow Sabadell."),
    ('data-ok="Copiado">Copiar<', 'data-ok="Copiat">Copiar<'),
    ('<span class="lbl">Cierre de embarque</span>', "<span class=\"lbl\">Tancament d'embarcament</span>"),
    ('>Hasta el 25 de abril<', ">Fins al 25 d'abril<"),
    ('Entrevistas de 5 a 10 minutos con empresas del sector el mismo día del congreso. Sube tu CV, elige empresas y espera a que te elijan. <b>Sin perfil no hay entrevista.</b>',
     "Entrevistes de 5 a 10 minuts amb empreses del sector el mateix dia del congrés. Puja el teu CV, tria empreses i espera que et triïn. <b>Sense perfil no hi ha entrevista.</b>"),
    ('data-left="Quedan {n} días para el cierre" data-one="Queda 1 día" data-today="Último día" data-closed="Embarque cerrado"',
     'data-left="Queden {n} dies per al tancament" data-one="Queda 1 dia" data-today="Últim dia" data-closed="Embarcament tancat"'),
    ('Sujeta a un mínimo de preinscripciones y a las plazas que ofrezca cada empresa.', 'Subjecta a un mínim de preinscripcions i a les places que ofereixi cada empresa.'),
    ('<span class="lbl">Abierto a</span><span class="val">Cualquier grado</span>', '<span class="lbl">Obert a</span><span class="val">Qualsevol grau</span>'),
    ('<span class="lbl">Inscripción</span><span class="val">1 minuto</span>', '<span class="lbl">Inscripció</span><span class="val">1 minut</span>'),
    ('La organización de Fly &amp; Grow Sabadell usa tus datos para gestionar tu inscripción y enviarte la confirmación, un recordatorio y una encuesta. En el congreso se hacen fotos y vídeos. Puedes pedir verlos, corregirlos o borrarlos en contacto@flyandgrow.es.', "L'organització de Fly &amp; Grow Sabadell fa servir les teves dades per gestionar la inscripció i enviar-te la confirmació, un recordatori i una enquesta. Al congrés es fan fotos i vídeos. Pots demanar veure-les, corregir-les o esborrar-les a contacto@flyandgrow.es."),
    ('Entrevistas Express', 'Entrevistes Express'),
]

EMPRESAS = [
    ('<html lang="es">', '<html lang="ca">'),
    ('<link rel="canonical" href="https://flyandgrow.es/empresas/">', '<link rel="canonical" href="https://flyandgrow.es/ca/empresas/">'),
    ('<meta property="og:url" content="https://flyandgrow.es/empresas/">', '<meta property="og:url" content="https://flyandgrow.es/ca/empresas/">'),
    ('Modalidades de participación para empresas del sector aeronáutico en el 2º Congreso Fly & Grow Sabadell (UAB), 5 de mayo de 2027.',
     "Modalitats de participació per a empreses del sector aeronàutic al 2n Congrés Fly & Grow Sabadell (UAB), 5 de maig de 2027."),
    ('Empresas | Fly & Grow Sabadell, Congreso Aeronáutico UAB', 'Empreses | Fly & Grow Sabadell, Congrés Aeronàutic UAB'),
    ('<title>Empresas | Fly & Grow Sabadell</title>', '<title>Empreses | Fly & Grow Sabadell</title>'),
    ('srcset="../assets/', 'srcset="../../assets/'),
    (' ../assets/fotos/', ' ../../assets/fotos/'),
    ('alt="Aula llena durante la ponencia de Aena"', "alt=\"Aula plena durant la ponència d'Aena\""),
    ('alt="Estudiantes y empresas en los stands del hall"', 'alt="Estudiants i empreses als estands del hall"'),
    ('>Ponencia de Aena<', ">Ponència d'Aena<"),
    ('>Stands en el hall<', '>Estands al hall<'),
    ('>Elegir<', '>Triar<'),
    # rutas: la pagina vive dos niveles abajo; "../" (inicio) pasa a ser la portada en catalan, que es /ca/
    ('src="../assets/', 'src="../../assets/'),
    ('<a class="back lang" href="../ca/empresas/" lang="ca" hreflang="ca">Català</a>', '<a class="back lang" href="../../empresas/" lang="es" hreflang="es">Castellano</a>'),
    ('Volver a la web del congreso', 'Tornar a la web del congrés'),
    # intro
    ('Conecte con el talento que se forma para su sector',
     'Connecti amb el talent que es forma per al seu sector'),
    ('>Ver paquetes<', '>Veure els paquets<'),
    ('Aena, ENAIRE, Volotea y cinco entidades más estuvieron en la 1ª edición', 'Aena, ENAIRE, Volotea i cinc entitats més van ser a la 1a edició'),
    ('¿Estará su empresa en la 2ª edición?', 'Hi serà la seva empresa a la 2a edició?'),
    ('<h2>Talento que no encontrará en otra feria</h2>', '<h2>Talent que no trobarà en cap altra fira</h2>'),
    ('Estudiantes del Grau en Gestió Aeronàutica, una titulación prácticamente única en España, formados específicamente para su sector.', "Estudiants del Grau en Gestió Aeronàutica, una titulació pràcticament única a Espanya, formats específicament per al seu sector."),
    ('<span>Entidades del sector en la 1ª edición</span>', '<span>Entitats del sector a la 1a edició</span>'),
    ('La organización de Fly &amp; Grow Sabadell usa sus datos para gestionar esta solicitud. Puede pedir verlos, corregirlos o borrarlos en contacto@flyandgrow.es. <a href="../privacidad/">Política de privacidad</a>. Si se confirma su plaza, se aplican las <a href="../condiciones-empresas/">condiciones para empresas</a>.', "L'organització de Fly &amp; Grow Sabadell fa servir les seves dades per gestionar aquesta sol·licitud. Pot demanar veure-les, corregir-les o esborrar-les a contacto@flyandgrow.es. <a href=\"../privacidad/\">Política de privacitat</a>. Si es confirma la seva plaça, s'apliquen les <a href=\"../condicions-empreses/\">condicions per a empreses</a>."),
    ('>Política de privacidad<', '>Política de privacitat<'),
    ('<h2 class="tabla-title">Paquetes</h2>', '<h2 class="tabla-title">Paquets</h2>'),
    ('<b>Entrevistas Express</b>', '<b>Entrevistes Express</b>'),
    ('alt="IVAO España"', 'alt="IVAO Espanya"'),
    ('https://flyandgrow.es/assets/og-empresas-2027.png', 'https://flyandgrow.es/assets/og-empresas-2027-ca.png'),
    ('Fly & Grow Sabadell reúne a estudiantes del Grau en Gestió Aeronàutica de la UAB, una titulación muy específica y prácticamente única en España. El 5 de mayo de 2027 su empresa puede disponer de stand, ponencia o entrevistas directas con ellos en el Campus Sabadell.',
     "Fly & Grow Sabadell reuneix estudiants del Grau en Gestió Aeronàutica de la UAB, una titulació molt específica i pràcticament única a Espanya. El 5 de maig de 2027 la seva empresa pot disposar d'estand, ponència o entrevistes directes amb ells al Campus Sabadell."),
    ('Asistentes en la 1ª edición', 'Assistents a la 1a edició'),
    ('Aforo del aula de ponencias', "Aforament de l'aula de ponències"),
    ('<b>Desde 175€</b><span>IVA incluido, stand toda la jornada</span>', '<b>Des de 175€</b><span>IVA inclòs, estand tota la jornada</span>'),
    ('IVA incluido', 'IVA inclòs'),
    ('href="../condiciones-empresas/"', 'href="../condicions-empreses/"'),
    ('>Condiciones para empresas<', '>Condicions per a empreses<'),
    ('href="../aviso-legal/"', 'href="../avis-legal/"'),
    ('>Aviso legal<', '>Avís legal<'),
    ('href="../accesibilidad/"', 'href="../accessibilitat/"'),
    ('>Accesibilidad<', '>Accessibilitat<'),
    # tabla
    ('Presencia básica', 'Presència bàsica'),
    ('Para captar talento', 'Per captar talent'),
    ('Para presentarse ante todos los asistentes',
     'Per presentar-se davant de tots els assistents'),
    ('Todo incluido', 'Tot inclòs'),
    ('<th>Stand toda la jornada</th>', '<th>Estand tota la jornada</th>'),
    ('Ponencia de hasta 30 min, aforo 160', 'Ponència de fins a 30 min, aforament 160'),
    ('Entrevistas Express con preinscritos', 'Entrevistes Express amb preinscrits'),
    ('Logo en photocall y redes del congreso', 'Logo al photocall i a les xarxes del congrés'),
    ('Mención en apertura y clausura', "Menció a l'obertura i la cloenda"),
    ('No incluido', 'No inclòs'),
    # servicios
    ('Qué incluye cada servicio', 'Què inclou cada servei'),
    ('<b>Stand</b>', '<b>Estand</b>'),
    ('Espacio propio para presentar la empresa, hablar con estudiantes y repartir material o ofertas de empleo y prácticas.',
     "Espai propi per presentar l'empresa, parlar amb estudiants i repartir material o ofertes de feina i pràctiques."),
    ('15:00 a 20:00. Hall de la planta -1, zona de paso. Mesa, sillas y cartelería; pueden traer roll-ups y material promocional.',
     '15:00 a 20:00. Hall de la planta -1, zona de pas. Taula, cadires i cartelleria; poden portar roll-ups i material promocional.'),
    ('<b>Ponencia</b>', '<b>Ponència</b>'),
    ('Tema libre: la empresa, los perfiles que buscan, el día a día del sector o un caso práctico.',
     "Tema lliure: l'empresa, els perfils que busquen, el dia a dia del sector o un cas pràctic."),
    ('Hasta 30 min en el Aula 12, aforo 160. Proyector, micrófono y audio. El horario se fija al cerrar inscripciones.',
     "Fins a 30 min a l'Aula 12, aforament 160. Projector, micròfon i àudio. L'horari es fixa en tancar les inscripcions."),
    ('Entrevistas rotativas de 5 a 10 minutos con estudiantes preinscritos, con un calendario para cada empresa.',
     'Entrevistes rotatives de 5 a 10 minuts amb estudiants preinscrits, amb un calendari per a cada empresa.'),
    ('Espacio dedicado y privado. Sujetas al número de preinscripciones.', 'Espai dedicat i privat. Subjectes al nombre de preinscripcions.'),
    ('<b>Pack Visibilidad</b>', '<b>Pack Visibilitat</b>'),
    ('Presencia de su marca durante todo el congreso y en sus redes.',
     'Presència de la seva marca durant tot el congrés i a les seves xarxes.'),
    ('Logo en el photocall, publicación en las redes del congreso y mención en la apertura y la clausura.',
     "Logo al photocall, publicació a les xarxes del congrés i menció a l'obertura i la cloenda."),
    # que os llevais
    ('Talento ya especializado', 'Talent ja especialitzat'),
    ('Visibilidad entre 150+ personas', 'Visibilitat entre més de 150 persones'),
    ('Tanto entre estudiantes que buscan empleo o prácticas como entre quienes están definiendo su orientación profesional.',
     'Tant entre estudiants que busquen feina o pràctiques com entre els qui estan definint la seva orientació professional.'),
    ('Entrevistas sin procesos previos largos',
     'Entrevistes sense processos previs llargs'),
    ('Preinscripción con CV antes del evento, para que las entrevistas de 5 a 10 minutos sean eficientes.',
     "Preinscripció amb CV abans de l'esdeveniment, perquè les entrevistes de 5 a 10 minuts siguin eficients."),
    ('Networking con otras empresas', 'Networking amb altres empreses'),
    ('El congreso reúne también a otras compañías del sector aeronáutico.',
     'El congrés també reuneix altres companyies del sector aeronàutic.'),
    # contacto
    ('Reserve su participación',
     'Reservi la seva participació'),
    ('Indíquenos qué paquete le interesa y la persona de contacto. Le responderemos por correo electrónico.',
     "Indiqui'ns quin paquet li interessa i la persona de contacte. Li respondrem per correu electrònic."),
    ('<label for="empEmpresa">Empresa</label>', '<label for="empEmpresa">Empresa</label>'),
    ('>Persona de contacto<', '>Persona de contacte<'),
    ('>Correo electrónico<', '>Correu electrònic<'),
    ('<label for="empPaquete">Paquete</label>', '<label for="empPaquete">Paquet</label>'),
    ('>Aún por decidir<',
     '>Encara per decidir<'),
    ('Mensaje (opcional)', 'Missatge (opcional)'),
    ('>Enviar solicitud<', '>Enviar la sol·licitud<'),
    ('>Solicitud enviada<', '>Sol·licitud enviada<'),
    ('Le hemos enviado una copia a <b id="empOkEmail"></b>. Le responderemos en los próximos días. Cuando confirmemos su plaza recibirá el acceso a su panel, donde verá qué necesitamos y los candidatos.',
     'Li hem enviat una còpia a <b id="empOkEmail"></b>. Li respondrem els propers dies. Quan confirmem la seva plaça rebrà l\'accés al seu panell, on veurà què necessitem i els candidats.'),
    ('También puede escribirnos a',
     'També ens pot escriure a'),
    ("'Enviando...'", "'Enviant...'"),
    ("'Revise los datos: falta alguno o el correo no es válido.'",
     "'Revisi les dades: en falta alguna o el correu no és vàlid.'"),
    ("'No se ha podido enviar. Inténtelo de nuevo en unos minutos o escríbanos a ",
     "'No s\\'ha pogut enviar. Torni-ho a provar d\\'aquí a uns minuts o escrigui\\'ns a "),
]

PAGES = [('index.html', 'ca/index.html', INDEX), ('empresas/index.html', 'ca/empresas/index.html', EMPRESAS)]

for src, dst, pairs in PAGES:
    s = (root / src).read_text()
    for es, ca in pairs:
        if es not in s:
            raise SystemExit(f'No encuentro en {src}: {es[:70]!r}')
        s = s.replace(es, ca)
    out = root / dst
    out.parent.mkdir(parents=True, exist_ok=True)
    out.write_text(s)
    print(f'{dst} generado')

# ---------- paginas propias para buscadores (programa, entrevistas, como llegar, edicion anterior) ----------
# El contenido sale de las secciones de index.html y ca/index.html: no se editan a mano.
import json
import re

TXT = {
    'es': dict(volver='Volver a la web', otra='Català', cta='Apúntate a las entrevistas', ins='Inscríbete gratis', emp='Para empresas', priv='Política de privacidad', avr='aviso-legal', avt='Aviso legal',
               pie="Fly & Grow Sabadell, congreso aeronáutico universitario de la UAB. Miércoles 5 de mayo de 2027, de 15:00 a 20:30, Campus Sabadell."),
    'ca': dict(volver='Tornar al web', otra='Castellano', cta='Apunta’t a les entrevistes', ins='Inscriu-te gratis', emp='Per a empreses', priv='Política de privacitat', avr='avis-legal', avt='Avís legal',
               pie="Fly & Grow Sabadell, congrés aeronàutic universitari de la UAB. Dimecres 5 de maig de 2027, de 15:00 a 20:30, Campus Sabadell."),
}
LLEGAR = {
    'es': """<section class="section-pad"><div class="container texto"><p>El congreso es en la Escola d'Enginyeria de la UAB, en el centro de Sabadell.</p>
<dl><dt>Dirección</dt><dd>Carrer dels Emprius, 2, 08202 Sabadell (Barcelona)</dd><dt>Cuándo</dt><dd>Miércoles 5 de mayo de 2027, de 15:00 a 20:30. Puedes venir solo a una parte.</dd><dt>En tren</dt><dd>Las estaciones de Renfe y de FGC de Sabadell quedan a pocos minutos a pie.</dd><dt>Ponencias</dt><dd>Aula 12</dd><dt>Stands</dt><dd>Hall de la planta -1</dd></dl>
<p><a class="btn btn-outline" href="https://maps.app.goo.gl/AoXZpFzdLGN8G7he6" target="_blank" rel="noopener">Abrir en el mapa</a></p></div></section>""",
    'ca': """<section class="section-pad"><div class="container texto"><p>El congrés és a l'Escola d'Enginyeria de la UAB, al centre de Sabadell.</p>
<dl><dt>Adreça</dt><dd>Carrer dels Emprius, 2, 08202 Sabadell (Barcelona)</dd><dt>Quan</dt><dd>Dimecres 5 de maig de 2027, de 15:00 a 20:30. Pots venir només a una part.</dd><dt>En tren</dt><dd>Les estacions de Renfe i d'FGC de Sabadell són a pocs minuts a peu.</dd><dt>Ponències</dt><dd>Aula 12</dd><dt>Estands</dt><dd>Hall de la planta -1</dd></dl>
<p><a class="btn btn-outline" href="https://maps.app.goo.gl/AoXZpFzdLGN8G7he6" target="_blank" rel="noopener">Obrir al mapa</a></p></div></section>""",
}
# clave: (es: ruta, titulo, menu, descripcion), (ca: ...), secciones del index
PROPIAS = [
    (('entrevistas-express', 'Entrevistas Express con empresas', 'Entrevistas Express', 'Entrevistas de 5 a 10 minutos con empresas aeronáuticas en Fly & Grow Sabadell. Crea tu perfil con tu correo UAB antes del 25 de abril de 2027.'),
     ('entrevistes-express', 'Entrevistes Express amb empreses', 'Entrevistes Express', 'Entrevistes de 5 a 10 minuts amb empreses aeronàutiques a Fly & Grow Sabadell. Crea el teu perfil amb el correu UAB abans del 25 d’abril de 2027.'), ['speed']),
    (('programa', 'Programa del 5 de mayo de 2027', 'Programa', 'Programa de Fly & Grow Sabadell 2027: stands, ponencias, charlas del sector, control aéreo en directo y Entrevistas Express. De 15:00 a 20:30.'),
     ('programa', 'Programa del 5 de maig de 2027', 'Programa', 'Programa de Fly & Grow Sabadell 2027: estands, ponències, xerrades del sector, control aeri en directe i Entrevistes Express. De 15:00 a 20:30.'), ['programa', 'atc']),
    (('como-llegar', 'Cómo llegar al Campus Sabadell de la UAB', 'Cómo llegar', "Cómo llegar a Fly & Grow Sabadell: Escola d'Enginyeria de la UAB, Carrer dels Emprius 2, a pocos minutos de Renfe y FGC."),
     ('com-arribar', 'Com arribar al Campus Sabadell de la UAB', 'Com arribar-hi', "Com arribar a Fly & Grow Sabadell: Escola d'Enginyeria de la UAB, Carrer dels Emprius 2, a pocs minuts de Renfe i FGC."), None),
    (('edicion-2026', 'Edición 2026 de Fly and Grow Sabadell', 'Edición 2026', 'Fotos y empresas de la primera edición de Fly & Grow Sabadell, el 6 de mayo de 2026, con 150 asistentes y 8 entidades del sector.'),
     ('edicio-2026', 'Edició 2026 de Fly and Grow Sabadell', 'Edició 2026', 'Fotos i empreses de la primera edició de Fly & Grow Sabadell, el 6 de maig de 2026, amb 150 assistents i 8 entitats del sector.'), ['galeria', 'colabora']),
]
EXTRA = """
.cab{border-bottom:1px solid var(--line);padding:16px 0}
.cab .container{display:flex;justify-content:space-between;align-items:center;gap:14px 24px;flex-wrap:wrap}
.cab .plate{padding:8px 14px}.cab .plate img{height:24px;width:auto}
.cab nav{display:flex;gap:6px 20px;flex-wrap:wrap;font-family:var(--mono);font-size:13px}
.cab nav a{color:var(--muted);padding:10px 0}.cab nav a:hover,.cab nav a[aria-current]{color:var(--text)}
.pag h1{font-size:clamp(38px,7vw,64px);padding-top:56px}
.pag .section-pad{padding:44px 0}.pag .speed{background:none}.pag .pass-stub::before,.pag .pass-stub::after{background:var(--bg-deep)}
.pag .acciones{display:flex;gap:14px;flex-wrap:wrap;padding-top:10px;padding-bottom:70px}.pag .acciones .btn{font-size:15px;padding:16px 26px}
.pag .ticker-track{animation:none;width:auto;flex-wrap:wrap}.pag .ticker-wrap{mask-image:none;-webkit-mask-image:none}
.texto{font-size:17px}.texto dl{display:grid;grid-template-columns:minmax(110px,auto) 1fr;gap:12px 24px;margin:26px 0}.texto dt{color:var(--muted)}
"""
MAPA = {'https://flyandgrow.es/', 'https://flyandgrow.es/ca/', 'https://flyandgrow.es/empresas/', 'https://flyandgrow.es/ca/empresas/', 'https://estudiantes.flyandgrow.es/'}


def seccion(html, clave):
    m = re.search(r'<section class="[^"]*"? ?[^>]*id="%s".*?</section>' % clave, html, re.S) if clave != 'colabora' else re.search(r'<section class="colabora">.*?</section>', html, re.S)
    if not m:
        raise SystemExit(f'No encuentro la seccion {clave}')
    return m.group(0)


for idi, (lang, base) in enumerate([('es', '/'), ('ca', '/ca/')]):
    idx = (root / ('index.html' if lang == 'es' else 'ca/index.html')).read_text()
    css = re.search(r'<style>(.*?)</style>', idx, re.S).group(1)
    fuentes = '\n'.join(re.findall(r'<link[^>]*/assets/fonts/[^>]*>', idx))
    t = TXT[lang]
    for p in PROPIAS:
        ruta, titulo, menu, desc = p[idi]
        otra = p[1 - idi][0]
        url, url2 = f'https://flyandgrow.es{base}{ruta}/', f'https://flyandgrow.es{"/ca/" if lang == "es" else "/"}{otra}/'
        MAPA.add(url)
        cuerpo = '\n'.join(seccion(idx, k) for k in p[2]) if p[2] else LLEGAR[lang]
        cuerpo = re.sub(r'(?<=["\s,])(?:\.\./)?assets/', '/assets/', cuerpo)
        cuerpo = cuerpo.replace('href="empresas/"', f'href="{base}empresas/"').replace('href="#', f'href="{base}#').replace('href="../empresas/"', f'href="{base}empresas/"')
        if p[2]:  # el titulo de la pagina ya dice lo mismo que el primer titulo de la seccion
            cuerpo = re.sub(r'<h2[^>]*>.*?</h2>', '', cuerpo, count=1, flags=re.S)
        cuerpo = cuerpo.replace('id="speed"', '').replace('loading="lazy" ', '', 1)
        if p[2] == ['speed']:  # sin el contador, que necesita el script de la portada
            cuerpo = cuerpo.replace('<div class="countdown-num" id="eeDays" aria-hidden="true"></div>', '')
        nav = ''.join(f'<a href="{base}{q[idi][0]}/"{' aria-current="page"' if q is p else ""}>{q[idi][2]}</a>' for q in PROPIAS) + f'<a href="{base}empresas/">{t["emp"]}</a><a href="{url2.replace("https://flyandgrow.es", "")}" lang="{"ca" if lang == "es" else "es"}">{t["otra"]}</a>'
        migas = json.dumps({'@context': 'https://schema.org', '@type': 'BreadcrumbList', 'itemListElement': [{'@type': 'ListItem', 'position': 1, 'name': 'Fly & Grow Sabadell', 'item': f'https://flyandgrow.es{base}'}, {'@type': 'ListItem', 'position': 2, 'name': menu, 'item': url}]}, ensure_ascii=False)
        es, ca = (url, url2) if lang == 'es' else (url2, url)
        out = root / base.strip('/') / ruta / 'index.html'
        out.parent.mkdir(parents=True, exist_ok=True)
        out.write_text(f"""<!DOCTYPE html>
<html lang="{lang}">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>{titulo} | Fly & Grow Sabadell</title>
<meta name="description" content="{desc}">
<link rel="canonical" href="{url}">
<link rel="alternate" hreflang="es" href="{es}">
<link rel="alternate" hreflang="ca" href="{ca}">
<meta property="og:type" content="website">
<meta property="og:url" content="{url}">
<meta property="og:title" content="{titulo} | Fly & Grow Sabadell">
<meta property="og:description" content="{desc}">
<meta property="og:image" content="https://flyandgrow.es/assets/og-2027{'' if lang == 'es' else '-ca'}.png">
<meta property="og:site_name" content="Fly & Grow Sabadell">
<link rel="icon" href="/assets/favicon.ico">
{fuentes}
<style>{css}{EXTRA}</style>
<script type="application/ld+json">{migas}</script>
</head>
<body>
<header class="cab"><div class="container"><a href="{base}" class="plate"><img src="/assets/logo-color.png" alt="Fly & Grow Sabadell"></a><nav>{nav}</nav></div></header>
<main class="pag"><div class="container"><h1>{titulo}</h1></div>
{cuerpo}
<div class="container acciones"><a href="/entrevistas/{'' if lang == 'es' else '?l=ca'}" class="btn btn-ee">{t['cta']}</a><a href="{base}#inscripcion" class="btn btn-fill">{t['ins']}</a></div></main>
<footer class="footer"><div class="container"><p class="footer-tag" style="max-width:60ch">{t['pie']}</p><div class="footer-bottom"><a href="{base}" style="color:inherit;border-bottom:1px solid currentColor">{t['volver']}</a>. <a href="{base}privacidad/" style="color:inherit;border-bottom:1px solid currentColor">{t['priv']}</a>. <a href="{base}{t['avr']}/" style="color:inherit;border-bottom:1px solid currentColor">{t['avt']}</a></div></div></footer>
</body>
</html>
""")
        print(f'{out.relative_to(root)} generado')
(root / 'sitemap.xml').write_text('<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' + ''.join(f'  <url><loc>{u}</loc></url>\n' for u in sorted(MAPA, key=lambda u: (u.count('/'), u))) + '</urlset>\n')
