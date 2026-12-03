---
title: Google Sheets
description: "Usar una hoja de Google publicada como CMS ligero: una pestaña o todo el libro se convierte en páginas."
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

Esta página tiene dos recetas. **Los pasos 1 a 5** convierten una pestaña en páginas que diseñas tú. [Publicar toda la hoja de cálculo automáticamente](#whole-spreadsheet) genera páginas para todas las pestañas y columnas sin trabajar en plantillas.

## 1. Prepara la hoja

- **La fila 1 contiene los nombres de los campos.** Son las claves que usarás en las plantillas. Lo más cómodo son nombres cortos en minúsculas (`title`, `creator`, `year`), pero también funcionan encabezados legibles: el código del paso 3 convierte "PUL Point of Contact" en `pul_point_of_contact`.
- **Una fila por registro.** Sin celdas combinadas, sin filas vacías en medio y sin notas debajo de la tabla.
- **Una columna `id`** con un valor corto, único y permanente para cada fila (`voronet-church`). Se convierte en la URL de la página, así que no lo cambies una vez que la página sea pública.
- **Una columna `published`** con `yes` o `no` (opcional, pero recomendable). Solo se generan las filas con `yes`, así que se pueden preparar borradores en la hoja sin riesgo. Si la hoja no tiene columna `published`, se generan todas las filas.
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

Funcionan dos formas del enlace (comprobado en diciembre de 2026):

- `…/pub?output=csv`: la que obtienes al publicar el **documento completo** como CSV. Devuelve la primera pestaña.
- `…/pub?gid=0&single=true&output=csv`: una pestaña concreta. `gid` es el número de la pestaña, que aparece en la barra de direcciones de la hoja.

Google redirige el enlace a una dirección de `googleusercontent.com`. Eleventy Fetch sigue la redirección, así que no hay nada que configurar. Google no documenta formalmente este formato de URL; si una construcción recibe de pronto una página web en lugar de CSV, vuelve a copiar el enlace desde el diálogo de publicación.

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

// Convierte encabezados como "PUL Point of Contact" en claves como "pul_point_of_contact".
const toKey = (header) =>
  header.trim().toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_|_$/g, "");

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
    columns: (headers) => headers.map(toKey), // fila de encabezado → nombres de campo
    skip_empty_lines: true,
    trim: true,              // quita espacios sobrantes alrededor de los valores
  });

  return rows
    .filter((row) => (row.published ?? "yes").toLowerCase() === "yes")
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
- **Los encabezados se convierten en claves.** `toKey` pasa cada encabezado a minúsculas y cambia espacios y signos por `_`, así que cada columna se puede usar como `item.algun_nombre` en las plantillas.
- **El filtro `published`.** Se omiten las filas marcadas con cualquier valor distinto de `yes`. Una hoja sin columna `published` genera todas las filas.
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

Usa `slugify`, no el antiguo filtro `slug`, que se eliminó en [Eleventy v4](/es/v4/). ¿No hay columna `id`? Usa cualquier columna con valores únicos que no vayan a cambiar, como `item.title | slugify`. Si dos filas producen la misma URL, la construcción se detiene con un error.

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

<h2 id="whole-spreadsheet">Publicar toda la hoja de cálculo automáticamente</h2>

Los pasos 1 a 5 producen páginas diseñadas por ti, a partir de una pestaña. A veces solo quieres que el sitio muestre **lo que haya en la hoja de cálculo**: todas las pestañas y todas las columnas, incluidas las que el equipo añada el mes que viene. Esta variante lo hace con un archivo de datos y dos plantillas que nunca hay que editar.

Lo que obtienes:
- **Una página por pestaña**, con una tabla de todas sus columnas, en `/nombre-de-pestana/`.
- **Una página por fila**, con cada campo completado y su encabezado como etiqueta, en `/nombre-de-pestana/titulo-de-fila/`.
- **Las pestañas pueden tener columnas distintas.** Cada pestaña usa su propia fila de encabezado.

