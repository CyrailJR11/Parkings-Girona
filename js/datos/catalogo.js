// Datos estáticos (fuentes: Ajuntament de Girona, TMG, Saba, Telpark). Aquí se crean los objetos.
// Posición de los parkings: enlaces de «Ubicació» de la lista municipal. Tarifas: solo las publicadas por el operador.
import { ParkingRotacion, ParkingAbonados, BolsaGratuita, ZonaAzul, ZonaVerde } from "../modelo/Aparcamiento.js";
import { TarifaPorMinuto, TarifaOrientativa, TarifaGratis, TarifaNoDisponible } from "../modelo/Tarifa.js";
import { Destino } from "../modelo/Comparador.js";
import { HorarioSemanal } from "../modelo/Horario.js";

const COMPROBADA = "24/12/2026";
const AJ = "https://web.girona.cat/mobilitat/aparcaments-municipals";
const TMG_HORARIO = "24 h (atención L–V 6:30–21:30)";
const tmg = (pdf) => new TarifaPorMinuto({ euroMinuto: 0.034333, maximoDia: 15, url: `https://www.girona.cat/adminwebs/docs/t/m/${pdf}.pdf`, comprobada: COMPROBADA });
const saba = (pagina, primeraHora) => new TarifaOrientativa({ primeraHora, url: "https://www.saba.es/ca/parking-girona/" + pagina, comprobada: COMPROBADA });
const sinPrecio = new TarifaNoDisponible({ url: AJ });

export const PARKINGS = Object.freeze([
  new ParkingRotacion({ id: "emili-grahit", nombre: "Emili Grahit", plazas: 326, operador: "TMG", direccion: "C. d'Emili Grahit, 4", horario: TMG_HORARIO, telefono: "972 486 682", galibo: 2.1, tarifa: tmg("tmg_tarifes_emili_grahit"), lat: 41.97492, lng: 2.81965, zona: "eixample" }),
  new ParkingRotacion({ id: "miquel-palol", nombre: "Pl. Miquel de Palol", plazas: 218, operador: "TMG", direccion: "Pl. de Miquel de Palol, 72", horario: TMG_HORARIO, telefono: "972 223 382", galibo: 2.1, tarifa: tmg("tmg_tarifes_miquel_palol"), lat: 41.98265, lng: 2.81456, zona: "eixample", enZbe: true }),
  new ParkingAbonados({ id: "pallol", nombre: "Pl. del Pallol", plazas: 40, operador: "TMG", direccion: "Pl. del Pallol", tarifa: sinPrecio, lat: 41.98328, lng: 2.82576, zona: "centre", enZbe: true }),
  new ParkingRotacion({ id: "calvet", nombre: "Pl. Calvet i Rubalcaba", plazas: 380, operador: "Parking Pl. Catalunya", direccion: "Pl. de Francesc Calvet i Rubalcaba", telefono: "972 212 120", tarifa: sinPrecio, lat: 41.97913, lng: 2.82312, zona: "centre", enZbe: true }),
  new ParkingRotacion({ id: "vista-alegre", nombre: "Parc de Vista Alegre", plazas: 90, operador: "Guimerà Nou", direccion: "Parc de Vista Alegre", tarifa: sinPrecio, lat: 41.97619, lng: 2.82627, zona: "periferia" }),
  new ParkingRotacion({ id: "u-octubre", nombre: "Pl. U d'Octubre / Josep Pla", plazas: 407, operador: "Parking Pl. Constitució", direccion: "Pl. de l'U d'Octubre de 2017", tarifa: sinPrecio, lat: 41.98411, lng: 2.82077, zona: "eixample", enZbe: true }),
  new ParkingRotacion({ id: "pompeu-fabra", nombre: "Saba Santa Caterina (Generalitat)", plazas: 444, operador: "SABA", direccion: "Pl. de l'Hospital", galibo: 2.1, tarifa: saba("parking-saba-santa-caterina", 2.95), enVivo: true, lat: 41.98134, lng: 2.8206, zona: "centre", enZbe: true }),
  new ParkingRotacion({ id: "berenguer", nombre: "Saba Berenguer Carnisser", plazas: 427, operador: "SABA", direccion: "C. de Berenguer Carnicer (Nous Jutjats)", galibo: 1.9, tarifa: saba("parking-saba-berenguer-i-carnicer", 2.35), enVivo: true, lat: 41.98701, lng: 2.82213, zona: "centre", enZbe: true }),
  new ParkingRotacion({ id: "santa-eugenia", nombre: "Central Marquina (Pl. Santa Eugènia)", plazas: 345, operador: "Telpark (EMPARK)", direccion: "C. de Santa Eugènia, 9-11", horario: "24 h", telefono: "972 485 089", galibo: 2.1, tarifa: new TarifaOrientativa({ primeraHora: 1.95, maximoDia: 24, url: "https://www.telpark.com/es/ciudades/girona/parking-central-marquina/", comprobada: COMPROBADA }), lat: 41.98109, lng: 2.81638, zona: "estacio", enZbe: true }),
  new ParkingRotacion({ id: "trueta", nombre: "Hospital Josep Trueta", plazas: 122, operador: "Tadifi", direccion: "Av. de França (Hospital Trueta)", tarifa: sinPrecio, lat: 41.99915, lng: 2.81874, zona: "hospital" }),
  new ParkingAbonados({ id: "marva", nombre: "Pl. General Marvà", plazas: 39, operador: "Projectes i Disseny", direccion: "Pl. del General Marvà", tarifa: sinPrecio, lat: 41.98103, lng: 2.8241, zona: "centre", enZbe: null }),
  new ParkingAbonados({ id: "pou-rodo", nombre: "Pl. Pou Rodó", plazas: 40, operador: "Rubau Tarrés", direccion: "C. del Pou Rodó", tarifa: sinPrecio, lat: 41.98867, lng: 2.82463, zona: "centre", enZbe: true }),
  new ParkingRotacion({ id: "saba-estacio", nombre: "Saba Estació Tren", plazas: 358, operador: "SABA", direccion: "C. de Pierre Vilar, 2", galibo: 4.1, tarifa: saba("parking-saba-estacio-tren-girona", 2), enVivo: true, lat: 41.97849, lng: 2.81674, zona: "estacio", enZbe: true }),
]);

