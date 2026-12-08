# Genera las paginas legales (castellano y catalan) con el aspecto de privacidad/: `python3 ca/legal.py`
# El texto se cambia aqui, no en el html. Borradores del 2026-12-02: los tiene que revisar la UAB (documento 07).
from pathlib import Path
import re

root = Path(__file__).resolve().parent.parent
C = '<a href="mailto:contacto@flyandgrow.es">contacto@flyandgrow.es</a>'
A = lambda u, t: f'<a href="{u}" target="_blank" rel="noopener">{t}</a>'
ul = lambda *l: '<ul>' + ''.join(f'<li>{x}</li>' for x in l) + '</ul>'
BOE = 'https://www.boe.es/buscar/act.php?id='

# clave: (ruta es, titulo es, descripcion es, [(h2, html)...]), (ca)
PAGINAS = [
    (('aviso-legal', 'Aviso legal', 'Quién está detrás de la web de Fly & Grow Sabadell y sus condiciones de uso.', [
        ('Quién gestiona esta web', f'<p>La organización de Fly &amp; Grow Sabadell, formada por estudiantes del Grau en Gestió Aeronàutica de la Universitat Autònoma de Barcelona. Escola d\'Enginyeria, Campus Sabadell, Carrer dels Emprius 2, 08202 Sabadell. Contacto: {C}.</p>'),
        ('Para qué sirve', '<p>Informar sobre el congreso, inscribir a estudiantes, gestionar las Entrevistas Express y recibir solicitudes de empresas. Usarla es gratis. Los paquetes para empresas se rigen por sus <a href="/condiciones-empresas/">condiciones de participación</a> y sus precios llevan el IVA incluido.</p>'),
        ('Uso correcto', ul('Los datos que se envían tienen que ser ciertos y propios, o de alguien que lo haya autorizado.', 'No se puede usar la web para nada ilegal, para molestar a otras personas ni para intentar entrar donde no corresponde.', 'Podemos retirar perfiles, inscripciones o contenidos falsos u ofensivos.')),
        ('Contenidos y marcas', '<p>Los textos, el diseño y el logo de Fly &amp; Grow Sabadell son de la organización. Los logos y marcas de empresas, entidades y de la UAB son de sus titulares y aparecen para identificar su participación. Si algo publicado en esta web no debería estar, escribe a contacto@flyandgrow.es y lo retiramos.</p>'),
        ('Responsabilidad', '<p>Cuidamos que la información sea correcta y la web funcione, pero puede haber errores, cambios en el programa o cortes. No respondemos de las webs de otros a las que enlazamos. Elegir una empresa o ser elegido en las Entrevistas Express no garantiza unas prácticas ni un empleo.</p>'),
        ('Datos personales y accesibilidad', '<p>Están explicados en la <a href="/privacidad/">política de privacidad</a>, que incluye las cookies, y en la <a href="/accesibilidad/">página de accesibilidad</a>.</p>'),
        ('Ley aplicable', f'<p>Se aplica la ley española, entre otras la {A(BOE + "BOE-A-2002-13758", "Ley 34/2002, de servicios de la sociedad de la información")}. En caso de desacuerdo, resuelven los juzgados que correspondan según la ley.</p>'),
    ]), ('avis-legal', 'Avís legal', 'Qui hi ha darrere del web de Fly & Grow Sabadell i les condicions d’ús.', [
        ('Qui gestiona aquest web', f'<p>L\'organització de Fly &amp; Grow Sabadell, formada per estudiants del Grau en Gestió Aeronàutica de la Universitat Autònoma de Barcelona. Escola d\'Enginyeria, Campus Sabadell, Carrer dels Emprius 2, 08202 Sabadell. Contacte: {C}.</p>'),
        ('Per a què serveix', '<p>Informar sobre el congrés, inscriure estudiants, gestionar les Entrevistes Express i rebre sol·licituds d\'empreses. Fer-lo servir és gratuït. Els paquets per a empreses es regeixen per les seves <a href="/ca/condicions-empreses/">condicions de participació</a> i els preus porten l\'IVA inclòs.</p>'),
        ('Ús correcte', ul('Les dades que s\'envien han de ser certes i pròpies, o d\'algú que ho hagi autoritzat.', 'No es pot fer servir el web per a res il·legal, per molestar altres persones ni per intentar entrar on no toca.', 'Podem retirar perfils, inscripcions o continguts falsos o ofensius.')),
        ('Continguts i marques', '<p>Els textos, el disseny i el logo de Fly &amp; Grow Sabadell són de l\'organització. Els logos i marques d\'empreses, entitats i de la UAB són dels seus titulars i hi surten per identificar-ne la participació. Si alguna cosa publicada en aquest web no hi hauria de ser, escriu a contacto@flyandgrow.es i la retirarem.</p>'),
        ('Responsabilitat', '<p>Procurem que la informació sigui correcta i que el web funcioni, però hi pot haver errors, canvis al programa o talls. No responem dels webs d\'altres que enllacem. Triar una empresa o ser triat a les Entrevistes Express no garanteix unes pràctiques ni una feina.</p>'),
        ('Dades personals i accessibilitat', '<p>S\'expliquen a la <a href="/ca/privacidad/">política de privacitat</a>, que inclou les galetes, i a la <a href="/ca/accessibilitat/">pàgina d\'accessibilitat</a>.</p>'),
        ('Llei aplicable', f'<p>S\'aplica la llei espanyola, entre d\'altres la {A(BOE + "BOE-A-2002-13758", "Llei 34/2002, de serveis de la societat de la informació")}. En cas de desacord, resolen els jutjats que corresponguin segons la llei.</p>'),
    ])),
    (('bases-sorteo', 'Bases del sorteo', 'Bases del sorteo por invitar a compañeros a Fly & Grow Sabadell 2027.', [
        ('Quién lo organiza', f'<p>La organización de Fly &amp; Grow Sabadell. Dudas en {C}. Instagram, WhatsApp y LinkedIn no patrocinan ni gestionan el sorteo.</p>'),
        ('Quién puede participar', ul('Personas mayores de edad inscritas en el congreso del 5 de mayo de 2027.', 'Que consigan que al menos tres personas se inscriban con su enlace personal.', 'No participa el equipo organizador.')),
        ('Cómo se participa', ul('Es gratis y no hay que comprar nada.', 'Al inscribirte recibes un enlace personal. Cada persona que se inscribe con él cuenta una vez.', 'No cuenta invitarse a uno mismo, repetir a la misma persona ni inscribir a gente que no existe o sin su permiso. Quien lo haga queda fuera.', 'Hay tiempo hasta las 23:59 del 4 de mayo de 2027.')),
        ('Premios', '<p>Se anuncian antes del congreso en esta página, flyandgrow.es/bases-sorteo, y en el Instagram del congreso, @flyandgrow.sabadell. No se pueden cambiar por dinero ni ceder a otra persona.</p>'),
        ('El sorteo', ul('Se hace el 5 de mayo de 2027, al azar, entre todas las personas que cumplan los requisitos. Invitar a más de tres no da más opciones.', 'Avisamos por correo a quien gane. Si no responde en siete días, pasa al siguiente suplente.', 'El nombre de quien gane se publica solo con su permiso.')),
        ('Datos personales', '<p>Usamos los de tu inscripción y cuántas personas se han inscrito con tu enlace, solo para el sorteo. No sabes quién se ha inscrito con tu enlace. Todo lo demás, en la <a href="/privacidad/">política de privacidad</a>.</p>'),
        ('Impuestos', '<p>Se aplican las normas fiscales vigentes para los premios y para quien organiza.</p>'),
        ('Cambios', '<p>Si por causa justificada hay que cambiar o anular el sorteo, se publica en esta página, flyandgrow.es/bases-sorteo, con la fecha del cambio. Participar supone aceptar estas bases.</p>'),
    ]), ('bases-sorteig', 'Bases del sorteig', 'Bases del sorteig per convidar companys a Fly & Grow Sabadell 2027.', [
        ('Qui l\'organitza', f'<p>L\'organització de Fly &amp; Grow Sabadell. Dubtes a {C}. Instagram, WhatsApp i LinkedIn no patrocinen ni gestionen el sorteig.</p>'),
        ('Qui hi pot participar', ul('Persones majors d\'edat inscrites al congrés del 5 de maig de 2027.', 'Que aconsegueixin que almenys tres persones s\'inscriguin amb el seu enllaç personal.', 'No hi participa l\'equip organitzador.')),
        ('Com s\'hi participa', ul('És gratuït i no cal comprar res.', 'En inscriure\'t reps un enllaç personal. Cada persona que s\'hi inscriu compta una vegada.', 'No compta convidar-se a un mateix, repetir la mateixa persona ni inscriure gent que no existeix o sense el seu permís. Qui ho faci queda fora.', 'Hi ha temps fins a les 23:59 del 4 de maig de 2027.')),
        ('Premis', '<p>S\'anuncien abans del congrés en aquesta pàgina, flyandgrow.es/ca/bases-sorteig, i a l\'Instagram del congrés, @flyandgrow.sabadell. No es poden canviar per diners ni cedir a una altra persona.</p>'),
        ('El sorteig', ul('Es fa el 5 de maig de 2027, a l\'atzar, entre totes les persones que compleixin els requisits. Convidar-ne més de tres no dona més opcions.', 'Avisem per correu qui guanyi. Si no respon en set dies, passa al suplent següent.', 'El nom de qui guanyi es publica només amb el seu permís.')),
        ('Dades personals', '<p>Fem servir les de la teva inscripció i quantes persones s\'han inscrit amb el teu enllaç, només per al sorteig. No saps qui s\'ha inscrit amb el teu enllaç. La resta, a la <a href="/ca/privacidad/">política de privacitat</a>.</p>'),
        ('Impostos', '<p>S\'apliquen les normes fiscals vigents per als premis i per a qui organitza.</p>'),
        ('Canvis', '<p>Si per causa justificada cal canviar o anul·lar el sorteig, es publica en aquesta pàgina, flyandgrow.es/ca/bases-sorteig, amb la data del canvi. Participar-hi suposa acceptar aquestes bases.</p>'),
    ])),
    (('condiciones-empresas', 'Condiciones para empresas', 'Condiciones de participación de las empresas en Fly & Grow Sabadell 2027.', [
        ('Reserva', ul('Enviar el formulario es una solicitud. La plaza queda reservada cuando la organización la confirma por escrito.', 'Cada paquete incluye lo que se describe en la <a href="/empresas/">página de empresas</a>. Los precios llevan el IVA incluido.', 'El pago y la factura los gestiona la UAB, con sus condiciones.')),
        ('Cambios y cancelación', f'<p>Para cambiar de paquete o cancelar, escriba a {C} cuanto antes. Si el congreso cambia de fecha o no puede celebrarse, se avisará por correo a la persona de contacto de cada empresa, que podrá decidir si mantiene su plaza.</p>'),
        ('El día del congreso', ul('Los stands están en el hall de la planta -1, de 15:00 a 20:00. La empresa recoge su material y deja el espacio como estaba.', 'La empresa responde de su personal, su material y lo que haga en su espacio, y cumple las normas del edificio y de seguridad de la UAB.', 'La ponencia dura hasta 30 minutos. Su contenido es responsabilidad de la empresa.')),
        ('Entrevistas Express', ul('La organización prepara el horario según lo que pida cada empresa, las mesas y el tiempo disponible. No se garantiza un número de candidatos.', 'La empresa trata a todas las personas con igualdad y no pregunta por cuestiones personales ajenas al puesto.', 'Las ofertas y contratos que salgan son solo entre la empresa y la persona.')),
        ('Datos de los candidatos', ul('Se usan solo para las Entrevistas Express y los procesos de selección que salgan de ellas.', 'El acceso y los CV no se comparten fuera de la empresa. Cada CV que se abre queda registrado y la persona lo ve.', 'Desde que descarga un CV, la empresa es responsable de ese tratamiento conforme al RGPD. Lo borra como máximo el 5 de junio de 2027, salvo acuerdo con la persona.', 'Si hay un problema de seguridad con esos datos, la empresa lo comunica a la organización sin demora.')),
        ('Datos de la empresa', '<p>Los nombres de asistentes y el teléfono se usan para acreditaciones y para el día del congreso. La empresa informa a esas personas. Más detalle en la <a href="/privacidad/">política de privacidad</a>.</p>'),
        ('Logo e imágenes', '<p>La empresa autoriza a usar su nombre y su logo en la web, el photocall, la cartelería y las redes del congreso, para identificar su participación. Puede retirar el permiso para usos futuros cuando quiera. Durante la jornada se hacen fotos y vídeos.</p>'),
        ('Ley aplicable', '<p>Se aplica la ley española. Cualquier diferencia se intentará resolver hablando antes de acudir a los juzgados que correspondan.</p>'),
    ]), ('condicions-empreses', 'Condicions per a empreses', 'Condicions de participació de les empreses a Fly & Grow Sabadell 2027.', [
        ('Reserva', ul('Enviar el formulari és una sol·licitud. La plaça queda reservada quan l\'organització la confirma per escrit.', 'Cada paquet inclou el que es descriu a la <a href="/ca/empresas/">pàgina d\'empreses</a>. Els preus porten l\'IVA inclòs.', 'El pagament i la factura els gestiona la UAB, amb les seves condicions.')),
        ('Canvis i cancel·lació', f'<p>Per canviar de paquet o cancel·lar, escrigui a {C} com més aviat millor. Si el congrés canvia de data o no es pot fer, s\'avisarà per correu la persona de contacte de cada empresa, que podrà decidir si manté la plaça.</p>'),
        ('El dia del congrés', ul('Els estands són al hall de la planta -1, de 15:00 a 20:00. L\'empresa recull el material i deixa l\'espai com estava.', 'L\'empresa respon del seu personal, del seu material i del que faci al seu espai, i compleix les normes de l\'edifici i de seguretat de la UAB.', 'La ponència dura fins a 30 minuts. El contingut és responsabilitat de l\'empresa.')),
        ('Entrevistes Express', ul('L\'organització prepara l\'horari segons el que demani cada empresa, les taules i el temps disponible. No es garanteix un nombre de candidats.', 'L\'empresa tracta totes les persones amb igualtat i no pregunta per qüestions personals alienes al lloc.', 'Les ofertes i contractes que en surtin són només entre l\'empresa i la persona.')),
        ('Dades dels candidats', ul('Es fan servir només per a les Entrevistes Express i els processos de selecció que en surtin.', 'L\'accés i els CV no es comparteixen fora de l\'empresa. Cada CV que s\'obre queda registrat i la persona ho veu.', 'Des que descarrega un CV, l\'empresa és responsable d\'aquest tractament d\'acord amb l\'RGPD. L\'esborra com a màxim el 5 de juny de 2027, llevat d\'acord amb la persona.', 'Si hi ha un problema de seguretat amb aquestes dades, l\'empresa ho comunica a l\'organització sense demora.')),
        ('Dades de l\'empresa', '<p>Els noms dels assistents i el telèfon es fan servir per a acreditacions i per al dia del congrés. L\'empresa n\'informa aquestes persones. Més detall a la <a href="/ca/privacidad/">política de privacitat</a>.</p>'),
        ('Logo i imatges', '<p>L\'empresa autoritza a fer servir el seu nom i el seu logo al web, el photocall, la cartelleria i les xarxes del congrés, per identificar-ne la participació. Pot retirar el permís per a usos futurs quan vulgui. Durant la jornada es fan fotos i vídeos.</p>'),
        ('Llei aplicable', '<p>S\'aplica la llei espanyola. Qualsevol diferència s\'intentarà resoldre parlant abans d\'anar als jutjats que corresponguin.</p>'),
    ])),
    (('accesibilidad', 'Accesibilidad', 'Accesibilidad de la web de Fly & Grow Sabadell y cómo avisar de un problema.', [
        ('Qué hemos hecho', ul('Se puede usar con el teclado y se ve qué elemento está seleccionado.', 'Las imágenes informativas tienen descripción y los formularios, etiquetas.', 'Los colores de texto y fondo se han elegido para que se lean bien y la letra se puede ampliar.', 'Si tu dispositivo pide menos movimiento, se quitan las animaciones.')),
        ('Qué puede fallar', ul('Los CV que suben los estudiantes y los certificados son PDF y pueden no ser accesibles.', 'El enlace al mapa (Google Maps) y las redes sociales (Instagram y LinkedIn) son servicios de otras empresas: su accesibilidad no depende de nosotros.')),
        ('Avísanos', f'<p>Si algo no puedes usarlo o necesitas la información de otra forma, escribe a {C}. Si necesitas algo para asistir al congreso, también.</p>'),
        ('Norma', f'<p>Seguimos como referencia las pautas WCAG 2.1 de nivel AA y el {A(BOE + "BOE-A-2018-12699", "Real Decreto 1112/2018")}. No se ha hecho una auditoría externa.</p>'),
    ]), ('accessibilitat', 'Accessibilitat', 'Accessibilitat del web de Fly & Grow Sabadell i com avisar d’un problema.', [
        ('Què hem fet', ul('Es pot fer servir amb el teclat i es veu quin element està seleccionat.', 'Les imatges informatives tenen descripció i els formularis, etiquetes.', 'Els colors de text i fons s\'han triat perquè es llegeixin bé i la lletra es pot ampliar.', 'Si el teu dispositiu demana menys moviment, es treuen les animacions.')),
        ('Què pot fallar', ul('Els CV que pugen els estudiants i els certificats són PDF i poden no ser accessibles.', 'L\'enllaç al mapa (Google Maps) i les xarxes socials (Instagram i LinkedIn) són serveis d\'altres empreses: la seva accessibilitat no depèn de nosaltres.')),
        ('Avisa\'ns', f'<p>Si alguna cosa no la pots fer servir o necessites la informació d\'una altra manera, escriu a {C}. Si necessites res per assistir al congrés, també.</p>'),
        ('Norma', f'<p>Seguim com a referència les pautes WCAG 2.1 de nivell AA i el {A(BOE + "BOE-A-2018-12699", "Reial decret 1112/2018")}. No s\'ha fet cap auditoria externa.</p>'),
    ])),
]

