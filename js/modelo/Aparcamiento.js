// Jerarquía de lugares donde aparcar.
//   Aparcamiento (abstracta)
//   ├── Emplazamiento (abstracta: plazas, posición en el mapa y tarifa)
//   │   ├── BolsaGratuita        → municipal, al aire libre y gratis
//   │   └── ParkingCerrado (abstracta: barrera, operador, horario)
//   │       ├── ParkingRotacion  → pide su disponibilidad a las fuentes
//   │       └── ParkingAbonados  → siempre "solo abonados"
//   └── ZonaCalle (abstracta: zona de pago en la calle, sin datos de ocupación)
//       ├── ZonaAzul
//       └── ZonaVerde
import { SoloAbonados } from "./Disponibilidad.js";
import { Tarifa } from "./Tarifa.js";
import { esc, euros, formatoHora } from "../util.js";

// Encapsulamiento: los datos son campos privados (#) y solo se leen con getters.
// Nadie de fuera puede cambiar las plazas o la posición de un parking por error.
export class Aparcamiento {
  #id; #nombre;
  constructor({ id, nombre }) {
    if (new.target === Aparcamiento) throw new TypeError("Aparcamiento es abstracta");
    if (!id || !nombre) throw new TypeError("Falta id o nombre");
    this.#id = id; this.#nombre = nombre;
  }
  get id() { return this.#id; }
  get nombre() { return this.#nombre; }
  /** Cada subclase decide cómo se describe su precio. */
  tarifaHtml() { throw new Error("tarifaHtml() no implementado"); }
}

/** Sitio con plazas y posición en el mapa: tiene tarifa, disponibilidad y ficha. */
export class Emplazamiento extends Aparcamiento {
  #plazas; #direccion; #lat; #lng; #tarifa; #enZbe;
  constructor({ id, nombre, plazas, direccion, lat, lng, tarifa, enZbe = false }) {
    super({ id, nombre });
    if (new.target === Emplazamiento) throw new TypeError("Emplazamiento es abstracta");
    if (!Number.isInteger(plazas) || plazas <= 0) throw new RangeError(`Plazas no válidas en ${id}`);
    if (!Number.isFinite(lat) || !Number.isFinite(lng)) throw new RangeError(`Coordenadas no válidas en ${id}`);
    if (!(tarifa instanceof Tarifa)) throw new TypeError(`Falta la tarifa en ${id}`);
    this.#plazas = plazas; this.#direccion = direccion; this.#lat = lat; this.#lng = lng;
    this.#tarifa = tarifa; this.#enZbe = enZbe;
  }
  get plazas() { return this.#plazas; }
  get direccion() { return this.#direccion; }
  get lat() { return this.#lat; }
  get lng() { return this.#lng; }
  get tarifa() { return this.#tarifa; }
  /** ¿Está dentro de la zona de bajas emisiones? null = sin confirmar. */
  get enZbe() { return this.#enZbe; }
  /** ¿El operador publica plazas libres en directo? */
  get enVivo() { return false; }
  /** Polimorfismo: cada tipo resuelve su disponibilidad a su manera. */
  disponibilidad(_servicio, _contexto) { throw new Error("disponibilidad() no implementado"); }
  tarifaHtml() { return this.tarifa.html(); }
  /** Filas propias de cada tipo en la ficha: [[título, html]]. */
  detalles() { return []; }
  fichaHtml(disp, puedeAvisar) {
    const p = disp.plazasLibres();
    const filas = [["Plazas totales", p?.total ?? this.plazas]];
    if (p) filas.push(["Ocupadas", p.ocupadas]);
    filas.push(["Precio", this.tarifaHtml()], ["Dirección", esc(this.direccion)], ...this.detalles());
    if (this.enZbe !== null) filas.push(["ZBE", this.enZbe ? "Dentro. Sin etiqueta ambiental no se puede entrar L–V laborables, 7–20 h" : "Fuera"]);
    filas.push(["Actualizado", disp.actualizadoTexto()]);
    let h = `<div class="pp"><h3>${esc(this.nombre)}</h3><div class="status">${disp.estadoHtml()}</div><dl>`;
    h += filas.map(([t, v]) => `<dt>${t}</dt><dd>${v}</dd>`).join("") + "</dl>" + disp.pistaHtml();
    h += `<a class="ir" href="https://www.google.com/maps/dir/?api=1&destination=${this.lat},${this.lng}&travelmode=driving" target="_blank" rel="noopener">Cómo llegar</a>`;
    if (puedeAvisar && disp.admiteAvisos) h += Emplazamiento.#botonesAviso(this.id);
    return h + "</div>";
  }
  static #botonesAviso(id) {
    return `<div class="rep" data-id="${id}">
      <button type="button" data-s="free" style="background:var(--free)">Hay sitio</button>
      <button type="button" data-s="few" style="background:var(--few)">Pocas</button>
      <button type="button" data-s="full" style="background:var(--full)">Lleno</button></div>
      <p class="note">¿Estás aquí? Avisa a los demás.</p>`;
  }
}

/** Bolsa de aparcamiento municipal al aire libre y gratuita. */
export class BolsaGratuita extends Emplazamiento {
  // Sin datos de ocupación no hay previsión: aquí solo cuentan los avisos de conductores.
  disponibilidad(servicio, contexto) { return servicio.resolver(this, { ...contexto, prevision: () => null }); }
  detalles() { return [["Tipo", "Aparcamiento municipal gratuito al aire libre"]]; }
}

export class ParkingCerrado extends Emplazamiento {
  #operador; #horario; #telefono; #zona; #enVivo; #galibo;
  constructor({ operador, horario = null, telefono = null, zona, enVivo = false, galibo = null, ...resto }) {
    super(resto);
    if (new.target === ParkingCerrado) throw new TypeError("ParkingCerrado es abstracta");
    this.#operador = operador; this.#horario = horario; this.#telefono = telefono;
    this.#zona = zona; this.#enVivo = Boolean(enVivo); this.#galibo = galibo;
  }
  get operador() { return this.#operador; }
  get horario() { return this.#horario; }
  get telefono() { return this.#telefono; }
  get zona() { return this.#zona; }
  get enVivo() { return this.#enVivo; }
  detalles() {
    const filas = [["Horario", esc(this.horario ?? "Sin dato")]];
    if (this.#galibo) filas.push(["Altura máxima", `${this.#galibo.toLocaleString("es-ES")} m`]);
    filas.push(["Gestión", esc(this.operador) + (this.telefono ? " · " + this.telefono : "")]);
    return filas;
  }
}

export class ParkingRotacion extends ParkingCerrado {
  disponibilidad(servicio, contexto) { return servicio.resolver(this, contexto); }
}

export class ParkingAbonados extends ParkingCerrado {
  disponibilidad() { return new SoloAbonados(); }
}

export class ZonaCalle extends Aparcamiento {
  #horarios; #tarifas; #notas; #pago;
  constructor({ id, nombre, horarios, tarifas, notas = [], pago = null }) {
    super({ id, nombre });
    if (new.target === ZonaCalle) throw new TypeError("ZonaCalle es abstracta");
    // Copias congeladas: quien las lea no puede modificar la zona.
    this.#horarios = Object.freeze(horarios.map((h) => Object.freeze({ ...h })));
    this.#tarifas = Object.freeze([...tarifas]);
    this.#notas = Object.freeze([...notas]);
    this.#pago = pago && Object.freeze({ ...pago });
  }
  get horarios() { return this.#horarios; }
  get tarifas() { return this.#tarifas; }
  get notas() { return this.#notas; }
  /** Texto para el comparador: ¿sirve la zona para esta estancia y cuánto cuesta? */
  consultaHtml(llegada, minutos) {
    if (!this.#pago) return "";
    const { horario, euroHora, minimo, maxMinutos } = this.#pago;
    const pagados = horario.minutosDentro(llegada, minutos);
    const cuando = `llegando a las ${formatoHora(llegada.hora)}`;
    if (pagados === 0) return `<b>Gratis</b> ${cuando}: toda tu estancia queda fuera del horario de pago.`;
    if (pagados > maxMinutos) return `<b>No te sirve</b> ${cuando}: el máximo es de ${maxMinutos / 60} h en horario de pago.`;
    return `<b>${euros(Math.max(minimo, Math.round((pagados / 60) * euroHora * 100) / 100))}</b> ${cuando}: pagas ${pagados} min. Máximo ${maxMinutos / 60} h.`;
  }
  /** Cada zona tiene su color en la tarjeta. */
  get colorVariable() { throw new Error("colorVariable no implementado"); }
  tarifaHtml() { return this.tarifas.length > 1 ? `<ul>${this.tarifas.map((t) => `<li>${t}</li>`).join("")}</ul>` : `<p><b>Tarifa:</b> ${this.tarifas[0]}</p>`; }
  tarjetaHtml() {
    return `<div class="zone"><h2><i style="background:var(${this.colorVariable})"></i>${esc(this.nombre)}</h2>
      ${this.horarios.map((h) => `<p><b>${h.titulo}:</b> ${h.texto}</p>`).join("")}
      ${this.tarifaHtml()}
      ${this.notas.map((n) => `<p>${n}</p>`).join("")}</div>`;
  }
}
export class ZonaAzul extends ZonaCalle { get colorVariable() { return "--zblue"; } }
export class ZonaVerde extends ZonaCalle { get colorVariable() { return "--zgreen"; } }