// Bolsas gratuitas fuera de la ZBE: plano oficial de junio de 2025 (plazas y gratuidad) y Girona App (posición).
const gratis = new TarifaGratis({ url: "https://web.girona.cat/documents/20147/271997/planol-aparcaments-fora-zbe-girona.pdf", comprobada: COMPROBADA });
const bolsa = (id, nombre, plazas, lat, lng) => new BolsaGratuita({ id, nombre, direccion: nombre, plazas, lat, lng, tarifa: gratis });

export const BOLSAS = Object.freeze([
  bolsa("gratis-taiala-nord", "Ctra. de Taialà (Domeny)", 67, 41.994405, 2.80335),
  bolsa("gratis-font-abat", "Camí de la Font de l'Abat", 187, 41.992899, 2.81809),
  bolsa("gratis-tharrats-2", "C. Joan Josep Tharrats Vidal, 2", 400, 41.992867, 2.818948),
  bolsa("gratis-tharrats-4", "C. Joan Josep Tharrats Vidal, 4", 171, 41.992078, 2.819742),
  bolsa("gratis-taiala-1", "Ctra. de Taialà, 1", 193, 41.991407, 2.808659),
  bolsa("gratis-fontajau", "Fontajau (Av. Josep Tarradellas)", 600, 41.991726, 2.811792),
  bolsa("gratis-pedret", "Rotonda de Pedret (La Copa)", 450, 41.990068, 2.822253),
  bolsa("gratis-fora-muralla", "Passeig Fora Muralla", 55, 41.98354, 2.827663),
  bolsa("gratis-gironella", "C. Josep Maria Gironella", 141, 41.974863, 2.814971),
  bolsa("gratis-grahit-onyar", "C. Emili Grahit (junto al Onyar)", 137, 41.974033, 2.825775),
  bolsa("gratis-montfalgars", "C. Montfalgars", 54, 41.973899, 2.801003),
  bolsa("gratis-pau-vila", "C. Pau Vila i Dinarès", 341, 41.972574, 2.81805),
  bolsa("gratis-ermessenda", "Parc Comtessa Ermessenda", 81, 41.972159, 2.812611),
  bolsa("gratis-marti-sureda-2", "C. Martí Sureda, 2", 60, 41.970524, 2.812289),
  bolsa("gratis-marti-sureda", "C. Martí Sureda", 157, 41.969583, 2.813319),
  bolsa("gratis-castanyer", "C. Maria Castanyer i Figueras, 3", 142, 41.969783, 2.802752),
  bolsa("gratis-tuyet", "C. Andreu Tuyet i Santamaria", 80, 41.972119, 2.828339),
  bolsa("gratis-barcelona-111", "C. Barcelona, 111", 85, 41.9705, 2.814875),
  bolsa("gratis-lluis-pericot", "Av. Lluís Pericot, 61", 235, 41.965555, 2.818995),
  bolsa("gratis-montilivi", "Av. Montilivi", 100, 41.96393, 2.827617),
  bolsa("gratis-montilivi-141", "Av. Montilivi, 141", 80, 41.961433, 2.826866),
  bolsa("gratis-udg-oest", "C. Universitat de Girona (oeste)", 150, 41.962087, 2.827606),
  bolsa("gratis-udg-est", "C. Universitat de Girona (este)", 186, 41.961281, 2.831576),
  bolsa("gratis-stephenson", "C. George Stephenson", 90, 41.961002, 2.808317),
]);

