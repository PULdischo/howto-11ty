---
title: Búsqueda
description: "Añadir búsqueda de texto completo con Pagefind, con índices por idioma y prefijo de ruta."
eleventyNavigation:
  key: Búsqueda
  order: 9
translation: machine-draft
templateEngineOverride: md
---

[Pagefind](https://pagefind.app/) añade búsqueda de texto completo a un sitio estático sin necesidad de servidor. Se ejecuta **después** de que Eleventy haya generado el sitio. Lee los archivos HTML de `_site` y escribe un índice de búsqueda junto a ellos, en `_site/pagefind/`.

El índice se divide en fragmentos pequeños, y el navegador solo descarga los que necesita para cada búsqueda. Por eso es rápido incluso en sitios grandes. Lunr, en cambio, descarga el índice completo antes de poder buscar. Este sitio, Mapping Eastern Europe y ACH 2026 usan Pagefind.

## 1. Instalación

```
npm install --save-dev pagefind
```

## 2. Ejecútelo después de cada compilación

En **package.json**, añada un script `postbuild`. npm lo ejecuta automáticamente después de `npm run build`:

```json
"scripts": {
  "build": "eleventy",
  "postbuild": "pagefind --site _site",
  "serve": "eleventy --serve",
  "serve:search": "npm run build && pagefind --site _site --serve"
}
```

Use `npm run build` en su flujo de publicación (vea [Publicación](/es/deployment/)) para que el índice se genere cada vez.

Para indexar también mientras `npm run serve` está en marcha, ejecute Pagefind desde la configuración de Eleventy. Vea [Configuración](/es/configuration/), "Ejecutar código después de cada compilación: Pagefind".

## 3. Añada el buscador

Pagefind 1.5 y posteriores incluyen la **Component UI**: un botón de búsqueda que abre una ventana de búsqueda. Añada al `<head>` de su plantilla los archivos que genera Pagefind:

```html
<link rel="stylesheet" href="/pagefind/pagefind-component-ui.css">
<script src="/pagefind/pagefind-component-ui.js" type="module"></script>
```

Después coloque el botón y la ventana de búsqueda donde quiera. Este sitio los tiene en la barra de navegación (`src/_includes/navbar.njk`):

```html
<pagefind-config bundle-path="{{ '/pagefind/' | htmlBaseUrl }}" base-url="{{ '/' | htmlBaseUrl }}"></pagefind-config>
<pagefind-modal-trigger></pagefind-modal-trigger>
<pagefind-modal></pagefind-modal>
```

Ambos atributos importan cuando el sitio vive bajo un prefijo de ruta, como este en `/howto-11ty/` en GitHub Pages. `bundle-path` le indica a la interfaz de búsqueda dónde están los archivos de Pagefind: como el script se carga como módulo, no puede deducirlo por sí solo y recurre a `/pagefind/`, así que la búsqueda falla con un error 404. `base-url` añade el prefijo a los enlaces de los resultados, que de otro modo apuntarían a un lugar equivocado. El filtro `htmlBaseUrl` viene del plugin HTML base de Eleventy y produce `/howto-11ty/` en producción y `/` en local.

## 4. Controle qué se indexa

Por defecto, Pagefind indexa la página completa, incluidos los menús y el pie de página. Añada estos atributos a sus plantillas para cambiarlo:

```html
<!-- Only index what's inside this element (this site puts it on <main>) -->
<main data-pagefind-body>

<!-- Leave this element out of the index -->
<aside data-pagefind-ignore>…</aside>

<!-- Show extra data with each result -->
<p>By <span data-pagefind-meta="author">Ada Lovelace</span></p>
<img data-pagefind-meta="image[src]" src="/assets/img/cover.jpg" alt="">

<!-- Let readers filter results -->
<span data-pagefind-filter="category">Case study</span>
```

Si alguna página usa `data-pagefind-body`, las páginas *sin* ese atributo quedan completamente fuera del índice. Este sitio lo aprovecha para omitir las páginas aún no traducidas.

Para ofrecer un menú de filtros, añada un desplegable junto a la ventana de búsqueda:

```html
<pagefind-filter-dropdown filter="category" label="Category"></pagefind-filter-dropdown>
```

El front matter es una buena fuente para los filtros. Por ejemplo, en una plantilla:

```html
<span hidden data-pagefind-filter="category">{{ category }}</span>
```

## 5. Varios idiomas

Pagefind lee el atributo `lang` de `<html>`. Crea un índice independiente para cada idioma y carga el adecuado en el navegador. En este sitio, una búsqueda desde una página en español solo busca en páginas en español. Vea [Sitios multilingües](/es/multilingual-sites/).

## 6. Pruebe la búsqueda en local

`eleventy --serve` no genera el índice de búsqueda, así que el buscador no muestra resultados durante el desarrollo normal. Para probar la búsqueda en local, genere el sitio y deje que Pagefind lo sirva:

```
npm run serve:search
# or, without the npm script:
npx @11ty/eleventy && npx pagefind --site _site --serve
```

El índice solo se regenera cuando vuelve a ejecutar uno de estos comandos.

## La Default UI anterior

Antes de la versión 1.5, el buscador de Pagefind era `PagefindUI`. Todavía aparece en proyectos antiguos y sigue funcionando:

```html
<link href="/pagefind/pagefind-ui.css" rel="stylesheet">
<script src="/pagefind/pagefind-ui.js"></script>
<div id="search"></div>
<script>
  window.addEventListener("DOMContentLoaded", () => {
    new PagefindUI({ element: "#search" });
  });
</script>
```

Para sitios nuevos, use la Component UI.

## Cuándo crear su propia búsqueda

Pagefind sirve para casi todos los sitios. [China Archive & Local History Guides](https://github.com/PULdischo/china-archive-guides) es la excepción. Busca en grandes cantidades de texto chino obtenido por OCR, donde los caracteres simplificados y tradicionales deben coincidir entre sí y las palabras no van separadas por espacios. Ese proyecto genera su propio índice en su pipeline de Python y lo consulta con un pequeño script en la página. Opte por esa vía solo cuando los resultados de Pagefind no sean suficientes para su material.

## Para saber más

- [Documentación de Pagefind](https://pagefind.app/docs/) (en inglés)
- [Component UI](https://pagefind.app/docs/search-ui/) (en inglés)
- [Opciones de indexación](https://pagefind.app/docs/indexing/) (en inglés)
- [Búsqueda multilingüe](https://pagefind.app/docs/multilingual/) (en inglés)