css = re.search(r'<style>.*?</style>', (root / 'privacidad/index.html').read_text(), re.S).group(0)
fuentes = '\n'.join(re.findall(r'<link[^>]*/assets/fonts/[^>]*>', (root / 'privacidad/index.html').read_text()))
T = {'es': ('/', 'Volver a la web', 'Català', 'Última actualización: diciembre de 2026', 'privacidad/', 'Política de privacidad'), 'ca': ('/ca/', 'Tornar al web', 'Castellano', 'Última actualització: desembre de 2026', 'privacidad/', 'Política de privacitat')}
for i, lang in enumerate(('es', 'ca')):
    base, volver, otra, fecha, rp, np = T[lang]
    pie = ''.join(f'<a href="{base}{p[i][0]}/">{p[i][1]}</a>' for p in PAGINAS) + f'<a href="{base}{rp}">{np}</a>'
    for p in PAGINAS:
        ruta, titulo, desc, secs = p[i]
        u, u2 = f'{base}{ruta}/', f'{T["ca" if lang == "es" else "es"][0]}{p[1 - i][0]}/'
        es, ca = (u, u2) if lang == 'es' else (u2, u)
        out = root / base.strip('/') / ruta / 'index.html'
        out.parent.mkdir(parents=True, exist_ok=True)
        out.write_text(f"""<!DOCTYPE html>
<html lang="{lang}">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>{titulo} | Fly & Grow Sabadell</title>
<meta name="description" content="{desc}">
<meta name="robots" content="noindex, follow">
<link rel="canonical" href="https://flyandgrow.es{u}">
<link rel="alternate" hreflang="es" href="https://flyandgrow.es{es}">
<link rel="alternate" hreflang="ca" href="https://flyandgrow.es{ca}">
<link rel="icon" href="/assets/favicon.ico">
{fuentes}
{css}
<style>footer nav{{display:flex;flex-wrap:wrap;gap:4px 20px;margin-bottom:10px}}footer nav a{{padding:8px 0}}</style>
</head>
<body>
<header class="top">
  <div class="top-inner">
    <a href="{base}" class="plate"><img src="/assets/logo-color.png" alt="Fly & Grow Sabadell"></a>
    <nav aria-label="{volver}"><a href="{base}">{volver}</a><a href="{u2}" lang="{'ca' if lang == 'es' else 'es'}">{otra}</a></nav>
  </div>
</header>
<main>
  <h1>{titulo}</h1>
  <p class="updated">{fecha}</p>
""" + '\n'.join(f'  <h2>{h}</h2>\n  {t}' for h, t in secs) + f"""
</main>
<footer><div><nav aria-label="Legal">{pie}</nav>© 2026 Fly &amp; Grow Sabadell. Grau en Gestió Aeronàutica, UAB Campus Sabadell.</div></footer>
</body>
</html>
""")
        print(out.relative_to(root))

