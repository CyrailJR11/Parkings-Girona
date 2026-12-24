// Mapa de Leaflet: un marcador por parking y su ficha emergente.
import { cssVar } from "../util.js";

export class VistaMapa {
  #mapa; #marcadores = new Map(); #yo = null; #destino = null; #alSeleccionar;
  constructor(idContenedor, { alSeleccionar, alAvisar }) {
    this.#mapa = L.map(idContenedor, { zoomSnap: 0.5 }).setView([41.983, 2.8195], 14);
    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
      maxZoom: 19,
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a>',
    }).addTo(this.#mapa);
    this.#alSeleccionar = alSeleccionar;
    this.#mapa.on("popupopen", (e) => this.#hacerSitio(true, e.popup)).on("popupclose", () => this.#hacerSitio(false));
    // Un solo oyente para los botones de aviso: la ficha se redibuja y perdería los suyos.
    document.getElementById(idContenedor).addEventListener("click", (ev) => {
      const b = ev.target.closest(".rep button");
      if (b) alAvisar(b.parentElement.dataset.id, b.dataset.s);
    });
  }
  /** En el móvil el mapa crece mientras hay una ficha abierta, para que se lea entera. */
  #hacerSitio(abierta, popup) {
    const mapa = this.#mapa, antes = mapa.getSize().y;
    mapa.getContainer().classList.toggle("con-ficha", abierta);
    mapa.invalidateSize({ animate: false });
    const alto = mapa.getSize().y;
    if (!abierta || alto === antes) return;
    // El marcador baja casi hasta el borde y la ficha ocupa el resto.
    const punto = mapa.project(popup.getLatLng()).subtract([0, alto / 2 - 45]);
    mapa.setView(mapa.unproject(punto), mapa.getZoom(), { animate: false });
  }
  distancia(lugar, pos) { return pos ? this.#mapa.distance(pos, [lugar.lat, lugar.lng]) : 0; }

  /** marca: { texto, fondo, clase } decide el aspecto; la ficha ya viene hecha. */
  pintar(lugar, { texto, fondo, clase = "" }, fichaHtml) {
    const ancho = clase.includes("precio") ? 50 : 38;
    const icono = L.divIcon({ className: "", iconSize: [ancho, 38], iconAnchor: [ancho / 2, 19], html: `<div class="pin ${clase}" style="background:${fondo}">${texto}</div>` });
    let m = this.#marcadores.get(lugar.id);
    if (!m) {
      m = L.marker([lugar.lat, lugar.lng], { icon: icono, title: lugar.nombre });
      m.on("click", () => this.#alSeleccionar(lugar.id, false));
      this.#marcadores.set(lugar.id, m);
    } else m.setIcon(icono);
    m.setZIndexOffset(clase.includes("mejor") ? 1000 : 0);
    if (!this.#mapa.hasLayer(m)) m.addTo(this.#mapa);
    const pop = m.getPopup();
    if (pop && pop.isOpen()) pop.setContent(fichaHtml); else m.bindPopup(fichaHtml, { maxHeight: 300 });
  }
  /** Quita del mapa los marcadores que no están en la lista. */
  dejarSolo(ids) { for (const [id, m] of this.#marcadores) if (!ids.has(id)) m.remove(); }
  /** Marca adónde va la persona; null la quita. */
  mostrarDestino(destino) {
    this.#destino?.remove();
    this.#destino = destino && L.marker([destino.lat, destino.lng], { interactive: false, zIndexOffset: 900, icon: L.divIcon({ className: "", iconSize: [22, 22], iconAnchor: [11, 11], html: '<div class="meta-destino"></div>' }) }).addTo(this.#mapa);
  }
  encuadrar(puntos) { this.#mapa.fitBounds(puntos.map((p) => [p.lat, p.lng]), { padding: [28, 28], maxZoom: 16 }); }
  enfocar(parking) { this.#mapa.setView([parking.lat, parking.lng], 16, { animate: false }); this.#marcadores.get(parking.id)?.openPopup(); }
  cerrarFicha() { this.#mapa.closePopup(); }
  mostrarYo(pos) {
    if (!this.#yo) this.#yo = L.circleMarker(pos, { radius: 8, color: "#fff", weight: 3, fillColor: cssVar("--sign"), fillOpacity: 1 }).addTo(this.#mapa);
    else this.#yo.setLatLng(pos);
    this.#mapa.setView(pos, 15);
  }
}
