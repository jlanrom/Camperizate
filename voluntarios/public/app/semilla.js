// Estudios de partida. Son propuestas: en el servicio real entran en «revisión» y un médico decide si se abren.
import { calcular, limpiar, plazasPara } from "./servicio.js";

const DOI = "https://doi.org/";
const f = (nombre, doi) => ({ nombre, url: DOI + doi });
const NO_EMBARAZO = { pregunta: "¿Estás embarazada o dando el pecho?", debe: false };
const NO_ENFERMEDAD = { pregunta: "¿Tienes alguna enfermedad diagnosticada o tomas medicación a diario?", debe: false };
const esc = (nombre, extra = {}) => ({ nombre, tipo: "escala", min: 1, max: 10, cuando: "diario", ...extra });
const n = (nombre, max, unidad, extra = {}) => ({ nombre, tipo: "numero", min: 0, max, unidad, cuando: "diario", ...extra });
const P = { principal: true };

const BASE = [
  { id: "ducha-fria", dibujo: "ducha", categoria: "frio", plazas: 80, ejemplo: 57, votosEjemplo: [41, 6, 22],
    titulo: "¿Terminar la ducha con 30 segundos de agua fría te da más energía?",
    gancho: "Unos juran que les cambia el día. Otros, que solo pasan frío. Vamos a compararlo.",
    evidencia: "En un ensayo con 3.018 personas, terminar la ducha con agua fría se asoció a un 29 % menos de ausencias por enfermedad en el trabajo. No hubo menos días de enfermedad.",
    fuentes: [f("Buijze y otros, 2016", "10.1371/journal.pone.0161749")],
    grupos: [{ nombre: "Final frío", pauta: "Ducha normal y, al final, 30 segundos de agua fría del grifo." }, { nombre: "Ducha de siempre", pauta: "Tu ducha habitual, sin agua fría." }],
    medidas: [esc("Energía a mediodía", P), esc("Ánimo al acostarte"), n("Hora a la que te duchaste", 24, "h")],
    antes: [{ pregunta: "¿Te duchas casi todos los días por la mañana?", debe: true }, { pregunta: "¿Ya terminas la ducha con agua fría?", debe: false }, { pregunta: "¿Tienes problemas de corazón, tensión alta, Raynaud, asma o urticaria por frío?", debe: false }, NO_EMBARAZO, NO_ENFERMEDAD],
    durante: ["He seguido la pauta de mi grupo", "He entrado en el agua fría poco a poco, si me tocaba"], alFinal: ["Contar si seguirías haciéndolo"],
    parar: "Sal del agua fría si te mareas, te duele el pecho o te cuesta respirar. No sigas con el estudio.", limites: "Todos saben en qué grupo están, y eso influye en la energía que dicen sentir." },
  { id: "bano-hielo", dibujo: "hielo", categoria: "frio", tipo: "observacional", plazas: 60, ejemplo: 34, basal: 0, duracion: 21, minutos: 3,
    titulo: "Baños de hielo: ¿qué notan de verdad quienes ya los hacen?",
    gancho: "No pedimos a nadie que empiece. Si ya te metes en agua helada, cuéntanos qué pasa antes y después.",
    evidencia: "Una revisión de 11 estudios encontró menos estrés 12 horas después y mejor sueño. También más inflamación justo después, y ningún cambio en el ánimo. Los estudios son pocos y pequeños.",
    fuentes: [f("Cain y otros, 2025", "10.1371/journal.pone.0317615")],
    grupos: [{ nombre: "Quienes ya lo practican", pauta: "Sigue con tu costumbre, sin hacer más ni aguantar más. Anota también los días sin baño." }],
    medidas: [esc("Ánimo al acostarte", P), n("Minutos en el agua hoy", 15, "min"), n("Temperatura del agua", 25, "°C"), esc("Calidad del sueño de anoche")],
    antes: [{ pregunta: "¿Llevas al menos dos meses haciendo baños fríos?", debe: true }, { pregunta: "¿Hay siempre alguien contigo cuando te metes?", debe: true }, { pregunta: "¿Tienes problemas de corazón o te has desmayado alguna vez en el agua?", debe: false }, NO_EMBARAZO, NO_ENFERMEDAD],
    durante: ["No me he bañado a solas", "No he alargado el baño por el estudio"], alFinal: ["Contar si has tenido algún susto o molestia"],
    parar: "Sal enseguida si tiemblas sin control, te mareas o te duele el pecho. Llama al 112 si no se pasa.", limites: "No hay grupo de comparación: veremos qué cuentan, no si el hielo es la causa." },
  { id: "ayuno-10-horas", dibujo: "plato", categoria: "comida", plazas: 100, ejemplo: 82, votosEjemplo: [38, 25, 31], minutos: 2,
    titulo: "Ayuno intermitente: ¿comer en 10 horas te da más energía o solo más hambre?",
    gancho: "Está en todas partes. Los estudios miran sobre todo el peso. Nosotros preguntamos cómo te sientes.",
    evidencia: "En un ensayo con 116 personas con sobrepeso, comer en una ventana de 8 horas no adelgazó más que hacer tres comidas. Otro de un año, con 139 personas a dieta, tampoco encontró ventaja.",
    fuentes: [f("Lowe y otros, 2020", "10.1001/jamainternmed.2020.4153"), f("Liu y otros, 2022", "10.1056/NEJMoa2114833")],
    grupos: [{ nombre: "Ventana de 10 horas", pauta: "Come lo de siempre, pero entre la primera y la última comida pasan 10 horas como mucho. Agua siempre que quieras." }, { nombre: "Horario de siempre", pauta: "Come lo de siempre, a tus horas." }],
    medidas: [esc("Energía a media tarde", P), esc("Hambre antes de acostarte"), n("Horas entre la primera y la última comida", 24, "h")],
    antes: [{ pregunta: "¿Sueles comer a lo largo de 12 horas o más?", debe: true }, { pregunta: "¿Tienes o has tenido un trastorno de la conducta alimentaria?", debe: false }, { pregunta: "¿Tienes diabetes, bajo peso o tomas medicación que va con comida?", debe: false }, NO_EMBARAZO, NO_ENFERMEDAD],
    durante: ["He seguido el horario de mi grupo", "No me he saltado comidas para adelgazar"], alFinal: ["Decir qué horario mantendrías"],
    parar: "Come si te mareas, tiemblas o te notas débil. Deja el estudio si la comida empieza a preocuparte.", limites: "No medimos el peso ni la salud a largo plazo." },
  { id: "luz-manana", dibujo: "sol", categoria: "luz", plazas: 70, ejemplo: 29, votosEjemplo: [33, 3, 12], minutos: 2,
    titulo: "¿Quince minutos de luz natural al levantarte te hacen dormir mejor?",
    gancho: "Es el consejo estrella de los podcasts de salud. Es gratis y casi nadie lo ha probado en serio.",
    evidencia: "Un estudio observacional vio que quienes toman más sol por la mañana se duermen antes y dicen dormir mejor. No demuestra que la luz sea la causa.",
    fuentes: [f("Menezes-Júnior y otros, 2025", "10.1186/s12889-025-24618-8")],
    grupos: [{ nombre: "Luz al levantarte", pauta: "Sal a la calle 15 minutos durante la primera hora despierto. Vale con nubes. No mires al sol." }, { nombre: "Mañana de siempre", pauta: "Sigue con tu rutina habitual." }],
    medidas: [esc("Calidad del sueño de anoche", P), n("Minutos al aire libre antes de las 10:00", 240, "min"), n("Hora a la que te acostaste", 24, "h")],
    antes: [{ pregunta: "¿Pasas menos de 15 minutos al aire libre antes de las 10:00?", debe: true }, { pregunta: "¿Trabajas de noche o por turnos?", debe: false }, { pregunta: "¿Tienes sensibilidad al sol, por la piel o por una medicación?", debe: false }, NO_EMBARAZO, NO_ENFERMEDAD],
    durante: ["He seguido la pauta de mi grupo", "Me he protegido si el sol quemaba"], alFinal: ["Contar qué te costó más"],
    parar: "Ponte a la sombra si notas que la piel te quema. Deja el estudio si te salen manchas o ronchas.", limites: "Los días nublados y la estación cambian la luz que recibe cada persona." },
  { id: "pesas-o-cardio", dibujo: "pesa", categoria: "deporte", plazas: 90, ejemplo: 48, votosEjemplo: [29, 27, 14], basal: 3, duracion: 28, minutos: 2,
    titulo: "¿Pesas o cardio? Cuál te deja de mejor humor",
    gancho: "Veinte minutos, tres días por semana, durante cuatro semanas. Que gane el mejor.",
    evidencia: "En personas con depresión, tanto caminar o correr como la fuerza reducen los síntomas. En un ensayo de un año con personas con sobrepeso, el cardio mejoró el riesgo cardiovascular y la fuerza sola no.",
    fuentes: [f("Noetel y otros, 2024", "10.1136/bmj-2023-075847"), f("Lee y otros, 2024", "10.1093/eurheartj/ehad827")],
    grupos: [{ nombre: "Fuerza", pauta: "20 minutos de fuerza, 3 días por semana, a un esfuerzo de 6 sobre 10." }, { nombre: "Cardio", pauta: "20 minutos de caminar rápido, correr o bici, 3 días por semana, a un esfuerzo de 6 sobre 10." }],
    medidas: [esc("Ánimo al acostarte", P), n("Minutos de ejercicio hoy", 180, "min"), esc("Agujetas o molestias")],
    antes: [{ pregunta: "¿Haces ejercicio al menos una vez por semana?", debe: true }, { pregunta: "¿Tienes una lesión o te duele el pecho al hacer esfuerzo?", debe: false }, NO_EMBARAZO, NO_ENFERMEDAD],
    durante: ["He hecho solo el ejercicio de mi grupo", "No he pasado de un esfuerzo de 7 sobre 10"], alFinal: ["Decir cuál de los dos mantendrías"],
    parar: "Para si sientes dolor, mareo o presión en el pecho. Llama al 112 si no se pasa.", limites: "Cada persona elige sus ejercicios, así que no todos hacen lo mismo." },
  { id: "sin-redes", dibujo: "movil", categoria: "mente", plazas: 120, ejemplo: 0, mio: true, basal: 2, duracion: 7, minutos: 1, votosEjemplo: [52, 4, 17],
    titulo: "Una semana sin redes sociales: ¿alivio o aburrimiento?",
    gancho: "Siete días sin Instagram, TikTok ni X. Queremos saber si de verdad se vive mejor.",
    evidencia: "En un ensayo con 66 universitarias, una semana sin redes mejoró la autoestima y la imagen corporal. No sabemos si pasa igual en hombres o en otras edades.",
    fuentes: [f("Smith y otros, 2024", "10.1016/j.bodyim.2024.101715")],
    grupos: [{ nombre: "Sin redes", pauta: "Borra o bloquea las aplicaciones de redes durante 7 días. Puedes usar mensajería." }, { nombre: "Uso normal", pauta: "Usa las redes como siempre." }],
    medidas: [esc("Satisfacción con tu día", P), n("Minutos de redes, según tu móvil", 900, "min")],
    antes: [{ pregunta: "¿Usas redes al menos una hora al día?", debe: true }, { pregunta: "¿Las necesitas para trabajar?", debe: false }, NO_EMBARAZO, NO_ENFERMEDAD],
    durante: ["He seguido la pauta de mi grupo"], alFinal: ["Contar si has vuelto a instalarlas"],
    parar: "Deja el estudio si te sientes solo o peor de ánimo. Habla con alguien de confianza o con tu médico.", limites: "Una semana es poco para saber si el efecto dura." },
  { id: "sin-ultraprocesados", dibujo: "manzana", categoria: "comida", plazas: 100, ejemplo: 71, votosEjemplo: [44, 5, 19], minutos: 3,
    titulo: "Dos semanas sin ultraprocesados: ¿pasas menos hambre?",
    gancho: "Sin bollería, refrescos ni platos preparados. ¿Se nota tanto como dicen?",
    evidencia: "En un ensayo con 20 personas ingresadas, con dieta ultraprocesada comieron unas 500 kcal más al día. Falta saber qué pasa en una cocina normal.",
    fuentes: [f("Hall y otros, 2019", "10.1016/j.cmet.2019.05.008")],
    grupos: [{ nombre: "Sin ultraprocesados", pauta: "Cambia bollería, refrescos, aperitivos y platos preparados por comida casera o fresca. Come la cantidad que quieras." }, { nombre: "Comida de siempre", pauta: "Come como sueles." }],
    medidas: [esc("Hambre antes de acostarte", P), n("Ultraprocesados que has comido hoy", 30, ""), esc("Energía a media tarde")],
    antes: [{ pregunta: "¿Comes ultraprocesados casi todos los días?", debe: true }, { pregunta: "¿Tienes o has tenido un trastorno de la conducta alimentaria?", debe: false }, NO_EMBARAZO, NO_ENFERMEDAD],
    durante: ["He seguido la pauta de mi grupo", "He comido hasta quedar satisfecho"], alFinal: ["Contar qué alimento echaste más de menos"],
    parar: "Deja el estudio si te mareas o si la comida empieza a preocuparte.", limites: "Cocinar más cambia también horarios y gasto, no solo la comida." },
  { id: "movil-fuera", dibujo: "noche", categoria: "sueno", plazas: 60, ejemplo: 51, votosEjemplo: [46, 2, 9], minutos: 1,
    titulo: "¿Dejar el móvil 30 minutos antes de acostarte te ayuda a dormir?",
    gancho: "Todos sabemos que deberíamos. Pocos lo han comprobado.",
    evidencia: "Un ensayo piloto de cuatro semanas dice que sí, pero solo participaron 38 personas.",
    fuentes: [f("He y otros, 2020", "10.1371/journal.pone.0228756")],
    grupos: [{ nombre: "Sin móvil", pauta: "Deja el móvil fuera de tu alcance desde 30 minutos antes de acostarte." }, { nombre: "Rutina de siempre", pauta: "Usa el móvil como sueles." }],
    medidas: [n("Minutos que tardaste en dormirte", 240, "min", P), esc("Calidad del sueño de anoche")],
    antes: [{ pregunta: "¿Usas el móvil en la cama casi todas las noches?", debe: true }, { pregunta: "¿Necesitas tenerlo a mano por trabajo o para cuidar de alguien?", debe: false }, NO_EMBARAZO, NO_ENFERMEDAD],
    durante: ["He seguido la pauta de mi grupo"], alFinal: ["Decir si vas a seguir haciéndolo"],
    parar: "Deja el estudio si duermes peor varias noches seguidas.", limites: "El tiempo que tardas en dormirte es una estimación tuya." },
  { id: "lista-tareas", dibujo: "lista", categoria: "sueno", plazas: 60, ejemplo: 18, votosEjemplo: [21, 6, 15], minutos: 6,
    titulo: "¿Escribir lo que tienes pendiente te ayuda a dormirte antes?",
    gancho: "Vaciar la cabeza en un papel suena bien. ¿O te desvela más?",
    evidencia: "En un laboratorio, 57 jóvenes durmieron una noche. Quienes escribieron sus tareas pendientes se durmieron antes que quienes escribieron las terminadas.",
    fuentes: [f("Scullin y otros, 2018", "10.1037/xge0000374")],
    grupos: [{ nombre: "Lo pendiente", pauta: "Antes de acostarte, escribe 5 minutos lo que tienes que hacer." }, { nombre: "Lo hecho", pauta: "Antes de acostarte, escribe 5 minutos lo que ya has hecho." }],
    medidas: [n("Minutos que tardaste en dormirte", 240, "min", P), esc("Calidad del sueño de anoche")],
    antes: [{ pregunta: "¿Repasar tus pendientes por la noche te genera mucha ansiedad?", debe: false }, { pregunta: "¿Puedes escribir 5 minutos cada noche?", debe: true }, NO_EMBARAZO, NO_ENFERMEDAD],
    durante: ["He escrito mi lista antes de acostarme"], alFinal: ["Decir si vas a seguir escribiendo"],
    parar: "Deja de escribir si te pone nervioso.", limites: "Los dos grupos escriben: no sabremos si es mejor que no escribir nada." },
  { id: "cafe-90", dibujo: "cafe", categoria: "comida", plazas: 60, ejemplo: 60, minutos: 1,
    titulo: "¿Esperar 90 minutos para el café evita el bajón de la tarde?",
    gancho: "Uno de los consejos más repetidos en redes sobre el café.",
    evidencia: "Una revisión de 2024 no encontró pruebas de que retrasar el café evite el bajón. Varios de sus autores declaran vínculos con el sector de los suplementos.",
    fuentes: [f("Antonio y otros, 2024", "10.1080/15502783.2024.2323919")],
    grupos: [{ nombre: "Esperar 90 minutos", pauta: "Primer café 90 minutos después de levantarte." }, { nombre: "Café al levantarte", pauta: "Primer café en los primeros 30 minutos." }],
    medidas: [{ nombre: "Somnolencia a las 16:00", tipo: "escala", min: 1, max: 9, cuando: "diario", ...P }, n("Cafés que has tomado hoy", 12, "")],
    antes: [{ pregunta: "¿Tomas café a diario por la mañana?", debe: true }, NO_EMBARAZO, NO_ENFERMEDAD],
    durante: ["He tomado el primer café a la hora de mi grupo"], alFinal: ["Decir a qué hora lo tomarás ahora"],
    parar: "Si te duele la cabeza por esperar, toma el café y deja el estudio.", limites: "Todos saben en qué grupo están, y eso influye en la somnolencia que anotan." },
  // ---------- Con hipótesis: regla de conclusión y tamaño fijados de antemano ----------
  { id: "respirar-tension", dibujo: "tension", categoria: "corazon", ejemplo: 73, votosEjemplo: [34, 5, 21], basal: 7, duracion: 28, minutos: 15, minima: 4, desviacion: 8, mejor: "menos",
    titulo: "¿Respirar despacio 10 minutos al día baja la tensión?",
    gancho: "Dos revisiones dicen cosas distintas. Si tienes tensiómetro en casa, puedes ayudar a resolverlo.",
    hipotesis: "En adultos con la tensión algo alta y sin medicación, respirar unas 6 veces por minuto la baja más que descansar sentado el mismo tiempo.",
    utilidad: "Millones de personas tienen la tensión algo alta sin llegar a tomar medicación. Si funciona, es gratis y se aprende en un minuto. Si no, sabremos que ese rato rinde más en otra cosa.",
    evidencia: "Una revisión de 17 estudios encontró 5,6 mmHg menos de tensión sistólica. Otra, de 22, no vio efecto claro con aparatos que guían la respiración. Los estudios se parecen poco entre sí.",
    fuentes: [f("Chaddha y otros, 2019", "10.1016/j.ctim.2019.03.005"), f("De Freitas Gonçalves y otros, 2022", "10.1002/hsr2.636")],
    grupos: [{ nombre: "Respiración lenta", pauta: "10 minutos al día, sentado. Coge aire en 4 segundos y suéltalo en 6, sin forzar." }, { nombre: "Descanso sentado", pauta: "10 minutos al día sentado y tranquilo, respirando como siempre y sin pantallas." }],
    medidas: [n("Tensión sistólica por la mañana", 240, "mmHg", { min: 70, ...P, ayuda: "Antes del café y tras 5 minutos sentado, con el brazo apoyado. Toma dos medidas separadas por un minuto y anota la media." }), n("Tensión diastólica por la mañana", 150, "mmHg", { min: 40, ayuda: "La media de las mismas dos medidas." }), n("Pulso", 180, "lpm", { min: 35 })],
    antes: [{ pregunta: "¿Tienes un tensiómetro automático de brazo?", debe: true }, { pregunta: "¿Tu tensión sistólica suele estar entre 120 y 139?", debe: true }, { pregunta: "¿Tomas medicación para la tensión o el corazón?", debe: false }, { pregunta: "¿Tienes una enfermedad de corazón, riñón o pulmón?", debe: false }, NO_EMBARAZO],
    durante: ["He hecho los 10 minutos de mi grupo", "No he cambiado la sal, el café ni el ejercicio"], alFinal: ["Decir si seguirás haciéndolo", "Anotar la marca del tensiómetro"],
    parar: "Deja de respirar así si te mareas. Pide cita médica si tu tensión pasa de 160/100 varios días. Llama al 112 si pasa de 180/110 con dolor de pecho, visión borrosa o debilidad.", limites: "Cada persona usa su propio tensiómetro. No sabremos si el efecto dura más de cuatro semanas." },
  { id: "siesta-reflejos", dibujo: "reflejos", categoria: "sueno", ejemplo: 96, votosEjemplo: [47, 8, 19], basal: 3, duracion: 10, minutos: 23, minima: 15, desviacion: 35, mejor: "menos",
    titulo: "¿Una siesta de 20 minutos mejora tus reflejos por la tarde?",
    gancho: "La medimos con una prueba de reflejos en el móvil, no con tu opinión.",
    hipotesis: "Una siesta de 20 minutos reduce el tiempo de reacción de la tarde más que descansar despierto el mismo tiempo.",
    utilidad: "Ayudaría a decidir si una pausa para dormir compensa en trabajos donde un despiste sale caro, como conducir o manejar máquinas.",
    evidencia: "Una revisión de estudios encontró mejoras pequeñas en atención tras la siesta. Casi todos se hicieron en laboratorio, y sus autores piden probarlo en condiciones reales.",
    fuentes: [f("Dutheil y otros, 2021", "10.3390/ijerph181910212")],
    grupos: [{ nombre: "Siesta de 20 minutos", pauta: "Entre las 13:00 y las 15:30, túmbate a oscuras con una alarma a los 20 minutos." }, { nombre: "Descanso despierto", pauta: "Entre las 13:00 y las 15:30, descansa 20 minutos sentado, sin pantallas y sin dormirte." }],
    medidas: [{ nombre: "Tiempo de reacción", tipo: "reaccion", cuando: "diario", ...P, ayuda: "Hazla entre las 16:30 y las 18:00, siempre con el mismo dispositivo y el mismo dedo, sentado y sin ruido." }, n("Minutos que crees que has dormido en la pausa", 60, "min"), n("Horas que dormiste anoche", 14, "h")],
    antes: [{ pregunta: "¿Puedes parar 20 minutos después de comer casi todos los días?", debe: true }, { pregunta: "¿Trabajas de noche o por turnos?", debe: false }, { pregunta: "¿Tienes insomnio, apnea u otro problema de sueño?", debe: false }, NO_EMBARAZO, NO_ENFERMEDAD],
    durante: ["He hecho la pausa de mi grupo", "He tomado el mismo café que siempre"], alFinal: ["Decir si seguirás haciendo la pausa"],
    parar: "Deja las siestas si empiezas a dormir mal por la noche. No conduzcas en la media hora después de despertarte.", limites: "Los móviles tardan distinto en responder. Por eso comparamos a cada persona consigo misma." },
  { id: "fuerza-mayores", dibujo: "silla", categoria: "deporte", ejemplo: 41, votosEjemplo: [38, 1, 9], basal: 0, duracion: 28, minutos: 10, edadMin: 60, edadMax: 80, minima: 2, desviacion: 3.5, mejor: "mas",
    titulo: "Más de 60: ¿bastan 10 minutos al día en casa para ganar fuerza en las piernas?",
    gancho: "Sin gimnasio ni pesas. Solo una silla, dos ratos al día y una prueba que usan los fisioterapeutas.",
    hipotesis: "En personas de 60 a 80 años, dos ratos diarios de 5 minutos de ejercicios con silla aumentan las veces que se levantan en 30 segundos.",
    utilidad: "La fuerza de las piernas ayuda a seguir siendo independiente. Un programa tan corto podría recomendarse en cualquier centro de salud.",
    evidencia: "En un piloto con 20 personas, la prueba de levantarse mejoró un 31 %. En otro a distancia, de 4 semanas, quienes no entrenaron mejoraron casi igual. Hace falta un estudio más grande.",
    fuentes: [f("Perkin y otros, 2019", "10.1155/2019/7516939"), f("Fyfe y otros, 2022", "10.1186/s12877-022-03207-z")],
    grupos: [{ nombre: "Ejercicios con silla", pauta: "Mañana y tarde, 5 minutos: levántate y siéntate, ponte de puntillas y marcha en el sitio. Un minuto cada uno, con pausas y la silla contra la pared." }, { nombre: "Actividad de siempre", pauta: "Sigue con tu actividad habitual. Al terminar te daremos los ejercicios." }],
    medidas: [n("Veces que te levantas de la silla en 30 segundos", 60, "veces", { cuando: "extremos", ...P, ayuda: "Silla sin ruedas contra la pared y brazos cruzados sobre el pecho. Cuenta solo las veces que quedas de pie del todo. Hazlo con alguien al lado." }), n("Minutos de ejercicio hoy", 240, "min"), { nombre: "Dolor o molestias hoy", tipo: "escala", min: 0, max: 10, cuando: "diario" }],
    antes: [{ pregunta: "¿Puedes levantarte de una silla sin usar las manos?", debe: true }, { pregunta: "¿Habrá alguien contigo el día de las pruebas?", debe: true }, { pregunta: "¿Te has caído en el último año o te mareas al levantarte?", debe: false }, { pregunta: "¿Tienes una enfermedad de corazón, pulmón o neurológica, o te han operado hace menos de seis meses?", debe: false }, { pregunta: "¿Un médico te ha dicho que no hagas ejercicio?", debe: false }],
    durante: ["He seguido la pauta de mi grupo", "He tenido un apoyo firme cerca"], alFinal: ["Repetir la prueba de la silla", "Contar si has tenido alguna caída"],
    parar: "Para si te duele el pecho, te mareas o te falta el aire. Llama al 112 si no se pasa. Deja el estudio si te caes.", limites: "Repetir la prueba ya mejora un poco el resultado. Por eso comparamos con un grupo que no entrena." },
  { id: "misma-hora", dibujo: "alarma", categoria: "sueno", ejemplo: 88, votosEjemplo: [40, 9, 23], basal: 7, duracion: 21, minutos: 2, minima: 1, desviacion: 2, mejor: "menos",
    titulo: "¿Levantarte a la misma hora también el fin de semana quita el sueño durante el día?",
    gancho: "Dormir hasta tarde el sábado parece descanso. Puede que sea parte del problema.",
    hipotesis: "En personas con horarios irregulares, levantarse siempre a la misma hora reduce la somnolencia del mediodía.",
    utilidad: "Es un cambio gratis que cualquiera entiende. Hoy se recomienda sobre todo por estudios que observan, no por estudios que prueban.",
    evidencia: "Una revisión de 2025 relaciona los horarios irregulares con peor salud y pide ensayos con sorteo. Un grupo de expertos matiza que recuperar sueño el fin de semana puede ayudar a quien duerme poco.",
    fuentes: [f("Kalkanis y otros, 2025", "10.1016/j.smrv.2025.102203"), f("Sletten y otros, 2023", "10.1016/j.sleh.2023.07.016")],
    grupos: [{ nombre: "Hora fija", pauta: "Levántate todos los días a la misma hora, con 30 minutos de margen. Si te falta sueño, acuéstate antes." }, { nombre: "Horario de siempre", pauta: "Mantén tus horarios habituales, también el fin de semana." }],
    medidas: [{ nombre: "Somnolencia a mediodía", tipo: "escala", min: 1, max: 9, cuando: "diario", ...P, ayuda: "Entre las 12:00 y las 14:00, antes de comer. 1 es muy despierto y 9, luchando contra el sueño." }, n("Hora a la que te has levantado", 24, "h", { ayuda: "Con decimales: las 7:30 son 7,5." }), n("Horas que has dormido", 14, "h")],
    antes: [{ pregunta: "¿Te levantas al menos hora y media más tarde los días libres?", debe: true }, { pregunta: "¿Duermes al menos 6 horas los días de trabajo?", debe: true }, { pregunta: "¿Trabajas de noche, por turnos o cuidas a un bebé?", debe: false }, NO_EMBARAZO, NO_ENFERMEDAD],
    durante: ["He seguido el horario de mi grupo", "No he recortado horas de sueño por el estudio"], alFinal: ["Decir si mantendrás el horario"],
    parar: "Deja el estudio si duermes menos de 6 horas varios días seguidos o te entra sueño al conducir.", limites: "La somnolencia la valora cada persona. Tres semanas no dicen nada de la salud a largo plazo." },
  { id: "pausas-espalda", dibujo: "espalda", categoria: "dolor", ejemplo: 112, votosEjemplo: [51, 2, 14], basal: 5, duracion: 28, minutos: 2, minima: 1, desviacion: 2, mejor: "menos",
    titulo: "¿Levantarte cada media hora alivia el dolor de espalda de oficina?",
    gancho: "Sin mesa elevable ni silla cara. Solo una alarma y dos minutos de pie.",
    hipotesis: "En personas que trabajan sentadas y tienen dolor lumbar leve, una pausa de 2 minutos cada media hora reduce el dolor al acabar la jornada.",
    utilidad: "Si funciona, cualquier empresa puede aplicarlo mañana sin comprar nada. Si no, ahorra alarmas inútiles.",
    evidencia: "Las mesas para trabajar de pie redujeron el dolor en un ensayo con 46 empleados y en otro piloto de 29. Son pocos, y no sabemos si basta con levantarse.",
    fuentes: [f("Ognibene y otros, 2016", "10.1097/jom.0000000000000615"), f("Johnston y otros, 2019", "10.1016/j.apergo.2018.12.006")],
    grupos: [{ nombre: "Pausa cada 30 minutos", pauta: "Los días de trabajo, pon una alarma cada 30 minutos. Levántate y camina 2 minutos." }, { nombre: "Jornada de siempre", pauta: "Trabaja como sueles, con tus pausas habituales." }],
    medidas: [{ nombre: "Dolor lumbar al acabar la jornada", tipo: "escala", min: 0, max: 10, cuando: "diario", ...P, ayuda: "0 es nada de dolor y 10, el peor que imaginas. Los días libres, anótalo a la misma hora." }, n("Horas sentado hoy", 20, "h"), n("Pausas que has hecho", 40, "")],
    antes: [{ pregunta: "¿Trabajas sentado al menos 6 horas al día?", debe: true }, { pregunta: "¿Te ha dolido la zona lumbar casi todas las semanas durante los últimos tres meses?", debe: true }, { pregunta: "¿El dolor baja por la pierna o notas hormigueo o debilidad?", debe: false }, { pregunta: "¿Te han operado de la espalda o estás en tratamiento por ella?", debe: false }, NO_EMBARAZO, { pregunta: "¿Tienes otra enfermedad que te cause dolor?", debe: false }],
    durante: ["He seguido la pauta de mi grupo", "No he empezado otro tratamiento para la espalda"], alFinal: ["Decir si mantendrás las pausas", "Contar si tomaste algo para el dolor"],
    parar: "Ve al médico si el dolor empeora o baja por la pierna. Ve a urgencias si pierdes fuerza, sensibilidad o el control de la orina.", limites: "Solo vale para dolor leve en trabajos de oficina." },
  { id: "kiwis", dibujo: "kiwi", categoria: "comida", ejemplo: 52, votosEjemplo: [36, 2, 10], basal: 7, duracion: 28, minutos: 2, minima: 0.2, desviacion: 0.35, mejor: "mas",
    titulo: "¿Dos kiwis al día ayudan con el estreñimiento?",
    gancho: "Un remedio de toda la vida con pocos estudios buenos detrás. De esto casi nadie habla, y afecta a mucha gente.",
    hipotesis: "En adultos con estreñimiento leve, comer dos kiwis verdes al día aumenta las deposiciones completas.",
    utilidad: "Daría a pacientes y médicos una opción barata antes de los laxantes, con una cifra clara de cuánto ayuda.",
    evidencia: "En un ensayo con 79 personas, el kiwi mejoró los síntomas de forma parecida a las ciruelas y la fibra. Una revisión ve la certeza baja y pide ensayos grandes y rigurosos.",
    fuentes: [f("Chey y otros, 2021", "10.14309/ajg.0000000000001149"), f("Eltorki y otros, 2022", "10.1155/2022/7596920")],
    grupos: [{ nombre: "Dos kiwis al día", pauta: "Come dos kiwis verdes al día, sin piel, a la hora que quieras. El resto, como siempre." }, { nombre: "Dieta de siempre", pauta: "Come como sueles y sin añadir kiwis. Al terminar podrás probarlos." }],
    medidas: [n("Deposiciones completas hoy", 10, "al día", { ...P, ayuda: "Cuenta solo las que te dejan sensación de haber vaciado del todo y sin laxante ese día." }), { nombre: "Forma de las heces (escala de Bristol)", tipo: "escala", min: 1, max: 7, cuando: "diario", ayuda: "1 son bolitas duras, 4 es lisa y blanda y 7, líquida. Si no has ido, repite la última." }, { nombre: "Hinchazón o gases", tipo: "escala", min: 0, max: 10, cuando: "diario" }],
    antes: [{ pregunta: "¿Sueles tener menos de cuatro deposiciones completas por semana?", debe: true }, { pregunta: "¿Eres alérgico al kiwi, al látex o al polen de abedul?", debe: false }, { pregunta: "¿Has visto sangre en las heces, has adelgazado sin querer o el cambio es reciente?", debe: false }, { pregunta: "¿Tienes una enfermedad de riñón o digestiva, o tomas laxantes u opioides a diario?", debe: false }, NO_EMBARAZO],
    durante: ["He seguido la pauta de mi grupo", "He bebido y comido fibra como siempre"], alFinal: ["Decir si seguirás tomando kiwis", "Contar si te sentaron mal"],
    parar: "Deja los kiwis si te pica la boca o te salen ronchas. Llama al 112 si te cuesta respirar. Ve al médico si ves sangre o tienes dolor fuerte.", limites: "El grupo de comparación sabe que no toma kiwis, y eso puede influir." },
  { id: "plan-pasos", dibujo: "pasos", categoria: "mente", ejemplo: 137, votosEjemplo: [30, 6, 28], basal: 7, duracion: 28, minutos: 2, minima: 1000, desviacion: 2500, mejor: "mas",
    titulo: "¿Escribir cuándo y dónde vas a andar te hace andar más?",
    gancho: "Querer moverse no basta. Probamos si un plan de una frase cambia lo que haces, contando tus pasos.",
    hipotesis: "Escribir cada noche cuándo, dónde y cómo se caminará aumenta los pasos diarios más que escribir solo el propósito de andar.",
    utilidad: "Serviría para diseñar mejores campañas, aplicaciones y consejos médicos sobre actividad física, con un método que no cuesta nada.",
    evidencia: "Una revisión de 13 ensayos vio un efecto pequeño, y solo cuando el plan se recordaba con el tiempo. Muchos participantes tenían enfermedades. Aquí lo probamos con repaso diario.",
    fuentes: [f("Silva y otros, 2018", "10.1371/journal.pone.0206294")],
    grupos: [{ nombre: "Plan concreto", pauta: "Cada noche escribe una frase: «Mañana, cuando [momento], andaré [minutos] por [lugar]»." }, { nombre: "Solo el propósito", pauta: "Cada noche escribe una frase: «Mañana quiero andar más»." }],
    medidas: [n("Pasos de hoy", 80000, "pasos", { ...P, ayuda: "Copia el total de tu móvil o reloj antes de acostarte. Usa siempre el mismo aparato." }), { nombre: "¿Has escrito tu frase para mañana?", tipo: "sino", cuando: "diario" }],
    antes: [{ pregunta: "¿Tu móvil o reloj cuenta los pasos y lo llevas casi todo el día?", debe: true }, { pregunta: "¿Andas menos de 8.000 pasos la mayoría de los días?", debe: true }, { pregunta: "¿Tienes una lesión o enfermedad que te impida andar 30 minutos?", debe: false }, NO_EMBARAZO],
    durante: ["He escrito la frase de mi grupo", "He llevado encima el contador"], alFinal: ["Decir si seguirás escribiendo el plan"],
    parar: "Deja de andar si te duele el pecho, te mareas o cojeas. Llama al 112 si el dolor de pecho no se pasa.", limites: "Saber que alguien cuenta tus pasos ya anima a andar. Eso afecta a los dos grupos por igual." },
  { id: "paseo-cena", dibujo: "glucosa", categoria: "corazon", ejemplo: 26, votosEjemplo: [27, 4, 6], basal: 3, duracion: 14, minutos: 18, minima: 10, desviacion: 20, mejor: "menos",
    titulo: "¿Pasear después de cenar baja más el azúcar que pasear antes?",
    gancho: "Mismo paseo, distinta hora. Para quienes ya llevan un sensor de glucosa.",
    hipotesis: "En adultos sin diabetes, caminar 15 minutos justo después de cenar reduce el pico de glucosa más que caminar los mismos 15 minutos antes.",
    utilidad: "Si solo cambia la hora y mejora el resultado, es un consejo fácil de dar a cualquiera que ya pasea.",
    evidencia: "Una revisión de ocho ensayos vio menos subida de glucosa al caminar después de comer que antes. Sumaban 116 personas, casi la mitad con diabetes, medían el efecto inmediato y tenían alto riesgo de sesgo. Falta probarlo en casa y durante días.",
    fuentes: [f("Engeroff y otros, 2023", "10.1007/s40279-022-01808-7")],
    grupos: [{ nombre: "Paseo después", pauta: "Camina 15 minutos a paso normal. Empieza antes de que pase media hora desde que acabas de cenar." }, { nombre: "Paseo antes", pauta: "Camina 15 minutos a paso normal en la hora antes de cenar." }],
    medidas: [n("Glucosa más alta en las 2 horas tras cenar", 400, "mg/dL", { min: 40, ...P, ayuda: "Mira la gráfica del sensor desde el primer bocado hasta dos horas después y anota el punto más alto." }), n("Glucosa justo antes de cenar", 400, "mg/dL", { min: 40 }), { nombre: "¿Has cenado algo parecido a lo de siempre?", tipo: "sino", cuando: "diario" }],
    antes: [{ pregunta: "¿Llevas ya un sensor de glucosa y te quedan al menos 17 días de uso?", debe: true }, { pregunta: "¿Tienes diabetes o tomas medicación para el azúcar?", debe: false }, { pregunta: "¿Puedes caminar 15 minutos seguidos sin molestias?", debe: true }, { pregunta: "¿Tienes alguna otra enfermedad del corazón o del metabolismo?", debe: false }, NO_EMBARAZO],
    durante: ["He dado el paseo a la hora de mi grupo", "No he cambiado lo que ceno por el estudio"], alFinal: ["Anotar la marca del sensor", "Decir a qué hora pasearás ahora"],
    parar: "Siéntate y come algo si tiemblas, sudas o te mareas. Pide cita médica si tu glucosa supera 200 varias veces.", limites: "Los sensores tienen error, y cada persona cena algo distinto." },
];

