---
title: Mapas
description: "Generar GeoJSON a partir de tus páginas y mostrar cada elemento en un mapa de Leaflet."
eleventyNavigation:
  key: Mapas
  order: 8
templateEngineOverride: md
translation: machine-draft
---

Un patrón frecuente en nuestros proyectos: cada elemento (un artículo, un monumento, un archivo) tiene una ubicación, y el sitio los muestra todos en un mapa. Con Eleventy se puede hacer sin base de datos ni servidor. La construcción genera un archivo GeoJSON a partir de tus páginas, y un pequeño script lo dibuja con [Leaflet](https://leafletjs.com/).

Los pasos:

1. Poner las coordenadas en el front matter de cada página.
2. Generar un archivo GeoJSON a partir de esas páginas.
3. Dibujar el GeoJSON en un mapa de Leaflet.

[Mapping Eastern Europe](https://github.com/PULdischo/mapping-eastern-europe) funciona así. El código de abajo es una versión depurada, sin jQuery.

## 1. Coordenadas en el front matter

**src/places/voronet.md**
```markdown
---
title: Voroneț Monastery
tags: places
latitude: 47.5172
longitude: 25.8656
---

Iglesia pintada en Bucovina, construida en 1488.
```

La etiqueta `places` incluye cada página como esta en `collections.places`. Un [archivo de datos de carpeta](/es/data/) (`src/places/places.json` con `{ "tags": ["places"] }`) evita tener que añadir la etiqueta a mano. Sveltia CMS puede ofrecer a los editores campos numéricos para la latitud y la longitud (ver [CMS](/es/cms/)).

## 2. Generar un archivo GeoJSON

Añade a tu configuración una colección que convierta las páginas en "features" de GeoJSON. Las páginas sin coordenadas se omiten. GeoJSON pone **la longitud primero**.

**eleventy.config.js**
```js
export default function (eleventyConfig) {
  eleventyConfig.addFilter("json", (value) => JSON.stringify(value));

  eleventyConfig.addCollection("placesGeoJSON", (collectionApi) => ({
    type: "FeatureCollection",
    features: collectionApi
      .getFilteredByTag("places")
      .filter((item) => item.data.latitude != null && item.data.longitude != null)
      .map((item) => ({
        type: "Feature",
        geometry: { type: "Point", coordinates: [item.data.longitude, item.data.latitude] },
        properties: { title: item.data.title, url: item.url },
      })),
  }));
}
```

Luego escríbela con una plantilla:

**src/places.geojson.njk**
```html
---
permalink: /places.geojson
eleventyExcludeFromCollections: true
---
{{ collections.placesGeoJSON | json | safe }}
```

Construye el sitio y abre `_site/places.geojson` para revisarlo. Puedes arrastrar el archivo a [geojson.io](https://geojson.io/) para ver los puntos.

## 3. Dibujar el mapa con Leaflet

Instala Leaflet y cópialo dentro del sitio, para no depender de un CDN:

```bash
npm install leaflet@1.9.4
```

**eleventy.config.js**
```js
// Copia leaflet.js, leaflet.css y las imágenes de los marcadores a /assets/vendor/leaflet/
eleventyConfig.addPassthroughCopy({ "node_modules/leaflet/dist": "assets/vendor/leaflet" });
```

(O cárgalo desde un CDN con una versión exacta: `https://unpkg.com/leaflet@1.9.4/dist/leaflet.js`.)

**src/map.njk**
```html
---
title: Map
---
<link rel="stylesheet" href="/assets/vendor/leaflet/leaflet.css">

<div id="map" style="height: 70vh"
     data-geojson="{{ '/places.geojson' | htmlBaseUrl }}"
     data-base="{{ '/' | htmlBaseUrl }}"></div>

<script src="/assets/vendor/leaflet/leaflet.js"></script>
<script type="module" src="/assets/js/map.js"></script>
```

Los atributos `data-` pasan las URL al script. `htmlBaseUrl` añade el prefijo de ruta cuando el sitio se publica en una subcarpeta como `/howto-11ty/` (ver [Publicación](/es/deployment/)). Eleventy corrige `href` y `src` por sí solo, pero no puede ver las URL dentro de tu JavaScript.

**src/assets/js/map.js**
```js
const el = document.getElementById("map");
const base = el.dataset.base.replace(/\/$/, ""); // "" en local, "/howto-11ty" en GitHub Pages

const map = L.map(el);
L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
  maxZoom: 19,
  attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
}).addTo(map);

// Construir la ventana emergente con métodos del DOM para que un título con < o & no rompa la página.
function popup(feature) {
  const link = document.createElement("a");
  link.href = base + feature.properties.url;
  link.textContent = feature.properties.title;
  return link;
}

const response = await fetch(el.dataset.geojson);
const data = await response.json();
const layer = L.geoJSON(data, {
  onEachFeature: (feature, marker) => marker.bindPopup(popup(feature)),
}).addTo(map);

map.fitBounds(layer.getBounds(), { padding: [20, 20] });
```

El script se carga con `type="module"`, lo que le permite usar `await` en el nivel superior.

Asegúrate de que `src/assets` se copie al sitio (`eleventyConfig.addPassthroughCopy({ "src/assets": "assets" })`, como en este sitio).

**¿Muchos puntos?** Si los marcadores se superponen, añade el plugin [Leaflet.markercluster](https://github.com/Leaflet/Leaflet.markercluster) y agrega la capa GeoJSON a un grupo de clústeres en lugar de al mapa.

## El mapa no debe ser la única vía de acceso

Un mapa es difícil de usar con el teclado o con un lector de pantalla, y en un teléfono pequeño. Muestra siempre los mismos lugares como enlaces normales, por ejemplo debajo del mapa:

```html
<h2>Todos los lugares</h2>
<ul>
{% for place in collections.places %}
  <li><a href="{{ place.url }}">{{ place.data.title }}</a></li>
{% endfor %}
</ul>
```

China Archive Guides lo hace con una lista de provincias y su número de guías debajo del mapa.

## Para ir más allá: MapLibre

Para áreas sombreadas (mapas de coropletas), muchos elementos o mapas base vectoriales, consulta [MapLibre GL JS](https://maplibre.org/), que usa [China Archive Guides](https://github.com/PULdischo/china-archive-guides/blob/main/site/src/assets/map.js). La idea es la misma:

- Instálalo (`npm install maplibre-gl`) y copia `node_modules/maplibre-gl/dist/maplibre-gl.js` y `.css` al sitio con passthrough copy. Alojarlo en el propio sitio es importante en ese caso, porque algunos CDN están bloqueados en China.
- Usa teselas vectoriales gratuitas de [OpenFreeMap](https://openfreemap.org/):

```js
const el = document.getElementById("map");
const map = new maplibregl.Map({
  container: el,
  style: "https://tiles.openfreemap.org/styles/positron",
  center: [105, 34],
  zoom: 3.3,
});

map.on("load", async () => {
  const data = await (await fetch(el.dataset.geojson)).json();
  map.addSource("places", { type: "geojson", data });
  // Sombrear cada área según un número guardado en sus propiedades.
  map.addLayer({
    id: "areas", type: "fill", source: "places",
    paint: {
      "fill-color": ["interpolate", ["linear"], ["get", "count"], 0, "#eff3ff", 50, "#08519c"],
      "fill-opacity": 0.6,
    },
  });
});
```

Los polígonos vienen de tu propio GeoJSON (por ejemplo, límites de prefecturas o condados), y la propiedad `count` de cada elemento define su color.
