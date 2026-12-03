---
title: Datos
description: "Leer archivos de datos JSON, YAML y JavaScript, y crear una página por registro con paginación."
eleventyNavigation:
  key: Datos
  order: 4
templateEngineOverride: md
translation: machine-draft
---

La mayoría de nuestros proyectos son, en el fondo, proyectos de datos: una hoja de cálculo de objetos, la exportación de un catálogo, registros de una API. Eleventy puede leer datos de archivos, ponerlos a disposición de todas las plantillas e incluso crear una página por registro. Esta página reúne las recetas más comunes.

## Datos globales: la carpeta `_data`

Cualquier archivo dentro de `_data` (en la carpeta de entrada; en este sitio, `src/_data/`) se convierte en una variable disponible en **todas** las plantillas. El nombre del archivo se convierte en el nombre de la variable.

| Archivo | Disponible en las plantillas como |
|---|---|
| `_data/site.json` | `site` |
| `_data/people.yaml` | `people` (requiere una línea de configuración, ver abajo) |
| `_data/guides.js` | `guides` (lo que exporte el archivo) |
| `_data/users/staff.json` | `users.staff` (las carpetas añaden niveles) |

### JSON

**src/_data/site.json**
```json
{
  "title": "Mapping Eastern Europe",
  "url": "https://example.princeton.edu"
}
```

```html
<title>{{ site.title }}</title>
```

### YAML