// Destinos habituales (posición: OpenStreetMap).
export const DESTINOS = Object.freeze([
  new Destino({ id: "rambla", nombre: "Centro (Rambla de la Llibertat)", lat: 41.98405, lng: 2.82419 }),
  new Destino({ id: "catedral", nombre: "Catedral y Barri Vell", lat: 41.98751, lng: 2.82627 }),
  new Destino({ id: "independencia", nombre: "Pl. de la Independència", lat: 41.98587, lng: 2.82355 }),
  new Destino({ id: "estacio", nombre: "Estación de tren y autobuses", lat: 41.97947, lng: 2.81677 }),
  new Destino({ id: "mercat", nombre: "Mercat del Lleó", lat: 41.97962, lng: 2.82288 }),
  new Destino({ id: "auditori", nombre: "Auditori y Palau de Congressos", lat: 41.98575, lng: 2.81154 }),
  new Destino({ id: "trueta", nombre: "Hospital Josep Trueta", lat: 41.99769, lng: 2.82017 }),
  new Destino({ id: "fontajau", nombre: "Pavelló de Fontajau", lat: 41.99035, lng: 2.81087 }),
  new Destino({ id: "montilivi", nombre: "Estadi de Montilivi", lat: 41.96123, lng: 2.829 }),
]);

export const ZONAS = Object.freeze([
  new ZonaAzul({
    id: "zona-azul", nombre: "Zona azul",
    horarios: [
      { titulo: "Horario", texto: "lunes a sábado laborables, 9:30–13 h y 16–20 h. En Sant Narcís: L–V 9:30–13 h y 17–20 h, sábados 9:30–13 h. Fuera de horario es gratis." },
    ],
    tarifas: ["1,20 € la hora, máximo 2 horas (2,40 €). Mínimo 0,35 €."],
    pago: {
      euroHora: 1.2, minimo: 0.35, maxMinutos: 120,
      horario: new HorarioSemanal([{ dias: [1, 2, 3, 4, 5, 6], de: 9.5, a: 13 }, { dias: [1, 2, 3, 4, 5, 6], de: 16, a: 20 }]),
    },
    notas: ["<b>Anular denuncia:</b> 6,85 € antes de 24 h."],
  }),
  new ZonaVerde({
    id: "zona-verde", nombre: "Zona verde",
    horarios: [
      { titulo: "Horario Güell-Devesa", texto: "lunes a sábado laborables, 8–20 h." },
      { titulo: "Horario Pedreres-Vista Alegre", texto: "L–V 9:30–13 h y 17–20 h, sábados 9:30–13 h." },
    ],
    tarifas: [
      "No residentes en Girona: 1,20 €/h, máximo 2 h.",
      "Residentes en Girona (fuera de la zona): 0,65 €/h, máximo 6 h.",
      "Residentes de la zona: 0,35 € al día.",
      "Riu Güell (entre rotondas del Rellotge y la Devesa): 2 h gratis martes y sábados de mercado, 8–14 h.",
    ],
  }),
]);
