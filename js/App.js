// Controlador: une el modelo, las fuentes de datos y las vistas.
import { $, cssVar, formatoHora, hace, toast } from "./util.js";
import { ModeloPrevision } from "./modelo/ModeloPrevision.js";
import { ServicioDisponibilidad, FuenteOperadorEnVivo, FuenteAvisos, FuenteDatoCongelado, FuentePrevision, FuenteDesconocida } from "./fuentes/FuenteDisponibilidad.js";
import { Comparador, Destino, CriterioEquilibrado, CriterioPrecio, CriterioCercania } from "./modelo/Comparador.js";
import { VistaComparador } from "./vista/VistaComparador.js";
import { VistaMapa } from "./vista/VistaMapa.js";
import { VistaLista } from "./vista/VistaLista.js";
import { VistaZonas } from "./vista/VistaZonas.js";

export class App {
  static ESPERA_AVISO = 2 * 60 * 1000;
  static CRITERIOS = Object.freeze({ equilibrado: new CriterioEquilibrado(), precio: new CriterioPrecio(), cercania: new CriterioCercania() });
  #parkings; #lugares; #destinos; #zonas; #comparador; #resultados; #modo = "comparar"; #encuadrado = false;
  #repo; #prevision; #servicio; #mapa; #lista;
  #seleccionado = null; #esAhora = true; #posicion = null;
  #ultimoEnvio = new Map();
  #dispositivo = App.#idDispositivo();

