---
title: Configuración
description: "El archivo eleventy.config.js: passthrough copy, plugins, filtros, colecciones, eventos y archivos ignorados."
eleventyNavigation:
  key: Configuración
  order: 3
translation: machine-draft
templateEngineOverride: md
---

Eleventy funciona sin configuración. Cuando un proyecto crece, conviene tener un archivo de configuración para definir carpetas, copiar recursos, agregar plugins y definir filtros y colecciones.

## El archivo de configuración

Crea `eleventy.config.js` en la raíz del proyecto, junto a `package.json`. Con `"type": "module"` en `package.json` (ver [Primeros pasos](/es/getting-started/)), el archivo usa `import` y `export`:

```js
// eleventy.config.js
export default function (eleventyConfig) {
  // Aquí se agregan plugins, filtros, colecciones y copias directas.
}

export const config = {
  dir: {
    input: "src",          // dónde está tu contenido (por defecto: ".")
    output: "_site",       // dónde se escribe el sitio (por defecto: "_site")
    // includes: "_includes" y data: "_data" son relativos a input
  },
  // Los sitios alojados en una subcarpeta (p. ej. GitHub Pages) necesitan un prefijo de ruta.
  // CI define PATH_PREFIX; en local es "/".
  pathPrefix: process.env.PATH_PREFIX || "/",
};
```

- La **función** (`export default`) recibe `eleventyConfig`, que tiene métodos como `addPlugin`, `addFilter` y `addPassthroughCopy`. Puede ser `async` si necesitas usar `await`.
- El **objeto `config`** contiene ajustes: carpetas, `pathPrefix`, formatos de plantilla y el motor de plantillas que se usa para Markdown.

