---
title: Mapping
description: "Generate GeoJSON from your pages and show every item on a Leaflet map."
eleventyNavigation:
  key: Mapping
  order: 8
templateEngineOverride: md
---

A common pattern in our projects: every item (an article, a monument, an archive) has a location, and the site shows them all on a map. With Eleventy you can do this without a database or server. The build writes a GeoJSON file from your pages, and a small script draws it with [Leaflet](https://leafletjs.com/).

The steps:

1. Put coordinates in each page's front matter.
2. Build a GeoJSON file from those pages.
3. Draw the GeoJSON on a Leaflet map.

[Mapping Eastern Europe](https://github.com/PULdischo/mapping-eastern-europe) works this way. The code below is a cleaned-up version of it, with no jQuery.

## 1. Coordinates in front matter

**src/places/voronet.md**
```markdown
---
title: Voroneț Monastery
tags: places
latitude: 47.5172
longitude: 25.8656
---

Painted church in Bukovina, built in 1488.
```

The `places` tag puts every page like this in `collections.places`. A [folder data file](/en/data/) (`src/places/places.json` with `{ "tags": ["places"] }`) saves you adding the tag by hand. Sveltia CMS can give editors number fields for latitude and longitude (see [CMS](/en/cms/)).

## 2. Build a GeoJSON file

Add a collection in your config that turns pages into GeoJSON "features". Pages without coordinates are skipped. GeoJSON puts **longitude first**.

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

Then write it out with a template:

**src/places.geojson.njk**
```html
---
permalink: /places.geojson
eleventyExcludeFromCollections: true
---
{{ collections.placesGeoJSON | json | safe }}
```

Run the build and open `_site/places.geojson` to check it. You can drop the file onto [geojson.io](https://geojson.io/) to see the points.

## 3. Draw the map with Leaflet

Install Leaflet and copy it into the site, so you don't depend on a CDN:

```bash
npm install leaflet@1.9.4
```

**eleventy.config.js**
```js
// Copies leaflet.js, leaflet.css and the marker images to /assets/vendor/leaflet/
eleventyConfig.addPassthroughCopy({ "node_modules/leaflet/dist": "assets/vendor/leaflet" });
```

(Or load it from a CDN with an exact version: `https://unpkg.com/leaflet@1.9.4/dist/leaflet.js`.)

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

The `data-` attributes pass URLs to the script. `htmlBaseUrl` adds the path prefix when the site is hosted at a subpath like `/howto-11ty/` (see [Deployment](/en/deployment/)). Eleventy fixes `href` and `src` on its own, but it can't see URLs inside your JavaScript.

**src/assets/js/map.js**
```js
const el = document.getElementById("map");
const base = el.dataset.base.replace(/\/$/, ""); // "" locally, "/howto-11ty" on GitHub Pages

const map = L.map(el);
L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
  maxZoom: 19,
  attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
}).addTo(map);

// Build the popup with DOM methods so titles containing < or & can't break the page.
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

The script is loaded with `type="module"`, which lets it use `await` at the top level.

Make sure `src/assets` is passed through to the site (`eleventyConfig.addPassthroughCopy({ "src/assets": "assets" })`, as on this site).

**Many points?** If markers overlap, add the [Leaflet.markercluster](https://github.com/Leaflet/Leaflet.markercluster) plugin and add the GeoJSON layer to a cluster group instead of the map.

## Don't make the map the only way in

A map is hard to use with a keyboard or screen reader, and on a small phone. Always list the same places as ordinary links, for example under the map:

```html
<h2>All places</h2>
<ul>
{% for place in collections.places %}
  <li><a href="{{ place.url }}">{{ place.data.title }}</a></li>
{% endfor %}
</ul>
```

China Archive Guides does this with a list of provinces and their guide counts under its map.

## Going further: MapLibre

For shaded areas (choropleths), many features or vector base maps, look at [MapLibre GL JS](https://maplibre.org/), which [China Archive Guides](https://github.com/PULdischo/china-archive-guides/blob/main/site/src/assets/map.js) uses. The setup is the same idea:

- Install it (`npm install maplibre-gl`) and copy `node_modules/maplibre-gl/dist/maplibre-gl.js` and `.css` into the site with passthrough copy. Self-hosting matters there, because some CDNs are blocked in China.
- Use free vector tiles from [OpenFreeMap](https://openfreemap.org/):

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
  // Shade each area by a number stored in its properties.
  map.addLayer({
    id: "areas", type: "fill", source: "places",
    paint: {
      "fill-color": ["interpolate", ["linear"], ["get", "count"], 0, "#eff3ff", 50, "#08519c"],
      "fill-opacity": 0.6,
    },
  });
});
```

The polygons come from your own GeoJSON (for example, prefecture or county boundaries), and each feature's `count` property sets its color.
