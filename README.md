# Aparca Girona

Web para el móvil que responde a «¿dónde me conviene aparcar en Girona?».

**Web:** https://cyrailjr11.github.io/Parkings-Girona/

- **Comparador**: eliges adónde vas, cuánto rato y cuándo llegas, y ordena los parkings y los aparcamientos gratuitos por precio y minutos a pie (aproximados). También dice si te sirve la zona azul y descarta la zona de bajas emisiones (ZBE) si tu coche no tiene etiqueta.
- **24 aparcamientos municipales gratuitos** fuera de la ZBE, según el [plano oficial de junio de 2025](https://web.girona.cat/documents/20147/271997/planol-aparcaments-fora-zbe-girona.pdf).
- **Precios** solo de tarifas publicadas por el operador, con enlace y fecha de comprobación. Si no hay tarifa oficial: «Precio no disponible».
- **Mapa** (Leaflet + OpenStreetMap) con los 13 parkings públicos y las bolsas gratuitas. Capacidades oficiales del [Ajuntament de Girona](https://web.girona.cat/mobilitat/aparcaments-municipals).
- **Plazas libres reales** de los parkings de Saba: una Edge Function de Supabase (`saba-live`) lee cada 3 minutos el dato que Saba publica en su web y lo guarda en `parking_live`. Se lanza con `pg_cron`.
- **Avisos de los conductores** («Hay sitio / Pocas / Lleno») guardados en `parking_reports` y enviados al instante con Supabase Realtime.
- **«Disponibilidad desconocida»** cuando no hay dato real ni aviso reciente. La previsión por hora solo aparece como pista, nunca como número.
- **Ficha por parking**: plazas totales, ocupadas (si hay dato), dirección, horario, operador, precio y botón «Cómo llegar».
- **Zona azul y verde**: horarios y tarifas oficiales (no hay datos de ocupación en la calle).
- **Cerca de mí**: ordena los parkings por distancia.
- **Instalable** en el móvil (PWA) y abre sin conexión (sin plazas en directo).

## Coste: 0 €

- Alojamiento: GitHub Pages.
- Base de datos de avisos: Supabase, plan gratuito (tabla `parking_reports`, con RLS: cualquiera puede leer los avisos de las últimas 2 horas y añadir avisos; nadie puede modificarlos ni borrarlos).

La clave que aparece en `js/datos/RepositorioSupabase.js` es la clave pública (*publishable*) de Supabase, pensada para ir en el navegador.

## Publicar

Settings → Pages → Source: «Deploy from a branch», rama `main`, carpeta `/ (root)`.

## Ideas siguientes

- Revisar las tarifas del catálogo cada cierto tiempo (`COMPROBADA` en `js/datos/catalogo.js`).
- Ajustar la estimación con los avisos acumulados.
- Pedir al Ajuntament de Girona o a TMG los datos de ocupación de sus aparcamientos.

## Estructura del código (POO)

La web usa módulos de JavaScript (`js/`), sin paso de compilación, así GitHub Pages la sirve tal cual.

```
Aparcamiento (abstracta)
├── Emplazamiento (abstracta: plazas, posición, tarifa)
│   ├── BolsaGratuita           municipal, al aire libre y gratis
│   └── ParkingCerrado (abstracta)
│       ├── ParkingRotacion     pide su disponibilidad a las fuentes
│       └── ParkingAbonados     "solo abonados"
└── ZonaCalle (abstracta) → ZonaAzul | ZonaVerde

Tarifa (abstracta)                           Criterio (abstracta)
├── TarifaPorMinuto     TMG                  ├── CriterioEquilibrado  precio + 0,30 € por minuto a pie
├── TarifaOrientativa   Saba, Telpark        ├── CriterioPrecio
├── TarifaGratis                             └── CriterioCercania
└── TarifaNoDisponible

Disponibilidad (abstracta) → Real | Aviso | Congelada | Prevision | Desconocida | SoloAbonados

FuenteDisponibilidad (abstracta)  — ServicioDisponibilidad las prueba en orden
├── FuenteOperadorEnVivo  (Saba, vía Supabase)
├── FuenteAvisos          (conductores, últimos 45 min)
├── FuenteDatoCongelado   (Saba lleva más de 6 h con el mismo número: no es fiable)
├── FuentePrevision       (solo si eliges otra hora)
└── FuenteDesconocida     (siempre responde: nunca se inventa un número)
```

- `js/modelo/`: clases de dominio, `Tarifa`, `Horario`, `Comparador` y `ModeloPrevision`.
- `js/fuentes/`: de dónde sale la disponibilidad.
- `js/datos/`: `catalogo.js` (parkings, bolsas gratuitas, destinos y zonas) y `RepositorioSupabase` (lectura, avisos y tiempo real).
- `js/vista/`: `VistaComparador`, `VistaMapa`, `VistaLista`, `VistaZonas`.
- `js/App.js`: el controlador que lo une todo; `js/main.js` lo arranca.

**Encapsulamiento:** los datos de cada objeto son campos privados (`#plazas`, `#nivel`…) que solo se leen con getters; los constructores validan (plazas > 0, coordenadas, nivel) y el catálogo y las listas de tarifas están congelados. Así nada de fuera puede cambiar un parking por error.

La interfaz nunca pregunta "¿de qué tipo eres?": cada objeto sabe pintarse (`insigniaHtml()`, `estadoHtml()`, `tarjetaHtml()`…).

En Supabase, la función `saba-live` sigue la misma idea: `FuenteOperador` (abstracta) con el método `consultar()` común y la subclase `SabaWeb`. Para otro operador basta con añadir otra subclase.