export const IDEAS = [["¿Dormir la siesta te quita sueño por la noche?", 64], ["¿Ducharse por la noche ayuda a dormir más que hacerlo por la mañana?", 38], ["¿Andar 10.000 pasos se nota más que andar 7.000?", 87], ["¿Escuchar música te hace rendir más al estudiar?", 45], ["¿Meditar 10 minutos al día baja el estrés en dos semanas?", 72]];

export const estudiosBase = () => BASE.map(({ id, dibujo, ejemplo, votosEjemplo, mio, ...e }) => ({ ...limpiar({ tipo: "azar", basal: 3, duracion: 14, plazas: e.minima && plazasPara(e.minima, e.desviacion), ...e }), id, dibujo }));

// ---------- Demostración ----------
function azar(semilla) { // Generador fijo: la demostración sale igual en cada navegador.
  let s = semilla;
  const u = () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  return { u, normal: () => Math.sqrt(-2 * Math.log(1 - u())) * Math.cos(2 * Math.PI * u()) };
}
function simular(e, cuantos, semilla, avance) {
  const r = azar(semilla), total = e.basal + e.duracion;
  return Array.from({ length: cuantos }, (_, i) => {
    const grupo = i % e.grupos.length, base = 5.5 + r.normal(), dias = avance ? 1 + Math.floor(r.u() * total) : total;
    const regs = [];
    for (let dia = 0; dia < dias; dia++) {
      if (r.u() < 0.1) continue;
      const valores = {};
      for (const m of e.medidas) valores[m.id] = m.tipo === "escala" ? Math.round(Math.min(m.max, Math.max(m.min, base + r.normal() * 1.4))) : Math.round(r.u() * Math.min(m.max, 90));
      regs.push({ dia, valores, cumple: dia >= e.basal ? e.durante.map(() => r.u() < 0.85) : [] });
    }
    return { grupo, dias, regs };
  });
}

