// Responde a «¿dónde me conviene aparcar?»: junta precio, minutos a pie y disponibilidad.
import { HORARIO_ZBE } from "./Horario.js";

/** Sitio al que va la persona. */
export class Destino {
  #id; #nombre; #lat; #lng;
  constructor({ id, nombre, lat, lng }) {
    if (!id || !nombre || !Number.isFinite(lat) || !Number.isFinite(lng)) throw new TypeError("Destino no válido");
    this.#id = id; this.#nombre = nombre; this.#lat = lat; this.#lng = lng;
  }
  get id() { return this.#id; }
  get nombre() { return this.#nombre; }
  get lat() { return this.#lat; }
  get lng() { return this.#lng; }
}

/** Un aparcamiento evaluado para un destino y una estancia concretos. */
export class Opcion {
  #lugar; #disp; #coste; #minutosPie; #impedimento;
  constructor({ lugar, disp, coste, minutosPie, impedimento = null }) {
    this.#lugar = lugar; this.#disp = disp; this.#coste = coste; this.#minutosPie = minutosPie; this.#impedimento = impedimento;
  }
  get lugar() { return this.#lugar; }
  get disp() { return this.#disp; }
  get coste() { return this.#coste; }
  get minutosPie() { return this.#minutosPie; }
  /** Motivo por el que ahora no sirve, o null. */
  get impedimento() { return this.#impedimento; }
}

/** Forma de ordenar. Cada criterio da una puntuación: menor es mejor. */
export class Criterio {
  constructor() { if (new.target === Criterio) throw new TypeError("Criterio es abstracta"); }
  puntuacion(_opcion) { throw new Error("puntuacion() no implementado"); }
  /** Lo que no sirve va siempre al final; los empates los decide la distancia. */
  ordenar(opciones) {
    const clave = (o) => [o.impedimento ? 1 : 0, this.puntuacion(o), o.minutosPie];
    return [...opciones].sort((a, b) => {
      const ka = clave(a), kb = clave(b);
      for (let i = 0; i < ka.length; i++) if (ka[i] !== kb[i]) return ka[i] < kb[i] ? -1 : 1;
      return 0;
    });
  }
}
export class CriterioEquilibrado extends Criterio {
  /** Cada minuto a pie (luego hay que volver) pesa como 30 céntimos. */
  static EUROS_POR_MINUTO = 0.3;
  puntuacion(o) { return o.coste.conocido ? o.coste.importe + o.minutosPie * CriterioEquilibrado.EUROS_POR_MINUTO : Infinity; }
}
export class CriterioPrecio extends Criterio {
  puntuacion(o) { return o.coste.conocido ? o.coste.importe : Infinity; }
}
export class CriterioCercania extends Criterio {
  puntuacion(o) { return o.minutosPie; }
}

export class Comparador {
  /** Las calles no van en línea recta: se añade un 30 % y se camina a 80 m por minuto. */
  static RODEO = 1.3;
  static METROS_POR_MINUTO = 80;
  static MAX_MINUTOS_PIE = 25;
  #lugares; #servicio;
  constructor(lugares, servicio) { this.#lugares = lugares; this.#servicio = servicio; }

  static minutosAPie(a, b) {
    const rad = Math.PI / 180, x = (b.lng - a.lng) * rad * Math.cos(((a.lat + b.lat) / 2) * rad), y = (b.lat - a.lat) * rad;
    return Math.max(1, Math.round((Math.hypot(x, y) * 6371000 * Comparador.RODEO) / Comparador.METROS_POR_MINUTO));
  }

  /** Devuelve { opciones, dePago, lejos }. dePago = la de pago más próxima que sirve; lejos = nada queda a una distancia razonable a pie. */
  comparar({ destino, llegada, minutos, sinEtiqueta, criterio, contexto }) {
    const zbeActiva = sinEtiqueta && HORARIO_ZBE.minutosDentro(llegada, minutos) > 0;
    const todas = [];
    for (const lugar of this.#lugares) {
      const disp = lugar.disponibilidad(this.#servicio, contexto);
      if (!disp.admiteRotacion) continue;
      const impedimento = zbeActiva && lugar.enZbe ? "Dentro de la ZBE: tu coche no puede entrar a esa hora"
        : disp.nivel === "full" && !disp.esPrevision ? "Lleno ahora mismo" : null;
      todas.push(new Opcion({ lugar, disp, impedimento, coste: lugar.tarifa.coste(minutos), minutosPie: Comparador.minutosAPie(lugar, destino) }));
    }
    const cerca = todas.filter((o) => o.minutosPie <= Comparador.MAX_MINUTOS_PIE);
    const lejos = cerca.length === 0;
    const base = lejos ? new CriterioCercania().ordenar(todas).slice(0, 5) : cerca;
    const dePago = new CriterioCercania().ordenar(base).find((o) => !o.impedimento && o.coste.importe > 0) ?? null;
    return { opciones: criterio.ordenar(base), dePago, lejos };
  }
}
