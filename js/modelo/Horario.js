// Franjas de una semana tipo (0 = domingo). No conoce los festivos: quien lo usa debe avisarlo.
const DIA = 24 * 60;

export class HorarioSemanal {
  #franjas;
  /** franjas: [{ dias: [1, 2…], de: 9.5, a: 13 }] con horas decimales. */
  constructor(franjas) {
    for (const f of franjas) if (!(f.de >= 0 && f.a <= 24 && f.de < f.a)) throw new RangeError("Franja no válida");
    this.#franjas = Object.freeze(franjas.map((f) => Object.freeze({ dias: Object.freeze([...f.dias]), de: f.de, a: f.a })));
  }
  /** Minutos de la estancia que caen dentro del horario. llegada: { dia, hora } */
  minutosDentro(llegada, duracion) {
    const inicio = llegada.hora * 60, fin = inicio + duracion;
    let total = 0;
    for (let n = 0; n * DIA < fin; n++) {
      const dia = (llegada.dia + n) % 7;
      for (const f of this.#franjas) {
        if (!f.dias.includes(dia)) continue;
        total += Math.max(0, Math.min(fin, n * DIA + f.a * 60) - Math.max(inicio, n * DIA + f.de * 60));
      }
    }
    return Math.round(total);
  }
}

/** Zona de bajas emisiones: laborables de lunes a viernes, 7–20 h (web.girona.cat/zbe). */
export const HORARIO_ZBE = new HorarioSemanal([{ dias: [1, 2, 3, 4, 5], de: 7, a: 20 }]);