  constructor({ parkings, bolsas, destinos, zonas, repositorio }) {
    this.#parkings = parkings; this.#lugares = [...parkings, ...bolsas]; this.#destinos = destinos; this.#zonas = zonas; this.#repo = repositorio;
    this.#prevision = new ModeloPrevision();
    // El orden de la cadena es la prioridad: dato real > aviso > dato congelado > previsión > desconocido.
    this.#servicio = new ServicioDisponibilidad([
      new FuenteOperadorEnVivo(repositorio, "Saba"),
      new FuenteAvisos(repositorio),
      new FuenteDatoCongelado(repositorio, "Saba"),
      new FuentePrevision(),
      new FuenteDesconocida(),
    ]);
    this.#mapa = new VistaMapa("map", { alSeleccionar: (id, d) => this.seleccionar(id, d), alAvisar: (id, e) => this.avisar(id, e) });
    this.#lista = new VistaLista($("list"), (id, d) => this.seleccionar(id, d));
    this.#comparador = new Comparador(this.#lugares, this.#servicio);
    this.#resultados = new VistaComparador($("resultados"), (id, d) => this.seleccionar(id, d));
    $("destino").append(...destinos.map((d) => new Option(d.nombre, d.id)));
    $("destino").value = destinos[0].id;
    new VistaZonas($("zonas-lista")).pintar(zonas);
    this.#repo.alCambiar(() => this.pintar());
  }

  iniciar() {
    this.#conectarControles();
    this.#ponerAhora();
    this.pintar();
    setInterval(() => { if (this.#esAhora) { this.#ponerAhora(); this.pintar(); } }, 60000);
    this.#cargar();
    this.#repo.conectarTiempoReal();
    document.addEventListener("visibilitychange", () => { if (!document.hidden) { if (this.#esAhora) this.#ponerAhora(); this.#cargar(); } });
  }

  #contexto() {
    const dia = +$("day").value, hora = +$("hour").value;
    return { esAhora: this.#esAhora, prevision: (p) => this.#prevision.nivel(p, dia, hora) };
  }

  pintar() {
    $("hourlbl").textContent = formatoHora(+$("hour").value);
    $("fcbanner").hidden = this.#esAhora;
    const ctx = this.#contexto();
    if (this.#modo === "comparar") this.#pintarComparador(ctx); else this.#pintarParkings(ctx);
    const ultimo = this.#repo.ultimaLecturaEnVivo();
    $("status").textContent = (ultimo ? "Web de Saba leída " + hace(ultimo) + ". " : "Sin datos de Saba ahora mismo. ") + "Avisos de conductores en directo.";
  }

  #destino() {
    if ($("destino").value !== "aqui") return this.#destinos.find((d) => d.id === $("destino").value);
    return this.#posicion && new Destino({ id: "aqui", nombre: "Mi ubicación", lat: this.#posicion[0], lng: this.#posicion[1] });
  }

  #pintarComparador(contexto) {
    const destino = this.#destino();
    if (!destino) return;
    const llegada = { dia: +$("day").value, hora: +$("hour").value }, minutos = +$("duracion").value;
    const resultado = this.#comparador.comparar({ destino, llegada, minutos, contexto, sinEtiqueta: $("sinetiqueta").checked, criterio: App.CRITERIOS[$("criterio").value] });
    this.#resultados.pintar(resultado, this.#seleccionado);
    $("calle").innerHTML = this.#zonas.map((z) => [z, z.consultaHtml(llegada, minutos)]).filter(([, t]) => t)
      .map(([z, t]) => `<p><i style="background:var(${z.colorVariable})"></i>${z.nombre}: ${t} En festivo no se paga.</p>`).join("");
    resultado.opciones.forEach((o, i) => this.#mapa.pintar(o.lugar, {
      texto: o.coste.texto.replace(" €", "€"), fondo: cssVar(o.impedimento ? "--unk" : o.lugar.tarifa.colorVariable),
      clase: "precio" + (i === 0 && !o.impedimento && o.coste.conocido ? " mejor" : ""),
    }, o.lugar.fichaHtml(o.disp, this.#esAhora)));
    this.#mapa.dejarSolo(new Set(resultado.opciones.map((o) => o.lugar.id)));
    if (this.#encuadrado) return;
    this.#encuadrado = true;
    this.#mapa.mostrarDestino(destino);
    this.#mapa.encuadrar([destino, ...resultado.opciones.slice(0, 4).map((o) => o.lugar)]);
  }

  #pintarParkings(ctx) {
    const filas = this.#parkings.map((parking) => {
      const disp = parking.disponibilidad(this.#servicio, ctx); // polimorfismo: rotación o abonados
      return { parking, disp, distancia: this.#posicion ? this.#mapa.distancia(parking, this.#posicion) : null };
    });
    filas.sort((a, b) => {
      if (this.#posicion) {
        if (a.disp.admiteRotacion !== b.disp.admiteRotacion) return a.disp.admiteRotacion ? -1 : 1;
        return a.distancia - b.distancia;
      }
      if (a.disp.orden !== b.disp.orden) return a.disp.orden - b.disp.orden;
      const la = a.disp.plazasLibres(), lb = b.disp.plazasLibres();
      if (la && lb) return lb.libres - la.libres;
      return a.parking.nombre.localeCompare(b.parking.nombre);
    });
    this.#lista.pintar(filas, this.#seleccionado);
    for (const { parking, disp } of filas) {
      this.#mapa.pintar(parking, { texto: disp.textoMarcador(), fondo: disp.color, clase: disp.esPrevision ? "fc" : "" }, parking.fichaHtml(disp, this.#esAhora));
    }
    this.#mapa.dejarSolo(new Set(this.#parkings.map((p) => p.id)));
  }

  seleccionar(id, desdeLista) {
    this.#seleccionado = id;
    this.#lista.marcar(id); this.#resultados.marcar(id);
    if (!desdeLista) return;
    this.#mapa.enfocar(this.#lugares.find((p) => p.id === id));
    if (window.innerWidth <= 760) window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async avisar(id, estado) {
    const ultimo = this.#ultimoEnvio.get(id);
    if (ultimo && Date.now() - ultimo < App.ESPERA_AVISO) { toast("Ya has avisado de este parking hace poco."); this.#mapa.cerrarFicha(); return; }
    try {
      await this.#repo.enviarAviso(id, estado, this.#dispositivo);
      this.#ultimoEnvio.set(id, Date.now());
      toast("Aviso enviado. Gracias.");
    } catch { toast("No se pudo enviar el aviso. Revisa la conexión e inténtalo otra vez."); }
    this.#mapa.cerrarFicha();
  }

  async #cargar() {
    try { await this.#repo.cargar(); }
    catch { $("status").textContent = "Sin conexión: no se pueden mostrar datos en directo."; }
  }

  #ponerAhora() {
    const d = new Date();
    $("day").value = String(d.getDay());
    $("hour").value = String(Math.round((d.getHours() + d.getMinutes() / 60) * 2) / 2);
    this.#esAhora = true;
  }

  #conectarControles() {
    const pestanas = { "tab-c": "comparar", "tab-p": "parkings", "tab-z": "calle" };
    for (const [id, modo] of Object.entries(pestanas)) $(id).addEventListener("click", () => {
      this.#modo = modo;
      for (const [t, m] of Object.entries(pestanas)) {
        $(t).setAttribute("aria-selected", String(m === modo));
        document.querySelectorAll(`[data-modo~="${m}"]`).forEach((e) => { e.hidden = !e.dataset.modo.split(" ").includes(modo); });
      }
      this.#mapa.cerrarFicha(); this.#mapa.mostrarDestino(null); this.#encuadrado = false;
      this.pintar();
      if (modo !== "comparar") this.#mapa.encuadrar(this.#parkings);
    });
    const nuevaPregunta = (encuadrar) => () => { this.#resultados.plegar(); if (encuadrar) this.#encuadrado = false; this.pintar(); };
    for (const id of ["duracion", "criterio", "sinetiqueta"]) $(id).addEventListener("change", nuevaPregunta(true));
    let anterior = $("destino").value;
    $("destino").addEventListener("change", () => {
      if ($("destino").value !== "aqui") { anterior = $("destino").value; nuevaPregunta(true)(); return; }
      this.#localizar(nuevaPregunta(true), () => { $("destino").value = anterior; });
    });
    $("day").addEventListener("change", () => { this.#esAhora = false; this.pintar(); });
    $("hour").addEventListener("input", () => { this.#esAhora = false; this.pintar(); });
    $("now").addEventListener("click", () => { this.#ponerAhora(); this.pintar(); });
    $("locate").addEventListener("click", () => this.#localizar(() => { this.#mapa.mostrarYo(this.#posicion); this.pintar(); }));
  }

  #localizar(alTener, siFalla = () => {}) {
    if (!navigator.geolocation) { toast("Tu navegador no permite la ubicación."); siFalla(); return; }
    navigator.geolocation.getCurrentPosition((pos) => {
      this.#posicion = [pos.coords.latitude, pos.coords.longitude];
      alTener();
    }, () => { toast("No se pudo obtener tu ubicación."); siFalla(); }, { enableHighAccuracy: true, timeout: 10000 });
  }

  static #idDispositivo() {
    const nuevo = () => "d" + Math.random().toString(36).slice(2, 12);
    try { const id = localStorage.getItem("ag-device") || nuevo(); localStorage.setItem("ag-device", id); return id; }
    catch { return nuevo(); }
  }
}