# pagina de error 404, en los dos idiomas a la vez (nginx la sirve para cualquier ruta que no existe)
(root / '404.html').write_text(f"""<!DOCTYPE html>
<html lang="es">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<meta name="robots" content="noindex">
<title>Página no encontrada | Fly & Grow Sabadell</title>
<link rel="icon" href="/assets/favicon.ico">
{fuentes}
{css}
<style>main ul{{list-style:none;margin:24px 0 0;display:grid;gap:10px}}main li a{{font-size:18px}}</style>
</head>
<body>
<header class="top"><div class="top-inner"><a href="/" class="plate"><img src="/assets/logo-color.png" alt="Fly & Grow Sabadell"></a></div></header>
<main>
  <h1>Esta página no existe</h1>
  <p class="updated" lang="ca">Aquesta pàgina no existeix</p>
  <p style="margin-top:22px">Puede que el enlace esté mal escrito o que la página se haya movido.</p>
  <ul>
    <li><a href="/">Ir a la web del congreso</a></li>
    <li><a href="/entrevistas/">Entrevistas Express</a></li>
    <li><a href="/empresas/">Para empresas</a></li>
    <li><a href="/ca/" lang="ca">Anar al web en català</a></li>
  </ul>
</main>
<footer><div>© 2026 Fly &amp; Grow Sabadell. <a href="mailto:contacto@flyandgrow.es">contacto@flyandgrow.es</a></div></footer>
</body>
</html>
""")
print('404.html')
