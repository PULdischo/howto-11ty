---
title: Cómo funciona 11ty
description: "Cómo Eleventy convierte archivos de entrada, plantillas, front matter y datos en un sitio web."
eleventyNavigation:
  key: Cómo funciona 11ty
  order: 2
translation: machine-draft
templateEngineOverride: md
---

Eleventy lee los archivos de tu carpeta de **entrada** (input) y escribe un sitio web en una carpeta de **salida** (output), que por defecto es `_site`. La estructura de carpetas de tu proyecto se convierte en la estructura de URL de tu sitio.

## De archivos a páginas

Cada archivo Markdown, HTML o Nunjucks de la carpeta de entrada se convierte en una página. Las carpetas anidadas se convierten en URL anidadas:

| Archivo de entrada | Archivo de salida | URL |
|---|---|---|
| `src/index.md` | `_site/index.html` | `/` |
| `src/about.md` | `_site/about/index.html` | `/about/` |
| `src/recipes/cakes/chocolate.md` | `_site/recipes/cakes/chocolate/index.html` | `/recipes/cakes/chocolate/` |
| `src/news/news.md` | `_site/news/news/index.html` | `/news/news/` |

Dos detalles de v4 que conviene conocer:

- **Un archivo con el mismo nombre que su carpeta conserva su propia URL.** En v3, `src/news/news.md` se publicaba en `/news/`. En v4 se publica en `/news/news/`. Para obtener `/news/`, llama al archivo `index.md`. (Un proyecto que se actualiza desde v3 puede recuperar el comportamiento anterior con `eleventyConfig.setPermalinkCollapseMatchingFolder(true)`).
- **Los nombres de archivo distinguen mayúsculas y minúsculas en todos los sistemas operativos.** `About.md` y `about.md` son archivos distintos, y un layout llamado `Default.njk` no se encontrará como `default.njk`, ni siquiera en una laptop con Mac o Windows. Así se comportará también el servidor web cuando publiques el sitio.

Los ejemplos de este sitio guardan el contenido en una carpeta `src/`, separada de los archivos de configuración y de `node_modules`. Eso se define en el [archivo de configuración](/es/configuration/). Sin esa opción, Eleventy usa toda la carpeta del proyecto como entrada.

Por ejemplo, este Markdown:

```markdown
# Soy markdown
```

se convierte en este HTML:

```html
<h1>Soy markdown</h1>
```

Para que Eleventy no procese un archivo, inclúyelo en un archivo `.eleventyignore`. Para copiar archivos tal cual (imágenes, CSS, PDF), usa la [copia directa (passthrough copy)](/es/configuration/).

## Layouts

Los layouts (plantillas de diseño) separan el contenido del diseño: escribes el envoltorio de la página una vez y todas las páginas lo reutilizan. Eleventy busca los layouts en la carpeta `_includes` dentro de tu carpeta de entrada (`src/_includes/`).