Convenciones para quienes editan la hoja:
- **La fila 1 de cada pestaña contiene los encabezados.** Escríbelos como quieras ("Fecha de adquisición", "PUL Point of Contact"); se muestran como etiquetas.
- **La primera columna da nombre a cada fila.** Se convierte en la URL y el título de la página. Si una pestaña tiene una columna `id`, la URL sale de ella y el título de la primera columna restante.
- **Empieza el nombre de una pestaña o columna con `_`** (`_notas`, `_contacto interno`) para dejarla fuera del sitio.
- **Una columna `published`** (opcional) funciona como en el paso 1: solo aparecen las filas con `yes`.
- Las filas vacías se omiten. Dos filas con el mismo nombre reciben URL distintas (`ana-perez`, `ana-perez-2`).

El `_` solo deja el contenido fuera de tu **sitio**. El archivo publicado lo sigue conteniendo, así que cualquiera con el enlace puede leerlo. No pongas datos privados en una hoja de cálculo publicada.

### Publica toda la hoja de cálculo como Excel

Un CSV solo contiene una pestaña, así que publica el libro como archivo de Excel: **Archivo → Compartir → Publicar en la Web**, elige **Documento completo** y **Microsoft Excel (.xlsx)** y copia el enlace. Termina en `pub?output=xlsx`. Google añade automáticamente las pestañas nuevas a este archivo, siempre que esté activada la opción de volver a publicar automáticamente al hacer cambios.

### El archivo de datos

