---
title: Google Sheets
eleventyNavigation:
  key: Google Sheets
  order: 7
templateEngineOverride: md
translation: machine-draft
---

Muchas personas encargadas de colecciones ya llevan sus registros en una hoja de cálculo. Con esta receta, la hoja de cálculo *es* el CMS: la gente edita una hoja de Google Sheets y Eleventy convierte cada fila en una página al generar el sitio. Nadie tiene que aprender Git, Markdown ni un editor nuevo.

## Cuándo conviene y cuándo no

**Conviene para:** registros tabulares que siempre tienen los mismos campos, como piezas de una exposición, personas, eventos, lugares, una bibliografía o una lista de proyectos. También cuando varias personas ya mantienen los datos juntas en Sheets.

**No conviene para:**
- Textos largos con formato, imágenes o páginas que cambian de diseño entre sí. Para eso usa [Sveltia CMS](/es/cms/).
- Nada privado. Una hoja publicada es pública: cualquiera con el enlace puede leer todas las celdas, incluidas las pestañas y columnas que tu sitio no muestra.
- Cambios que deben revisarse antes de publicarse. Consulta la [Opción B](#option-b), que guarda el CSV en el repositorio.

Los dos enfoques se combinan bien: Sveltia para las páginas narrativas y una hoja para los registros.

## 1. Prepara la hoja

- **La fila 1 contiene los nombres de los campos.** Usa nombres cortos, en minúsculas y sin espacios (`title`, `creator`, `year`). Son las claves que usarás en las plantillas.
- **Una fila por registro.** Sin celdas combinadas, sin filas vacías en medio y sin notas debajo de la tabla.
- **Una columna `id`** con un valor corto, único y permanente para cada fila (`voronet-church`). Se convierte en la URL de la página, así que no lo cambies una vez que la página sea pública.
- **Una columna `published`** con `yes` o `no`. Solo se generan las filas con `yes`, así que se pueden preparar borradores en la hoja sin riesgo.
- **Listas en una sola celda**, separadas por punto y coma: `frescoes; monasteries`.
- Columnas opcionales `latitude` y `longitude`, si quieres un [mapa](/es/mapping/).

| id | title | creator | year | latitude | longitude | subjects | description | published |
|---|---|---|---|---|---|---|---|---|
| voronet-church | Voroneț Monastery Church | Stephen the Great | 1488 | 47.5172 | 25.8656 | frescoes; monasteries | Painted church… | yes |
| sucevita | Sucevița Monastery | Movilă family | 1585 | 47.7781 | 25.7117 | frescoes; fortifications | Fortified monastery… | yes |

## 2. Publica la hoja como CSV

En Google Sheets, abre el archivo y elige **Archivo → Compartir → Publicar en la Web** (*File → Share → Publish to web*). Elige la pestaña que contiene tus registros (no "Todo el documento") y el formato **Valores separados por comas (.csv)**. Comprueba que la opción de **volver a publicar automáticamente cuando se realicen cambios** (*Automatically republish when changes are made*) esté activada. Luego haz clic en **Publicar** y copia el enlace. ([Ayuda de Google](https://support.google.com/docs/answer/183965?hl=es))

El enlace tiene este aspecto:

```text
https://docs.google.com/spreadsheets/d/e/2PACX-…/pub?gid=0&single=true&output=csv
```

Ábrelo en el navegador. Deberías obtener la descarga de un CSV.

Ten en cuenta lo siguiente:
- Después de una edición, el CSV publicado puede tardar unos minutos en actualizarse.
- En cuentas de trabajo o de una institución educativa, el equipo de administración puede haber desactivado la publicación. Si "Publicar en la Web" no aparece o está desactivado en tu cuenta de Princeton, consulta con IT o usa una hoja de una cuenta que sí pueda publicar.
- Para retirar los datos, usa **Publicar en la Web → Contenido publicado y configuración → Dejar de publicar**.

(Google no documenta el formato de la URL. El patrón `output=csv` es el que genera hoy el diálogo de publicación, pero no hay garantía de que se mantenga.)

## 3. Carga la hoja como datos de Eleventy

Instala dos paquetes: [Eleventy Fetch](https://www.11ty.dev/docs/plugins/fetch/), que descarga la hoja y guarda una copia en caché, y [csv-parse](https://csv.js.org/parse/), que convierte el CSV en objetos.

```bash
npm install -D @11ty/eleventy-fetch csv-parse
```

Crea `src/_data/items.js`. Como el archivo se llama `items.js`, todas las plantillas pueden usar los datos como `items`.

```js
import Fetch from "@11ty/eleventy-fetch";
import { parse } from "csv-parse/sync";
import { readFile } from "node:fs/promises";

// El enlace CSV de "Publicar en la Web". SHEET_CSV_URL permite cambiarlo.
const SHEET_URL = process.env.SHEET_CSV_URL ||
  "https://docs.google.com/spreadsheets/d/e/YOUR-SHEET-ID/pub?gid=0&single=true&output=csv";

// Una copia de la hoja guardada en el repositorio, por si no se puede acceder a Google.
const FALLBACK = new URL("../../data/items.csv", import.meta.url);

async function getCsv() {
  try {
    // Descarga como máximo una vez al día; las siguientes construcciones usan la copia en .cache/
    return await Fetch(SHEET_URL, { duration: "1d", type: "text" });
  } catch (error) {
    console.warn(`[items] Could not fetch the sheet (${error.message}). Using data/items.csv instead.`);
    return readFile(FALLBACK, "utf8");
  }
}

export default async function () {
  const rows = parse(await getCsv(), {
    columns: true,           // usa la fila de encabezado como nombres de campo
    skip_empty_lines: true,
    trim: true,              // quita espacios sobrantes alrededor de los valores
  });

  return rows
    .filter((row) => row.published.toLowerCase() === "yes")
    .map((row) => ({
      ...row,
      year: row.year ? Number(row.year) : null,
      latitude: row.latitude ? Number(row.latitude) : null,
      longitude: row.longitude ? Number(row.longitude) : null,
      subjects: row.subjects ? row.subjects.split(";").map((s) => s.trim()) : [],
    }));
}
```

Qué hace cada parte:
- **Todos los valores de un CSV son texto.** El `map` convierte los números en números y las listas separadas por punto y coma en arrays, para que puedas ordenar por año o recorrer los temas.
- **Caché.** Eleventy Fetch guarda la descarga en una carpeta `.cache/` y la reutiliza durante un día (`duration: "1d"`), así que `npm run serve` no consulta Google cada vez que guardas un archivo. Añade `.cache` a `.gitignore`. Para ver de inmediato un cambio de la hoja, borra `.cache/` y vuelve a generar el sitio.
- **Si no se puede acceder a Google, la construcción sigue funcionando.** Eleventy Fetch usa la última copia en caché si existe, aunque haya caducado. Si no hay caché, el `catch` lee `data/items.csv`, una copia de la hoja guardada en el repositorio. Actualiza esa copia de vez en cuando con **Archivo → Descargar → Valores separados por comas**.

## 4. Una página por fila, y una lista

Crea `src/items.njk`. La [paginación](https://www.11ty.dev/docs/pages-from-data/) con `size: 1` genera una página por registro:

```njk
---
pagination:
  data: items
  size: 1
  alias: item
permalink: "items/{{ item.id | slugify }}/"
---
<h1>{{ item.title }}</h1>
<p>{{ item.creator }}{% if item.year %}, {{ item.year }}{% endif %}</p>
<p>{{ item.description }}</p>
{% if item.subjects.length %}
<ul>
  {% for subject in item.subjects %}<li>{{ subject }}</li>{% endfor %}
</ul>
{% endif %}
```

Usa `slugify`, no el antiguo filtro `slug`, que se eliminó en [Eleventy v4](/es/v4/).

Luego añade una página de lista, por ejemplo `src/items/index.njk`:

```njk
---
title: Items
---
<table class="table">
  <thead><tr><th>Title</th><th>Creator</th><th>Year</th></tr></thead>
  <tbody>
  {%- for item in items | sort(false, false, "title") %}
    <tr>
      <td><a href="/items/{{ item.id | slugify }}/">{{ item.title }}</a></td>
      <td>{{ item.creator }}</td>
      <td>{{ item.year }}</td>
    </tr>
  {%- endfor %}
  </tbody>
</table>
```

## 5. Vuelve a generar el sitio cuando cambie la hoja

El sitio solo cambia cuando se vuelve a generar. Con el [flujo de GitHub Actions](/es/deployment/) que usa este sitio, añade una programación (una reconstrucción cada noche) y conserva `workflow_dispatch`, que añade un botón **Run workflow** en la pestaña **Actions** del repositorio para cuando alguien quiera publicar un cambio enseguida:

```yaml
on:
  push:
    branches: [main]
  workflow_dispatch:          # "Run workflow" button in the Actions tab
  schedule:
    - cron: "0 6 * * *"       # every day at 06:00 UTC
```

Después conserva `.cache` entre ejecuciones con un paso antes de `npm run build`:

```yaml
      - uses: actions/cache@v6
        with:
          path: .cache
          key: eleventy-fetch-${{ github.run_id }}
          restore-keys: eleventy-fetch-
```

Cada ejecución restaura la caché más reciente y guarda una nueva, así que la construcción nocturna siempre tiene la copia del día anterior por si Google no responde.

Dos detalles de GitHub:
- Las ejecuciones programadas solo se hacen en la rama por defecto.
- En repositorios públicos, GitHub desactiva la programación tras 60 días sin actividad en el repositorio. Avisa antes por correo, y puedes volver a activarla desde la pestaña Actions.

Si el equipo editor quiere un botón dentro de la propia hoja, un pequeño Google Apps Script puede llamar a la API de GitHub para iniciar el flujo. Eso requiere guardar un token de GitHub en el script, así que hay que configurarlo con cuidado. Queda fuera de esta receta.

<h2 id="option-b">Opción B: guardar el CSV en el repositorio</h2>

Si cada cambio debe revisarse antes de publicarse, no uses el enlace en vivo. Alguien descarga la hoja como CSV y la guarda en el repositorio, o abre un pull request con ella. Eleventy puede leer directamente los archivos CSV de `_data`:

```js
// eleventy.config.js
import { parse } from "csv-parse/sync";

export default function (eleventyConfig) {
  // Cualquier archivo .csv de _data se convierte en un array de filas (encabezado = nombres de campo).
  eleventyConfig.addDataExtension("csv", (contents) =>
    parse(contents, { columns: true, skip_empty_lines: true, trim: true }),
  );
}
```

Ahora `src/_data/items.csv` está disponible como `items`, sin descargas ni caché. Los valores siguen siendo texto, así que filtra la columna `published` y convierte los números en las plantillas o en un archivo de datos JavaScript. El historial de Git muestra exactamente qué cambió en cada actualización.

## Para ir más allá

- **Mapa:** con las columnas `latitude` y `longitude`, genera un archivo GeoJSON a partir de `items` y dibújalo con Leaflet. Consulta [Mapas](/es/mapping/).
- **Filtros de búsqueda:** añade atributos `data-pagefind-filter` a la plantilla de cada registro (por ejemplo `<span data-pagefind-filter="subject">{{ subject }}</span>`) para que se puedan acotar los resultados por tema o año. Consulta [Búsqueda](/es/search/).
- **Varias pestañas:** publica cada pestaña por separado (cada una tiene su propio `gid`) y crea un archivo de datos por pestaña, por ejemplo `people.js` y `places.js`.