El [eleventy.config.js](https://github.com/PULdischo/howto-11ty/blob/main/eleventy.config.js) de este sitio es un ejemplo breve y funcional. Su función empieza con un comentario que le indica a editores como VS Code qué es `eleventyConfig`, así obtienes autocompletado y documentación en línea para cada método:

```js
/** @param {import("@11ty/eleventy/UserConfig").default} eleventyConfig */
export default function (eleventyConfig) {
```

## Copiar archivos con passthrough copy

Eleventy solo procesa plantillas. Las imágenes, el CSS, el JavaScript y los PDF deben copiarse a la carpeta de salida con `addPassthroughCopy`:

```js
// Copia src/assets/ a _site/assets/
eleventyConfig.addPassthroughCopy("src/assets");

// Lo mismo, escrito como { origen: destino } (rutas relativas a la raíz del proyecto)
eleventyConfig.addPassthroughCopy({ "src/assets": "assets" });

// Copia todas las imágenes de src/ (mantiene la estructura de carpetas; los globs son más lentos)
eleventyConfig.addPassthroughCopy("src/**/*.jpg");
```

La forma `{ origen: destino }` también puede copiar archivos desde `node_modules`. Así puedes instalar una biblioteca con npm y servirla desde tu propio sitio en lugar de un CDN. Este sitio lo hace con Bootstrap:

```js
eleventyConfig.addPassthroughCopy({
  "node_modules/bootstrap/dist/css/bootstrap.min.css": "assets/vendor/bootstrap.min.css",
  "node_modules/bootstrap/dist/js/bootstrap.bundle.min.js": "assets/vendor/bootstrap.bundle.min.js",
  // Colors for the code blocks marked up by the syntax highlighting plugin.
  "node_modules/prismjs/themes/prism.min.css": "assets/vendor/prism.min.css",
});
```

[china-archive-guides](https://github.com/PULdischo/china-archive-guides/blob/main/site/eleventy.config.js) hace lo mismo con la biblioteca de mapas MapLibre, para que el sitio funcione donde algunos CDN están bloqueados. Actualizar la biblioteca es solo cuestión de ejecutar `npm update`, y la versión queda registrada en `package-lock.json`.

## Plugins

Los plugins agregan funciones. Algunos vienen incluidos en Eleventy y otros son paquetes de npm aparte. Estos son los que usa este sitio:

```js
import { HtmlBasePlugin, I18nPlugin } from "@11ty/eleventy"; // incluidos
import navigationPlugin from "@11ty/eleventy-navigation";   // npm install -D @11ty/eleventy-navigation
import syntaxHighlight from "@11ty/eleventy-plugin-syntaxhighlight"; // npm install -D @11ty/eleventy-plugin-syntaxhighlight

export default function (eleventyConfig) {
  eleventyConfig.addPlugin(HtmlBasePlugin);
  eleventyConfig.addPlugin(I18nPlugin, { defaultLanguage: "en", errorMode: "never" });
  eleventyConfig.addPlugin(navigationPlugin);
  eleventyConfig.addPlugin(syntaxHighlight);
}
```

| Plugin | Qué hace |
|---|---|
| [HTML base](https://www.11ty.dev/docs/plugins/html-base/) | Agrega `pathPrefix` a cada URL relativa a la raíz (`href="/assets/style.css"`) de tu HTML. Escribes enlaces normales y funcionan en GitHub Pages. Reemplaza al antiguo filtro `\| url`. |
| [i18n](https://www.11ty.dev/docs/plugins/i18n/) | Agrega `page.lang` y los filtros `locale_url` y `locale_links` para [sitios multilingües](/es/multilingual-sites/). |
| [Navigation](https://www.11ty.dev/docs/plugins/navigation/) | Crea menús a partir del front matter `eleventyNavigation` (`key`, `order`, `parent`). La barra de navegación de este sitio lo usa. |
| [Syntax highlighting](https://www.11ty.dev/docs/plugins/syntaxhighlight/) | Marca los bloques de código en Markdown para que un tema de [Prism](https://prismjs.com/) los coloree. El plugin no incluye los colores: copia un archivo CSS de tema, como arriba, y enlázalo en tu layout. |

La lista completa está en la [página de plugins](https://www.11ty.dev/docs/plugins/) (en inglés).

## Filtros

Un filtro transforma un valor en una plantilla: `{{ valor | nombreDelFiltro }}`. Estos son dos filtros pequeños de [china-archive-guides](https://github.com/PULdischo/china-archive-guides/blob/main/site/eleventy.config.js):

```js
// {{ 12345 | num }} → "12,345"
eleventyConfig.addFilter("num", (n) => (n == null ? "" : Number(n).toLocaleString("en-US")));

// {{ unObjeto | json }} → el objeto como texto JSON, p. ej. para pasarle datos a un script
eleventyConfig.addFilter("json", (v) => JSON.stringify(v));
```

## Colecciones

Las etiquetas crean colecciones automáticamente (ver [Cómo funciona 11ty](/es/how-11ty-works/)). Usa `addCollection` cuando necesites otro conjunto de páginas u otro orden:

```js
// Todas las páginas de src/recipes/, ordenadas por título en lugar de por fecha
eleventyConfig.addCollection("recipesByTitle", (collectionApi) =>
  collectionApi
    .getFilteredByGlob("src/recipes/**/*.md")
    .sort((a, b) => a.data.title.localeCompare(b.data.title))
);
```

Úsala en una plantilla como `collections.recipesByTitle`. `collectionApi` también tiene `getAll()` y `getFilteredByTag("recipes")`.

Este sitio crea una colección por idioma, para que la barra de navegación en inglés muestre solo páginas en inglés:

```js
for (const lang of ["en", "es"]) {
  eleventyConfig.addCollection(lang, (api) => api.getFilteredByGlob(`src/${lang}/**/*`));
}
```

Una colección no tiene por qué contener páginas. [mapping-eastern-europe](https://github.com/PULdischo/mapping-eastern-europe/blob/main/.eleventy.js) construye un `FeatureCollection` de GeoJSON con sus elementos para el mapa, y una lista de colaboradores ordenada por apellido. Consulta [Mapas](/es/mapping/).

## Datos globales desde la configuración

`addGlobalData` pone un valor a disposición de todas las plantillas. Este sitio lo usa para dar a todas las páginas un layout por defecto, que cualquier página puede reemplazar en su front matter:

```js
eleventyConfig.addGlobalData("layout", "default.njk");
```

## Transformaciones

Una transformación (transform) modifica cada archivo de salida después de generarlo. china-archive-guides usa una para que todos los enlaces externos se abran en una pestaña nueva, con una etiqueta visible para lectores de pantalla. Mantén las transformaciones simples: se ejecutan en todas las páginas.

```js
eleventyConfig.addTransform("example", function (content) {
  if (!(this.page.outputPath || "").endsWith(".html")) return content; // solo HTML
  return content; // ...modifica y devuelve el HTML
});
```

## Ejecutar código después de cada compilación: Pagefind

Eleventy emite eventos a los que puedes conectarte. `eleventy.after` se ejecuta cuando termina una compilación, incluida cada recompilación mientras `npm run serve` está en marcha. Por eso es un buen lugar para generar el índice de búsqueda de [Pagefind](/es/search/), de modo que la búsqueda también funcione en el servidor de desarrollo:

```js
import * as pagefind from "pagefind";

export default function (eleventyConfig) {
  // ...plugins, passthrough copy, etc.

  eleventyConfig.on("eleventy.after", async ({ directories }) => {
    const { index } = await pagefind.createIndex();
    await index.addDirectory({ path: directories.output });
    await index.writeFiles({ outputPath: `${directories.output}pagefind` });
    await pagefind.close();
  });
}
```

Esto usa la API de Node de Pagefind, que viene con el paquete `pagefind` (`npm install --save-dev pagefind`). `directories.output` es la carpeta de salida, normalmente `./_site/`, así que el índice queda en `_site/pagefind/`.

Elige **una sola** forma de ejecutar Pagefind. Si usas este evento, quita de package.json el script `postbuild` descrito en la página de [Búsqueda](/es/search/); si no, el índice se genera dos veces. El script `postbuild` es más sencillo, pero solo se ejecuta con `npm run build`, así que la búsqueda en el servidor de desarrollo muestra resultados de tu última compilación completa, o ninguno.

En Eleventy v4 el mismo evento también se llama `buildawesome.after`. Los dos nombres funcionan.

## Ignorar archivos

Escribe en `.eleventyignore` los archivos y carpetas que Eleventy debe omitir, uno por línea, con la misma sintaxis que `.gitignore`:

```
README.md
notes/
drafts/**
```

Eleventy también omite todo lo que aparece en `.gitignore`, como `node_modules`.

## Migrar desde `.eleventy.js` (Eleventy 1 o 2)

Muchos proyectos antiguos, incluidas versiones anteriores de este sitio, usan un `.eleventy.js` con CommonJS. Para pasarlos a la versión actual:

1. Usa Node 26 (v4 necesita 22.15 o posterior) y luego `npm install -D --save-exact @11ty/eleventy@canary`. Si prefieres quedarte en la versión estable, usa `npm install -D @11ty/eleventy@3`.
2. Ejecuta `npm pkg set type=module` y cambia el nombre de `.eleventy.js` a `eleventy.config.js`.
3. Cambia `module.exports = function (eleventyConfig) {…}` por `export default function (eleventyConfig) {…}`.
4. Cambia `const x = require("x")` por `import x from "x"`. Por ejemplo, `const { EleventyI18nPlugin } = require("@11ty/eleventy")` pasa a ser `import { I18nPlugin } from "@11ty/eleventy"`.
5. Pasa el objeto `return { dir: … }` a `export const config = { dir: … }`.
6. Quita el filtro `| url` de las plantillas (`href="{{ '/x/' | url }}"` pasa a ser `href="/x/"`) y agrega `HtmlBasePlugin`.
7. Los archivos `_data/*.js` también necesitan `export default` en lugar de `module.exports`.
8. Cambia el filtro `slug` por `slugify`. v4 eliminó `slug`, y usarlo ahora detiene el build con un error. Los dos producen resultados algo distintos para algunos títulos, así que comprueba que tus URL no cambiaron.

Eleventy también tiene un [plugin de ayuda para la actualización](https://www.11ty.dev/docs/plugins/upgrade-help/) que avisa sobre cambios incompatibles durante el build. Si tu proyecto ya está en v3, [Eleventy v4](/es/v4/) explica qué cambia en v4.

## Para saber más

- [Configuración](https://www.11ty.dev/docs/config/) en la documentación oficial (en inglés)
- [Copia directa de archivos](https://www.11ty.dev/docs/copy/)
- [Filtros](https://www.11ty.dev/docs/filters/)