Instala [Eleventy Fetch](https://www.11ty.dev/docs/plugins/fetch/) y [read-excel-file](https://www.npmjs.com/package/read-excel-file), que lee todas las pestañas de un archivo `.xlsx`:

```bash
npm install -D @11ty/eleventy-fetch read-excel-file
```

`src/_data/workbook.js`:

```js
import Fetch from "@11ty/eleventy-fetch";
import readExcelFile from "read-excel-file/node";
import { readFile } from "node:fs/promises";

// Enlace de "Publicar en la Web" de la hoja de cálculo COMPLETA, como Microsoft Excel (.xlsx).
// WORKBOOK_URL permite cambiarlo.
const WORKBOOK_URL = process.env.WORKBOOK_URL ||
  "https://docs.google.com/spreadsheets/d/e/YOUR-SHEET-ID/pub?output=xlsx";

// Una copia de la hoja de cálculo guardada en el repositorio, por si no se puede acceder a Google.
const FALLBACK = new URL("../../data/workbook.xlsx", import.meta.url);

// "Primary Audience" → "primary-audience" (para las URL)
const slugify = (text) =>
  String(text).normalize("NFKD").replace(/[̀-ͯ]/g, "")
    .toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

// Convierte el valor de una celda en texto para mostrarlo.
function show(value) {
  if (value == null) return "";
  if (value instanceof Date) return value.toISOString().slice(0, 10); // 2026-12-01
  return String(value).trim();
}

async function getWorkbook() {
  try {
    // Descarga como máximo una vez al día; las siguientes construcciones usan la copia en .cache/
    return await Fetch(WORKBOOK_URL, { duration: "1d", type: "buffer" });
  } catch (error) {
    console.warn(`[workbook] Could not fetch the spreadsheet (${error.message}). Using data/workbook.xlsx instead.`);
    return readFile(FALLBACK);
  }
}

export default async function () {
  const sheets = await readExcelFile(await getWorkbook());
  const tabs = [];
  const records = [];

  for (const { sheet, data } of sheets) {
    if (sheet.startsWith("_")) continue; // las pestañas como "_notas" no se publican
    const [header = [], ...rows] = data;

    const columns = header.map((label, index) => {
      const text = show(label) || `Column ${index + 1}`;
      return { index, label: text, hidden: text.startsWith("_") || /^published$/i.test(text) };
    });
    const visible = columns.filter((column) => !column.hidden);
    const published = columns.find((column) => /^published$/i.test(column.label));
    // Las URL salen de una columna "id" si existe; si no, de la primera columna.
    // El título de la página es la primera columna que no sea "id".
    const explicitId = columns.find((column) => /^id$/i.test(column.label));
    const idColumn = explicitId ?? visible[0];
    const titleColumn = visible.find((column) => column !== explicitId) ?? visible[0];

    const tab = { name: sheet, slug: slugify(sheet), columns: visible.map((c) => c.label), records: [] };
    const usedSlugs = new Set();

    for (const row of rows) {
      if (row.every((cell) => show(cell) === "")) continue;                       // fila vacía
      if (published && show(row[published.index]).toLowerCase() !== "yes") continue; // no publicada

      let slug = slugify(show(row[idColumn?.index])) || "row";
      for (let n = 2; usedSlugs.has(slug); n++) slug = `${slugify(show(row[idColumn.index])) || "row"}-${n}`;
      usedSlugs.add(slug);

      const record = {
        tab: sheet,
        tabSlug: tab.slug,
        slug,
        title: show(row[titleColumn?.index]) || slug,
        fields: visible.map((column) => {
          const value = show(row[column.index]);
          return { label: column.label, value, isLink: /^https?:\/\/\S+$/.test(value) };
        }),
      };
      tab.records.push(record);
      records.push(record);
    }
    tabs.push(tab);
  }

  return { tabs, records };
}
```

Cómo funciona:
- `readExcelFile` devuelve cada pestaña como `{ sheet, data }`, donde `data` es una lista de filas. Los números llegan como números y las celdas de fecha como fechas. `show()` da a las fechas el formato `2026-12-01`.
- El archivo devuelve `workbook.tabs` (cada pestaña con sus etiquetas de columna y sus registros) y `workbook.records` (todas las filas de todas las pestañas). Las dos plantillas de abajo paginan sobre ellos.
- La caché y la copia de respaldo funcionan como en el paso 3. Guarda una copia reciente como `data/workbook.xlsx` (**Archivo → Descargar → Microsoft Excel**).

### Las plantillas

`src/tabs.njk` crea una página por pestaña:

```njk
---
pagination:
  data: workbook.tabs
  size: 1
  alias: tab
permalink: "{{ tab.slug }}/"
---
<h1>{{ tab.name }}</h1>
<p>{{ tab.records.length }} records</p>
<table>
  <thead>
    <tr>{% for label in tab.columns %}<th>{{ label }}</th>{% endfor %}</tr>
  </thead>
  <tbody>
    {% for record in tab.records %}
    <tr>
      {% for field in record.fields %}
      <td>{% if loop.first %}<a href="/{{ tab.slug }}/{{ record.slug }}/">{{ field.value }}</a>{% elif field.isLink %}<a href="{{ field.value }}">{{ field.value }}</a>{% else %}{{ field.value }}{% endif %}</td>
      {% endfor %}
    </tr>
    {% endfor %}
  </tbody>
</table>
```

`src/records.njk` crea una página por fila. Los campos vacíos se omiten y las direcciones web se convierten en enlaces:

```njk
---
pagination:
  data: workbook.records
  size: 1
  alias: record
permalink: "{{ record.tabSlug }}/{{ record.slug }}/"
---
<p><a href="/{{ record.tabSlug }}/">{{ record.tab }}</a></p>
<h1>{{ record.title }}</h1>
<dl>
  {% for field in record.fields %}{% if field.value %}
  <dt>{{ field.label }}</dt>
  <dd>{% if field.isLink %}<a href="{{ field.value }}">{{ field.value }}</a>{% else %}{{ field.value }}{% endif %}</dd>
  {% endif %}{% endfor %}
</dl>
```

Una página de inicio que lista las pestañas, `src/index.njk`:

```njk
---
permalink: /
---
<h1>All tabs</h1>
<ul>
  {% for tab in workbook.tabs %}
  <li><a href="/{{ tab.slug }}/">{{ tab.name }}</a> ({{ tab.records.length }})</li>
  {% endfor %}
</ul>
```

Añade tu plantilla base (`layout: default.njk`, o la que use tu sitio) al front matter de cada plantilla. La reconstrucción programada funciona igual que en el paso 5.

**Probado** (diciembre de 2026, Eleventy 4.0.0-alpha.12, read-excel-file 9.3.20) con una hoja de cálculo de seis pestañas publicada desde Google Sheets, y sin conexión con un libro que tenía columnas distintas en cada pestaña, una pestaña y una columna con `_`, una columna `published`, fechas, filas vacías y nombres repetidos.

### De automático a diseñado

Empieza con las páginas automáticas y después diseña las pestañas que lo merezcan. Una plantilla propia puede recorrer los registros de una sola pestaña y presentarlos como quieras:

```njk
{% for record in workbook.records %}{% if record.tabSlug == "objects" %}
  ...
{% endif %}{% endfor %}
```

Cuando una pestaña necesite un diseño propio, pásala a la receta CSV de los pasos 1 a 5 y deja las páginas automáticas para el resto.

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