/** Añade los estudios que falten y sus datos inventados, sin tocar lo que ya haya. Solo se usa en la demostración. */
export async function sembrarDemo(db, yo, ahora) {
  const extra = Object.fromEntries(BASE.map((b) => [b.id, b]));
  for (const e of estudiosBase()) {
    if (await db.get("estudio", e.id)) continue;
    const x = extra[e.id], d = { ...e, estado: "abierto", creado: ahora, autor: x.mio ? yo : null, ejemplo: x.ejemplo, votosEjemplo: x.votosEjemplo };
    if (e.id === "cafe-90") Object.assign(d, { estado: "cerrado", resultado: { ...calcular(e, simular(e, 60, 7, false)), simulado: true } });
    await db.put("estudio", e.id, d, { usuario: d.autor });
    if (!x.mio) continue;
    const gente = simular(e, 43, 21, true);
    for (const [i, p] of gente.entries()) {
      const persona = "demo-" + i;
      await db.put("participacion", `${e.id}:${persona}`, { estudio: e.id, usuario: persona, persona, codigo: "P-" + (0xa31f07 + i * 7919).toString(16).toUpperCase(), grupo: p.grupo, inicio: ahora - (p.dias - 1) * 864e5, zona: "Europe/Madrid" }, { padre: e.id, usuario: persona });
      for (const r of p.regs) await db.put("registro", `${persona}:${r.dia}`, { persona, ...r }, { padre: e.id });
    }
  }
  for (const [i, [texto, ejemplo]] of IDEAS.entries()) await db.put("idea", "idea-" + i, { id: "idea-" + i, texto, ejemplo }, {});
}