Este es un layout mínimo en [Nunjucks](https://mozilla.github.io/nunjucks/). Eleventy también admite [Liquid](https://liquidjs.com/) y HTML simple.

**src/_includes/default.njk**

```html
<!doctype html>
<html lang="es">
  <head>
    <meta charset="utf-8">
    <title>{{ title }}</title>
  </head>
  <body>
    {{ content | safe }}
  </body>
</html>
```

`{{ content | safe }}` es donde va el contenido de la página. El filtro `safe` le indica a Nunjucks que no escape el HTML.

## Front matter

El front matter es un bloque de YAML al inicio de un archivo, entre líneas `---`. Contiene datos sobre la página, como su título, autor, etiquetas o layout.

**src/index.md**

```markdown
---
title: Mi página
layout: default.njk
---

# Soy markdown
```

`layout: default.njk` le indica a Eleventy que envuelva la página con `src/_includes/default.njk`. `title` llena el marcador `{{ title }}`. El resultado es:

```html
<!doctype html>
<html lang="es">
  <head>
    <meta charset="utf-8">
    <title>Mi página</title>
  </head>
  <body>
    <h1>Soy markdown</h1>
  </body>
</html>
```

## Archivos de datos de directorio

En lugar de repetir el mismo front matter en cada archivo, pon un archivo JSON en la carpeta con **el mismo nombre que la carpeta**. Sus datos se aplican a todas las páginas de esa carpeta y sus subcarpetas:

```
src/
  recipes/
    recipes.json        ← se aplica a todo lo que hay en recipes/
    cakes/
      chocolate.md
      black-forest.md
    pasta/
      tortellini.md
```

**src/recipes/recipes.json**

```json
{
  "layout": "default.njk",
  "tags": ["recipes"]
}
```

Ahora todas las recetas usan el layout por defecto y tienen la etiqueta `recipes`. Este sitio hace lo mismo con `src/en/en.json` y `src/es/es.json`, que definen el idioma de cada carpeta (ver [Sitios multilingües](/es/multilingual-sites/)).

## La cascada de datos

Una página puede recibir datos de varios lugares. Cuando dos fuentes definen la misma clave, gana la más específica. De mayor a menor prioridad:

1. Datos calculados (`eleventyComputed`)
2. El front matter de la propia página
3. Archivos de datos de plantilla (`chocolate.11tydata.json`, junto a la página)
4. Archivos de datos de directorio (`recipes.json`), luego las carpetas superiores
5. El front matter de los layouts
6. Datos globales agregados en la configuración (`addGlobalData`)
7. Archivos de datos globales en `src/_data/`

Así, una página puede reemplazar el layout de su carpeta simplemente definiendo `layout:` en su propio front matter. Las etiquetas y otros arreglos se combinan en lugar de reemplazarse. Consulta [Datos](/es/data/) para los archivos de datos globales y la documentación sobre [la cascada de datos](https://www.11ty.dev/docs/data-cascade/) (en inglés).

## Colecciones y etiquetas

Las páginas que comparten una etiqueta forman una **colección** (collection). Gracias a `recipes.json`, todas las recetas están en `collections.recipes`:

```html
<ul>
{% for recipe in collections.recipes %}
  <li><a href="{{ recipe.url }}">{{ recipe.data.title }}</a></li>
{% endfor %}
</ul>
```

Cada elemento tiene `url`, `date`, `inputPath` y `data`; `data` contiene todo lo que viene de la cascada (por eso el título es `recipe.data.title`). Consulta la [estructura de datos de los elementos de una colección](https://www.11ty.dev/docs/collections/#collection-item-data-structure).

- `collections.all` contiene todas las páginas del sitio, tengan o no etiquetas.
- Para excluir una página de todas las colecciones, agrega `eleventyExcludeFromCollections: true` a su front matter.
- Las colecciones se ordenan por **fecha**, de la más antigua a la más reciente. Se usa la fecha de creación del archivo, salvo que definas `date:` en el front matter. El filtro `reverse` de Nunjucks invierte el orden: `{% for post in collections.posts | reverse %}`.
- Para ordenar de otra forma, por ejemplo por título, define una colección personalizada en el [archivo de configuración](/es/configuration/).

## Paginar una colección

Una lista de 200 elementos se lee mejor repartida en varias páginas. La paginación divide una colección en páginas de tamaño fijo:

**src/recipes.njk**

```njk
---
layout: default.njk
pagination:
  data: collections.recipes
  size: 10
  alias: recipes
permalink: "recipes/{% if pagination.pageNumber > 0 %}page-{{ pagination.pageNumber + 1 }}/{% endif %}"
---
<ul>
{% for recipe in recipes %}
  <li><a href="{{ recipe.url }}">{{ recipe.data.title }}</a></li>
{% endfor %}
</ul>

<nav>
  {% if pagination.href.previous %}<a href="{{ pagination.href.previous }}">Anterior</a>{% endif %}
  {% if pagination.href.next %}<a href="{{ pagination.href.next }}">Siguiente</a>{% endif %}
</nav>
```

La misma función puede crear una página por cada elemento de un archivo de datos. Consulta [Datos](/es/data/).

## La variable `page`

Todas las plantillas pueden usar `page`, que describe la página que se está generando:

| Variable | Ejemplo |
|---|---|
| `page.url` | `/recipes/cakes/chocolate/` |
| `page.inputPath` | `./src/recipes/cakes/chocolate.md` |
| `page.fileSlug` | `chocolate` |
| `page.date` | la fecha de la página |
| `page.lang` | `es` (la agrega el plugin i18n) |

Algunos tutoriales antiguos usan `page.dir`. Ya no existe en v4: usa `page.url` o `page.inputPath`. Consulta [Eleventy v4](/es/v4/) para ver otros cambios.

Un uso común es resaltar la página actual en un menú: `{% if entry.url == page.url %}`. La barra de navegación de este sitio hace exactamente eso.

## Para saber más

- [Datos que proporciona Eleventy](https://www.11ty.dev/docs/data-eleventy-supplied/) (`page` y otros), en inglés
- [Colecciones](https://www.11ty.dev/docs/collections/)
- [Paginación](https://www.11ty.dev/docs/pagination/)
- [Layouts](https://www.11ty.dev/docs/layouts/)
- El código fuente de este sitio: [github.com/PULdischo/howto-11ty](https://github.com/PULdischo/howto-11ty)
