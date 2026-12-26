// Estudios de partida. Son propuestas: en el servicio real entran en «revisión» y un médico decide si se abren.
import { calcular, limpiar } from "./servicio.js";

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
];

export const IDEAS = [["¿Dormir la siesta te quita sueño por la noche?", 64], ["¿Ducharse por la noche ayuda a dormir más que hacerlo por la mañana?", 38], ["¿Andar 10.000 pasos se nota más que andar 7.000?", 87], ["¿Escuchar música te hace rendir más al estudiar?", 45], ["¿Meditar 10 minutos al día baja el estrés en dos semanas?", 72]];

export const estudiosBase = () => BASE.map(({ id, dibujo, ejemplo, votosEjemplo, mio, ...e }) => ({ ...limpiar({ tipo: "azar", basal: 3, duracion: 14, ...e }), id, dibujo }));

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

/** Rellena un almacén vacío con los estudios y con datos inventados. Solo se usa en la demostración. */
export async function sembrarDemo(db, yo, ahora) {
  const extra = Object.fromEntries(BASE.map((b) => [b.id, b]));
  for (const e of estudiosBase()) {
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