YAML es más fácil de editar a mano que JSON (no hay comillas ni comas que olvidar). Hay que indicarle a Eleventy cómo leerlo. El [sitio de ACH 2026](https://github.com/achorg/ach2026-website) lo hace para sus archivos de personas y de navegación.

```bash
npm install js-yaml
```

**eleventy.config.js**
```js
import yaml from "js-yaml";

export default function (eleventyConfig) {
  eleventyConfig.addDataExtension("yaml,yml", (contents) => yaml.load(contents));
}
```

### Archivos de datos en JavaScript

Un archivo `.js` en `_data` puede calcular u obtener sus datos. Lo que exporte (export por defecto) se convierte en la variable. Puede ser `async`, lo cual es útil para traer registros de una API al construir el sitio:

**src/_data/collection.js**
```js
// Obtener los metadatos de los objetos desde una API al construir el sitio.
export default async function () {
  const response = await fetch("https://example.org/api/items.json");
  if (!response.ok) throw new Error(`La API respondió ${response.status}`);
  return response.json();
}
```

Node incluye `fetch`. La API se consulta en **cada** construcción, así que si la API es lenta o limita las consultas, guarda una copia de los datos en un archivo o usa el [plugin oficial Fetch](https://www.11ty.dev/docs/plugins/fetch/), que guarda las respuestas en caché.

### Datos grandes: leer un archivo línea por línea

Algunos conjuntos de datos son demasiado grandes para cargarlos como un único archivo JSON. El [sitio China Archive Guides](https://github.com/PULdischo/china-archive-guides/blob/main/site/src/_data/guides.js) guarda un registro por línea (JSON Lines) y lo lee como un flujo:

```js
import { createReadStream } from "node:fs";
import { createInterface } from "node:readline";

const path = new URL("../../../data/export/site/guides.jsonl", import.meta.url);

let cache;
export default async function () {
  if (!cache) {
    cache = [];
    for await (const line of createInterface({ input: createReadStream(path), crlfDelay: Infinity })) {
      if (line.trim()) cache.push(JSON.parse(line));
    }
  }
  return cache;
}
```

## Datos para una carpeta o una página

No siempre se quieren los datos en todas partes. Un archivo JSON con el **mismo nombre que su carpeta** se aplica a todas las páginas de esa carpeta (y sus subcarpetas):

```
src/
  recipes/
    recipes.json      ← se aplica a todo lo que hay en recipes/
    cakes/chocolate.md
    pasta/tortellini.md
```

**src/recipes/recipes.json**
```json
{
  "layout": "recipe.njk",
  "tags": ["recipes"]
}
```

Este sitio usa el mismo truco para los idiomas: [`src/es/es.json`](https://github.com/PULdischo/howto-11ty/blob/main/src/es/es.json) contiene `{ "lang": "es" }`. El archivo también puede llamarse `recipes.11tydata.json` o `recipes.11tydata.js` (para calcular valores). Un archivo junto a una sola página, como `chocolate.11tydata.json`, se aplica solo a esa página.

Cuando la misma clave se define en varios lugares, gana la más específica. El front matter tiene prioridad sobre los datos de carpeta, y estos sobre `_data`. El orden completo está en la [documentación de la cascada de datos](https://www.11ty.dev/docs/data-cascade/).

## Usar datos en las plantillas

Recorrer un arreglo con Nunjucks:

```html
<ul>
{% for person in people %}
  <li>{{ person.name }}, {{ person.affiliation }}</li>
{% endfor %}
</ul>
```

Los datos también se pueden usar en páginas Markdown, porque los archivos Markdown pasan primero por un motor de plantillas (Liquid, por defecto).

## Los datos globales son de solo lectura en v4

En v4, los objetos de `_data` están **congelados**: un filtro, un shortcode o una colección pueden leerlos, pero no modificarlos. El código que agrega o cambia una propiedad detiene el build con un error como este:

```
TypeError: Cannot add property century, object is not extensible
```

Así que, en lugar de modificar un registro, crea uno nuevo:

```js
// src/_data/places.json es { "voronet": { "title": "Voroneț", "year": 1488 }, ... }

// Falla en v4: modifica el objeto de datos compartido
eleventyConfig.addFilter("withCentury", (place) => {
  place.century = Math.ceil(place.year / 100);
  return place;
});

// Funciona: devuelve una copia con el campo adicional
eleventyConfig.addFilter("withCentury", (place) => ({
  ...place,
  century: Math.ceil(place.year / 100),
}));
```

Congelar los datos evita que una plantilla cambie sin aviso lo que ve otra, y hace que los conjuntos de datos grandes se generen más rápido. Los proyectos que se actualizan desde v3 pueden desactivarlo con `eleventyConfig.setFreezeGlobalData(false)` mientras corrigen su código. Consulta [Eleventy v4](/es/v4/).

## Una página por registro (paginación)

Para crear una página por cada elemento de un archivo de datos, usa `pagination` con `size: 1`. Dado **src/_data/possums.json**:

```json
[
  { "name": "Fluffy", "age": 2 },
  { "name": "Bandit", "age": 5 }
]
```

**src/possums.njk**
```html
---
pagination:
  data: possums
  size: 1
  alias: possum
permalink: "possums/{{ possum.name | slugify }}/"
---
<h1>{{ possum.name }}</h1>
<p>{{ possum.name }} tiene {{ possum.age }} años.</p>
```

Esto genera `/possums/fluffy/` y `/possums/bandit/`. `alias` da un nombre cómodo a cada registro, y `slugify` convierte cualquier texto en una URL segura. China Archive Guides crea así una página por cada guía. Hay más opciones en la [documentación de páginas a partir de datos](https://www.11ty.dev/docs/pages-from-data/).

## Exportar datos como JSON

A veces el navegador necesita los datos: para un mapa, una tabla filtrable o una línea de tiempo. Una plantilla puede producir JSON en lugar de HTML. Primero añade un filtro `json`:

**eleventy.config.js**
```js
export default function (eleventyConfig) {
  eleventyConfig.addFilter("json", (value) => JSON.stringify(value));
}
```

(Nunjucks también tiene un filtro integrado, `dump`, que hace lo mismo.)

Luego crea una plantilla cuyo `permalink` termine en `.json`. Para exportar un archivo de datos tal cual:

**src/people.json.njk**
```html
---
permalink: /people.json
eleventyExcludeFromCollections: true
---
{{ people | json | safe }}
```

`eleventyExcludeFromCollections: true` evita que el propio archivo JSON aparezca en tus listas de páginas.

Una colección contiene objetos de página completos, demasiado grandes (y circulares) para convertirlos directamente en JSON. Elige los campos que necesitas con una pequeña colección en JavaScript en tu configuración:

**eleventy.config.js**
```js
eleventyConfig.addCollection("itemsData", (collectionApi) =>
  collectionApi.getFilteredByTag("items").map((item) => ({
    title: item.data.title,
    year: item.data.year,
    url: item.url,
  }))
);
```

**src/items.json.njk**
```html
---
permalink: /items.json
eleventyExcludeFromCollections: true
---
{{ collections.itemsData | json | safe }}
```

[Mapping Eastern Europe](https://github.com/PULdischo/mapping-eastern-europe/blob/main/.eleventy.js) usa este enfoque para construir un `FeatureCollection` de GeoJSON con todos los objetos que tienen coordenadas. La página de [Mapas](/es/mapping/) explica una versión más limpia de ese patrón.
