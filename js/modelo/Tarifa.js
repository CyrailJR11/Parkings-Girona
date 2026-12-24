// Jerarquía de tarifas: cada una sabe calcular cuánto cuesta una estancia y con qué certeza.
//   Tarifa (abstracta: enlace oficial y fecha en que se comprobó)
//   ├── TarifaPorMinuto     precio exacto por minuto con máximo por 24 h (TMG)
//   ├── TarifaOrientativa   solo se publica el precio de una hora (Saba, Telpark)
//   ├── TarifaGratis
//   └── TarifaNoDisponible  no hay precio oficial publicado: nunca se inventa
import { euros } from "../util.js";

/** Resultado de un cálculo. importe = null si no se puede saber. */
export class Coste {
  #importe; #etiqueta; #nota;
  constructor(importe, etiqueta, nota) { this.#importe = importe; this.#etiqueta = etiqueta; this.#nota = nota; }
  get importe() { return this.#importe; }
  get conocido() { return this.#importe !== null; }
  /** Palabra corta bajo el importe: qué tipo de cifra es. */
  get etiqueta() { return this.#etiqueta; }
  get nota() { return this.#nota; }
  get texto() { return this.conocido ? euros(this.#importe) : "?"; }
}

export class Tarifa {
  static DIA = 24 * 60;
  #url; #comprobada;
  constructor({ url, comprobada = null }) {
    if (new.target === Tarifa) throw new TypeError("Tarifa es abstracta");
    if (!/^https:\/\//.test(url ?? "")) throw new TypeError("La tarifa necesita su enlace oficial");
    this.#url = url; this.#comprobada = comprobada;
  }
  get url() { return this.#url; }
  get comprobada() { return this.#comprobada; }
  /** Color del marcador en el comparador. */
  get colorVariable() { return "--sign"; }
  /** Devuelve un Coste para los minutos indicados. */
  coste(_minutos) { throw new Error("coste() no implementado"); }
  resumen() { throw new Error("resumen() no implementado"); }
  html() {
    const fecha = this.comprobada ? ` <span class="fecha">(comprobado el ${this.comprobada})</span>` : "";
    return `${this.resumen()} · <a href="${this.url}" target="_blank" rel="noopener">fuente oficial</a>${fecha}`;
  }
}

export class TarifaPorMinuto extends Tarifa {
  #euroMinuto; #maximoDia;
  constructor({ euroMinuto, maximoDia, ...resto }) {
    super(resto);
    if (!(euroMinuto > 0) || !(maximoDia > 0)) throw new RangeError("Tarifa por minuto no válida");
    this.#euroMinuto = euroMinuto; this.#maximoDia = maximoDia;
  }
  coste(minutos) {
    const dias = Math.floor(minutos / Tarifa.DIA), resto = minutos % Tarifa.DIA;
    const importe = dias * this.#maximoDia + Math.min(this.#maximoDia, resto * this.#euroMinuto);
    return new Coste(Math.round(importe * 100) / 100, "tarifa oficial", "Calculado con la tarifa oficial por minuto.");
  }
  resumen() { return `${euros(this.#euroMinuto * 60)}/h, se paga por minutos, máximo ${euros(this.#maximoDia)} en 24 h`; }
}

export class TarifaOrientativa extends Tarifa {
  /** Más allá de estas horas, multiplicar el precio de una hora ya no es fiable. */
  static HORAS_FIABLES = 4;
  #primeraHora; #maximoDia;
  constructor({ primeraHora, maximoDia = null, ...resto }) {
    super(resto);
    if (!(primeraHora > 0)) throw new RangeError("Tarifa orientativa no válida");
    this.#primeraHora = primeraHora; this.#maximoDia = maximoDia;
  }
  coste(minutos) {
    const horas = minutos / 60;
    if (horas <= 1) return new Coste(this.#primeraHora, "1.ª hora", "Precio «desde» publicado para una hora.");
    if (horas <= TarifaOrientativa.HORAS_FIABLES) {
      const importe = Math.round(this.#primeraHora * horas * 100) / 100;
      return new Coste(importe, "aprox.", "Aproximado: el operador solo publica el precio de una hora.");
    }
    if (this.#maximoDia && horas <= 24) return new Coste(this.#maximoDia, "como mucho", "Máximo diario publicado por el operador.");
    return new Coste(null, "sin precio", "El operador no publica el precio de estancias largas.");
  }
  resumen() { return `Desde ${euros(this.#primeraHora)} la primera hora` + (this.#maximoDia ? `, máximo ${euros(this.#maximoDia)} al día` : ""); }
}

export class TarifaGratis extends Tarifa {
  get colorVariable() { return "--free"; }
  coste() { return new Coste(0, "gratis", "Gratuito según el Ajuntament."); }
  resumen() { return "Gratis"; }
}

export class TarifaNoDisponible extends Tarifa {
  get colorVariable() { return "--unk"; }
  coste() { return new Coste(null, "sin precio", "Precio no disponible: no hemos encontrado una tarifa oficial publicada."); }
  resumen() { return "Precio no disponible"; }
  html() { return `Precio no disponible · <a href="${this.url}" target="_blank" rel="noopener">más información</a>`; }
}
