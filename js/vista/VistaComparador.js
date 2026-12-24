// Resultados de «¿dónde me conviene aparcar?».
import { esc } from "../util.js";

export class VistaComparador {
  static VISIBLES = 6;
  #ul; #alSeleccionar; #todas = false; #ultimo = null;
  constructor(ul, alSeleccionar) { this.#ul = ul; this.#alSeleccionar = alSeleccionar; }

  /** Al cambiar la pregunta se vuelve a la lista corta. */
  plegar() { this.#todas = false; }

  pintar({ opciones, dePago, lejos }, seleccionado) {
    this.#ultimo = [{ opciones, dePago, lejos }, seleccionado];
    this.#ul.innerHTML = lejos ? `<li class="aviso">No hay aparcamientos a menos de 25 minutos a pie. Estos son los más próximos.</li>` : "";
    const visibles = this.#todas ? opciones : opciones.slice(0, VistaComparador.VISIBLES);
    // La de pago más cercana siempre se ve: es la alternativa si lo gratuito está lleno.
    if (dePago && !visibles.includes(dePago)) visibles[visibles.length - 1] = dePago;
    visibles.forEach((o, i) => {
      const chip = i === 0 && !o.impedimento && o.coste.conocido ? "Mejor opción" : o === dePago ? "De pago más cercano" : "";
      this.#ul.appendChild(this.#fila(o, chip, seleccionado));
    });
    if (visibles.length < opciones.length) {
      const li = document.createElement("li"); li.className = "mas";
      const b = document.createElement("button"); b.type = "button"; b.className = "btn";
      b.textContent = `Ver ${opciones.length - visibles.length} opciones más`;
      b.addEventListener("click", () => { this.#todas = true; this.pintar(...this.#ultimo); });
      li.appendChild(b); this.#ul.appendChild(li);
    }
  }
  #fila(o, chip, seleccionado) {
    const li = document.createElement("li");
    li.className = "item" + (seleccionado === o.lugar.id ? " sel" : "") + (o.impedimento ? " nosirve" : "");
    li.tabIndex = 0; li.dataset.id = o.lugar.id;
    const estado = o.impedimento ? `<div class="src" style="color:var(--full)">${o.impedimento}</div>`
      : `<div class="src" style="color:${o.disp.colorTexto}">${o.disp.estadoHtml().replace(/<[^>]+>/g, "")}</div>`;
    li.innerHTML = `<div class="badge" style="background:var(${o.lugar.tarifa.colorVariable})"><span>${o.coste.texto}</span><small>${o.coste.etiqueta}</small></div>
      <div style="min-width:0">${chip ? `<span class="chip">${chip}</span>` : ""}<div class="name">${esc(o.lugar.nombre)}</div>
      <div class="pie">≈ ${o.minutosPie} min a pie <span class="meta">· ${o.lugar.plazas} plazas${o.lugar.enZbe ? " · en la ZBE" : ""}</span></div>${estado}</div>`;
    li.title = o.coste.nota;
    const elegir = () => this.#alSeleccionar(o.lugar.id, true);
    li.addEventListener("click", elegir);
    li.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); elegir(); } });
    return li;
  }
  marcar(id) { for (const li of this.#ul.children) li.classList.toggle("sel", li.dataset.id === id); }
}
