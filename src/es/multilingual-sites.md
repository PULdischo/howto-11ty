---
title: Sitios multilingües
description: "Crear un sitio en varios idiomas con carpetas por idioma y el plugin I18n, con este sitio como ejemplo."
eleventyNavigation:
  key: Sitios multilingües
  order: 5
translation: machine-draft
templateEngineOverride: md
---

Eleventy permite crear sitios en más de un idioma. Este mismo sitio sirve de ejemplo: se publica en inglés y en español, y todo lo que aparece en esta página procede de [su código fuente](https://github.com/PULdischo/howto-11ty).

## 1. Una carpeta por idioma

Coloque las páginas de cada idioma en su propia carpeta. Use los mismos nombres de archivo en ambas carpetas para que cada página tenga el mismo slug en todos los idiomas:

```
src/
  en/
    en.json
    index.njk
    getting-started.md
    search.md
  es/
    es.json
    index.njk
    getting-started.md
    search.md
```

El resultado es `/en/search/` y `/es/search/`.

## 2. Indique a Eleventy el idioma de cada carpeta

Un archivo JSON con el mismo nombre que su carpeta es un [archivo de datos de directorio](https://www.11ty.dev/docs/data-template-dir/). Sus datos se aplican a todas las páginas de esa carpeta y de sus subcarpetas.

**src/en/en.json**
```json
{ "lang": "en" }
```

**src/es/es.json**
```json
{ "lang": "es" }
```

## 3. Active el plugin i18n

El plugin viene incluido en Eleventy, así que no hay que instalar nada. En **eleventy.config.js**:

```js
import { I18nPlugin } from "@11ty/eleventy";

export default function (eleventyConfig) {
  eleventyConfig.addPlugin(I18nPlugin, {
    defaultLanguage: "en", // required
    errorMode: "never",    // don't stop the build if a translation is missing
  });
}
```

El plugin añade `page.lang` a cada página. También añade dos filtros: `locale_url` y `locale_links`.

`errorMode: "never"` importa más en v4. Sin esa opción, `locale_url` detiene el build cuando recibe una URL que no corresponde a ninguna página.

Use `page.lang` en la plantilla para que los navegadores, los lectores de pantalla y Pagefind sepan en qué idioma está la página:

```html
<html lang="{{ page.lang or 'en' }}">
```

## 4. Navegación por idioma

Este sitio crea una colección por idioma en **eleventy.config.js**:

```js
for (const lang of ["en", "es"]) {
  eleventyConfig.addCollection(lang, (api) => api.getFilteredByGlob(`src/${lang}/**/*`));
}
```

La barra de navegación solo muestra las páginas del idioma actual:

```html
{% for entry in collections[page.lang or 'en'] | eleventyNavigation %}
  <a href="{{ entry.url }}">{{ entry.title }}</a>
{% endfor %}
```

## 5. Un selector de idioma

`locale_links` devuelve la misma página en los otros idiomas, como una lista de `{ url, lang, label }`. La página actual no se incluye. El selector de este sitio:

```html
{% for link in page.url | locale_links %}
  <a href="{{ link.url }}" lang="{{ link.lang }}" hreflang="{{ link.lang }}">
    {{ i18n[link.lang].languageName }}
  </a>
{% endfor %}
```

La plantilla usa el mismo filtro para indicar a los buscadores dónde están las traducciones. Los buscadores quieren que cada página liste todas sus versiones de idioma, incluida ella misma, con URL completas, además de un `x-default` para visitantes cuyo idioma no tienes. v4 agregó la opción `includeCurrent` a `locale_links` para esto. Del archivo **src/_includes/default.njk** de este sitio:

```html
{%- for link in page.url | locale_links({ includeCurrent: true }) %}
<link rel="alternate" hreflang="{{ link.lang }}" href="{{ site.url }}{{ link.url | htmlBaseUrl }}">
{%- endfor %}
<link rel="alternate" hreflang="x-default" href="{{ site.url }}{{ '/' | htmlBaseUrl }}">
```

`site.url` viene de **src/_data/site.js**:

```js
// Site-wide settings. SITE_URL lets a fork or custom domain override the address.
export default {
  title: "howto-11ty",
  url: process.env.SITE_URL || "https://puldischo.github.io",
};
```

`htmlBaseUrl` agrega el prefijo de ruta (`/howto-11ty/` en GitHub Pages). Hay que aplicarlo a mano aquí, porque el plugin HTML base no toca las URL completas. En una página en español el resultado es:

```html
<link rel="alternate" hreflang="en" href="https://puldischo.github.io/howto-11ty/en/data/">
<link rel="alternate" hreflang="es" href="https://puldischo.github.io/howto-11ty/es/data/">
<link rel="alternate" hreflang="x-default" href="https://puldischo.github.io/howto-11ty/">
```

Para enlazar a otra página en el idioma actual, use `locale_url`: `{{ "/search/" | locale_url }}` produce `/es/search/` en una página en español.

## 6. Textos de la interfaz

El texto de las páginas vive en las carpetas de cada idioma. Los textos breves de la interfaz, como etiquetas de botones y avisos, están en un único archivo de datos global, **src/_data/i18n.js**:

```js
export default {
  en: {
    languageName: "English",
    toggleNav: "Toggle navigation",
    machineDraft: "This page is a machine-drafted translation that has not been reviewed yet.",
  },
  es: {
    languageName: "Español",
    toggleNav: "Mostrar u ocultar la navegación",
    machineDraft: "Esta página es una traducción automática que aún no ha sido revisada.",
  },
};
```

En la plantilla, elija una vez los textos del idioma actual y úselos donde haga falta:

```html
{% set t = i18n[page.lang] or i18n.en %}
<button aria-label="{{ t.toggleNav }}">…</button>
```

## 7. La página de inicio y las URL antiguas

GitHub Pages no puede hacer redirecciones en el servidor, así que la página raíz de este sitio (`src/index.njk`) elige el idioma en el navegador. Envía a `/es/` a los navegadores configurados en español y a `/en/` a todos los demás. También muestra enlaces normales por si JavaScript está desactivado:

```html
<script>
  const lang = (navigator.languages || [navigator.language]).find(Boolean) || "en";
  location.replace(lang.toLowerCase().startsWith("es") ? "{{ '/es/' | htmlBaseUrl }}" : "{{ '/en/' | htmlBaseUrl }}");
</script>
<p><a href="/en/">English</a> · <a href="/es/" lang="es">Español</a></p>
```

Cuando el sitio trasladó sus páginas a `/en/`, las URL antiguas (como `/installation/`) siguieron funcionando gracias a pequeñas páginas de redirección. Esas páginas se generan a partir de una lista en `src/_data/redirects.js` con una plantilla paginada, `src/redirects.njk`:

```html
---
pagination:
  data: redirects
  size: 1
  alias: redirect
permalink: "{{ redirect.from }}"
layout: false
eleventyExcludeFromCollections: true
---
<meta http-equiv="refresh" content="0; url={{ redirect.to }}">
<link rel="canonical" href="{{ redirect.to }}">
<p>This page moved to <a href="{{ redirect.to }}">{{ redirect.to }}</a>.</p>
```

## ¿Los mismos slugs o slugs traducidos?

Este sitio usa **los mismos slugs** en todos los idiomas (`/en/search/`, `/es/search/`). Así el plugin i18n puede relacionar cada página con su traducción automáticamente, y `locale_links` funciona sin configuración adicional.

El [sitio del congreso ACH 2026](https://github.com/achorg/ach2026-website) **traduce los slugs** (`/en/workshops/` y `/es/talleres/`). Las URL resultan más naturales para quien lee en español, pero el plugin ya no puede saber qué páginas se corresponden. ACH mantiene un mapa hecho a mano en `_data/lang_map.js` para su selector de idioma:

```js
const en2es = {
  '/en/': '/es/',
  '/en/workshops/': '/es/talleres/',
  '/en/hubs/': '/es/grupos/',
  // …one line per page
};
```

La contrapartida: los slugs traducidos son más amigables, pero cada página nueva o renombrada exige actualizar el mapa. Para un equipo pequeño, usar los mismos slugs es más fácil de mantener.

## Redirecciones por idioma en Netlify

Netlify *sí* puede redirigir en el servidor según el idioma del navegador. ACH lo hace en `netlify.toml`:

```toml
[[redirects]]
  from = "/*"
  to = "/es/:splat"
  status = 302
  conditions = {Language = ["es"]}

[[redirects]]
  from = "/*"
  to = "/en/:splat"
  status = 302
```

Las reglas se evalúan de arriba abajo, así que ponga primero los idiomas concretos y al final el predeterminado.

## Flujo de traducción

Las páginas en español de este sitio se traducen primero de forma automática y después las revisa una persona. El front matter indica en qué punto está cada página:

```yaml
translation: machine-draft   # shows a "not yet reviewed" banner
translation: pending         # not translated yet: shows a link to the English page
```

La plantilla lee ese valor y muestra el aviso:

```html
{% if translation == "machine-draft" %}
  <div class="alert alert-warning" role="note">{{ t.machineDraft }}</div>
{% endif %}
```

Cuando alguien ha revisado la traducción, cambia el valor a `reviewed` (o borra la línea) y el aviso desaparece. Quienes revisan pueden hacer este cambio desde el [CMS](/es/cms/) sin tocar el código.

## Búsqueda en cada idioma

[Pagefind](/es/search/) lee el atributo `lang` del elemento `<html>` de cada página y crea un índice independiente para cada idioma. Una búsqueda desde una página en español solo encuentra páginas en español. No hace falta configurar nada más, siempre que la plantilla indique `lang`.

## Para saber más

- [Plugin i18n de Eleventy](https://www.11ty.dev/docs/plugins/i18n/) (en inglés)
- [Internacionalización en Eleventy](https://www.11ty.dev/docs/i18n/) (en inglés)
