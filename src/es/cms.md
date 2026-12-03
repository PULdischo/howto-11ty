---
title: CMS
description: "Añadir Sveltia CMS a un sitio de Eleventy para que los editores cambien el contenido desde el navegador."
eleventyNavigation:
  key: CMS
  order: 6
translation: machine-draft
templateEngineOverride: md
---

Cómo añadir [Sveltia CMS](https://sveltiacms.app/) a un sitio de Eleventy y cómo lo usan las personas que editan en el día a día.

## Qué es Sveltia y cuándo usarlo

Un sistema de gestión de contenidos (CMS) ofrece a sus colegas un formulario web para editar páginas, sin necesidad de un editor de texto ni de Git. Sveltia es un CMS **basado en Git**. Es un único archivo JavaScript que se ejecuta en el navegador. Cuando alguien guarda, Sveltia hace un commit del archivo Markdown en su repositorio de GitHub, y su compilación habitual (GitHub Actions o Netlify) vuelve a publicar el sitio. No hay base de datos ni servidor que mantener, y cada cambio queda en el historial de Git.

**Úselo cuando** personas que no usan Git vayan a añadir o actualizar contenido: páginas de proyectos, piezas de una exposición, eventos, traducciones. **No lo use cuando** solo editen el sitio desarrolladores, o cuando el contenido proceda de un pipeline de datos (como [China Archive Guides](https://github.com/PULdischo/china-archive-guides)) y no de personas.

Sveltia sustituye a Netlify CMS (que después pasó a llamarse Decap CMS). Lee el mismo formato de `config.yml`. Vea [Migrar desde Netlify CMS o Decap CMS](#migrate) al final.

Proyectos que lo usan: [Mapping Eastern Europe](https://github.com/PULdischo/mapping-eastern-europe/tree/main/admin) y este sitio ([src/admin/](https://github.com/PULdischo/howto-11ty/tree/main/src/admin)).

## Añadir Sveltia a un sitio de Eleventy

Esta lista de pasos sirve para cualquier proyecto. Necesita dos archivos y dos líneas de configuración de Eleventy.

### 1. Identifique su carpeta de entrada

Todas las rutas de la configuración del CMS son relativas a la **raíz del repositorio**, no a la carpeta de entrada de Eleventy. Compruebe qué tipo de sitio tiene:

| | Sitio plano (como Mapping Eastern Europe) | Sitio con `src/` (como este) |
|---|---|---|
| Entrada de Eleventy | `.` (la raíz del repositorio) | `src` |
| Archivos de admin | `admin/` | `src/admin/` |
| Páginas | `category/case-studies/*.md` | `src/es/*.md` |
| Imágenes (en el repositorio) | `assets/img/` | `src/assets/img/` |
| Imágenes (en el sitio) | `/assets/img/` | `/assets/img/` |

### 2. Cree admin/index.html

```html
<!doctype html>
<html>
  <head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <meta name="robots" content="noindex">
    <title>Content Manager</title>
  </head>
  <body>
    <script src="https://unpkg.com/@sveltia/cms/dist/sveltia-cms.js"></script>
  </body>
</html>
```

La documentación de Sveltia recomienda esta URL sin versión para recibir las correcciones de seguridad. Para quedarse en la versión principal actual, use `https://unpkg.com/@sveltia/cms@^5/dist/sveltia-cms.js`. No añada una hoja de estilos ni `type="module"`.

### 3. Copie la carpeta admin sin procesarla

Añada las dos líneas a **eleventy.config.js**:

```js
// Flat site:
eleventyConfig.addPassthroughCopy("admin");
eleventyConfig.ignores.add("admin/**");

// src/ site:
eleventyConfig.addPassthroughCopy("src/admin");
eleventyConfig.ignores.add("src/admin/**");
```

Hacen falta **las dos**. Con la copia directa sola, Eleventy también trata `index.html` como una plantilla y lo envuelve en la plantilla del sitio, lo que rompe el CMS. Sin la copia directa, `config.yml` nunca se copia.

### 4. Escriba admin/config.yml

Empiece por el backend y la configuración de medios:

```yaml
backend:
  name: github
  repo: PULdischo/my-project   # owner/repo
  branch: main

media_folder: src/assets/img   # where uploads are saved, from the repo root
public_folder: /assets/img     # the URL pages use for them
```

`media_folder` debe ser una carpeta que Eleventy copie directamente. En un sitio con `src/`, `src/assets/img` se copia a `_site/assets/img` (mediante `addPassthroughCopy({ "src/assets": "assets" })`), así que `public_folder` es `/assets/img`. En un sitio plano, ambos son `assets/img`.

En GitHub Pages, no añada el nombre del repositorio (`/my-project/`) a `public_folder`. El [plugin HTML base](https://www.11ty.dev/docs/plugins/html-base/) de Eleventy añade el prefijo a `<img src="/assets/img/…">` al generar el sitio.

### 5. Una colección por cada tipo de página

Una **colección** es una carpeta de archivos Markdown que comparten los mismos campos. Cada entrada es un archivo. Haga que `folder` apunte a una carpeta de contenido de Eleventy, con la ruta desde la raíz del repositorio:

```yaml
collections:
  - name: projects
    label: Projects
    label_singular: Project
    folder: src/projects
    create: true
    slug: "{{slug}}"          # filename made from the title
    fields:
      - { label: Title, name: title, widget: string }
      - { label: Date, name: date, widget: datetime, type: date }
      - { label: Summary, name: summary, widget: text, required: false }
      - { label: Image, name: image, widget: image, required: false }
      - { label: Body, name: body, widget: richtext }
```

Cada campo se convierte en una clave del front matter en el archivo guardado. `body` se convierte en el Markdown que sigue al front matter. Sus plantillas leen los valores de la forma habitual, como `{{ title }}` y `{{ image }}`.

La documentación de Sveltia llama a una colección de carpeta "entry collection" y a los widgets "field types". Los nombres antiguos de Decap siguen funcionando.

### 6. Campos para el front matter que usa Eleventy

| Clave de Eleventy | Para qué sirve | Campo de Sveltia |
|---|---|---|
| `title` | título de la página | `{ name: title, widget: string }` |
| `date` | ordenación; `page.date` | `{ name: date, widget: datetime, type: date }` |
| `layout` | qué plantilla usar | `{ name: layout, widget: hidden, default: project.njk }` o un `select` |
| `tags` | añade la página a colecciones | `{ name: tags, widget: list, required: false }` |
| `permalink` | URL personalizada | `{ name: permalink, widget: string, required: false }` |
| `eleventyNavigation` | etiqueta y orden en el menú | un `object` con `key` (string) y `order` (number) |
| `eleventyExcludeFromCollections` | ocultar de las listas | `{ name: eleventyExcludeFromCollections, widget: boolean, default: false, required: false }` |

**Consejo:** no pida a quienes editan que escriban `layout` o `tags`. Póngalos en un [archivo de datos de directorio](https://www.11ty.dev/docs/data-template-dir/). Por ejemplo, `src/projects/projects.json`:

```json
{ "layout": "project.njk", "tags": ["projects"] }
```

Así, cada archivo que el CMS crea en `src/projects/` recibe la plantilla correcta y aparece automáticamente en `collections.projects`.

### 7. Sitios multilingües

Para un sitio con una carpeta por idioma (vea [Sitios multilingües](/es/multilingual-sites/)), active i18n en el nivel superior, en la colección y en cada campo:

```yaml
i18n:
  structure: multiple_folders   # src/en/<slug>.md and src/es/<slug>.md
  locales: [en, es]
  default_locale: en

collections:
  - name: pages
    folder: src
    i18n: true
    fields:
      - { label: Title, name: title, widget: string, i18n: true }
      - { label: Date, name: date, widget: datetime, type: date, i18n: duplicate }
      - { label: Body, name: body, widget: richtext, i18n: true }
```

Valores de `i18n` para los campos:
- `true`: cada idioma tiene su propio valor (títulos, texto principal).
- `duplicate`: se edita en el idioma predeterminado y se copia a los demás (fechas, coordenadas, orden de las páginas).
- `false` (predeterminado): solo se guarda en el idioma predeterminado.

Quienes editan ven los idiomas uno junto a otro. Otras estructuras de carpetas (`multiple_files`, `{{locale}}` en la ruta de la carpeta) se describen en la [documentación de i18n de Sveltia](https://sveltiacms.app/docs/i18n) (en inglés).

### 8. Compruébelo

Ejecute `npx @11ty/eleventy --serve` y abra `http://localhost:8080/admin/`. Debería ver la pantalla de inicio de sesión de Sveltia. Si no la ve, consulte [Solución de problemas](#troubleshooting).

## Inicio de sesión y alojamiento

Quienes editan inician sesión con GitHub y necesitan **permiso de escritura** en el repositorio. Añádalos como colaboradores, o a un equipo con permiso de escritura.

- **Token de acceso personal (funciona en cualquier sitio, también en GitHub Pages).** En la pantalla de inicio de sesión, elija "Sign In Using Access Token". Cada persona crea un [token detallado (fine-grained)](https://github.com/settings/personal-access-tokens) para ese único repositorio, con **Contents: read and write**. Añaden **Pull requests: read and write** si usan el flujo editorial descrito más abajo. El token solo se guarda en ese navegador. Es la opción más sencilla para un equipo pequeño.
- **Botón "Sign In with GitHub".** Requiere un pequeño servicio de autenticación. Sveltia recomienda [Sveltia CMS Authenticator](https://github.com/sveltia/sveltia-cms-auth), que funciona gratis en Cloudflare Workers. Una vez desplegado, añada su dirección al backend:

  ```yaml
  backend:
    name: github
    repo: PULdischo/my-project
    base_url: https://sveltia-cms-auth.<your-account>.workers.dev
  ```

- **Netlify.** Si el sitio está alojado en Netlify y no define `base_url`, Sveltia puede usar Netlify para el inicio de sesión con GitHub. Netlify Identity y Git Gateway **no** son compatibles.

### Del guardado al sitio publicado

Cuando alguien hace clic en **Save**, Sveltia hace un commit del archivo en `branch`. Ese push inicia su flujo de publicación (vea [Publicación](/es/deployment/)), y el cambio aparece en el sitio uno o dos minutos después. Se puede seguir la compilación en la pestaña **Actions** del repositorio.

### Revisar antes de publicar

Añada `publish_mode: editorial_workflow` a `config.yml` (Mapping Eastern Europe lo hace). Así, cada entrada nueva o modificada se convierte en una pull request en lugar de un commit directo, y solo se publica cuando alguien la publica. Publicar fusiona la pull request, y la fusión inicia la publicación del sitio. Quien revisa también puede comentar o fusionar la pull request en GitHub.

## Uso diario

Estos pasos son para quienes editan.

1. **Abra el CMS.** Vaya a `https://<sitio>/admin/`. En GitHub Pages, incluya el nombre del repositorio, por ejemplo `https://puldischo.github.io/howto-11ty/admin/`.
2. **Inicie sesión** con su token, o con el botón de GitHub si su sitio lo tiene.
3. **Edite una página.** Elija una colección a la izquierda y luego una entrada. Cambie los campos y haga clic en **Save**.
4. **Cree una página.** Haga clic en **New** en una colección. El título se convierte en el nombre del archivo. Compruebe que el nombre sea correcto al guardar por primera vez, porque cambiarlo después cambia la URL de la página.
5. **Imágenes.** Use un campo de imagen, o el botón de imagen del editor de texto. Los archivos subidos van a la carpeta de medios y se incluyen en el commit de la entrada. Use archivos de tamaño razonable (menos de 1 MB aproximadamente) y escriba siempre el texto alternativo.
6. **Vista previa.** El panel de vista previa muestra el texto y los campos, pero no el diseño del sitio. Para ver la página real, espere a que termine la compilación y recargue el sitio publicado. Para desactivar el panel, añada `editor: { preview: false }` a `config.yml`.
7. **Publicación.** Sin el flujo editorial, **Save** publica. Con él, la entrada espera como pull request hasta que alguien la publica en el CMS o la fusiona en GitHub.
8. **Trabajo en local (para desarrolladores).** Ejecute `npx @11ty/eleventy --serve` y abra `http://localhost:8080/admin/` en **Chrome, Edge u otro navegador basado en Chromium** (no funciona en Firefox ni en Safari). Haga clic en **Work with Local Repository** y elija la carpeta del proyecto, que debe ser un repositorio Git. Los cambios se escriben directamente en los archivos y el servidor de desarrollo se recarga. Usted hace el commit y el push. Ya no necesita el antiguo `netlify-cms-proxy-server`.

<h2 id="troubleshooting">Solución de problemas</h2>

- **La página de admin está en blanco o muestra la cabecera y el pie del sitio.** Eleventy procesó `admin/index.html` como una plantilla. Añada `eleventyConfig.ignores.add("src/admin/**")` (o `"admin/**"` en un sitio plano) junto a la copia directa. Revise también la consola del navegador por si hay un script bloqueado.
- **"config.yml not found" o un error 404.** La carpeta admin no se copió. Compruebe que `_site/admin/config.yml` exista después de compilar. En GitHub Pages, abra la página de admin *con* el nombre del repositorio en la URL. Sveltia carga `config.yml` desde la misma carpeta que la página de admin.
- **Las colecciones aparecen vacías, o los archivos nuevos se guardan en el lugar equivocado.** `folder` y `media_folder` son rutas desde la **raíz del repositorio**. En un sitio con `src/` deben empezar por `src/`. Compárelas con la tabla del paso 1.
- **Las imágenes fallan en el sitio publicado pero funcionan en local.** `public_folder` debe ser la ruta sin el nombre del repositorio (`/assets/img`), y el plugin HTML base debe estar activado. Compruebe que `media_folder` esté dentro de una carpeta que Eleventy copie directamente.
- **Falla el inicio de sesión, o aparece "Not Found" / "Resource not accessible".** Compruebe que el token incluya este repositorio, que tenga **Contents: read and write** (más **Pull requests** para el flujo editorial) y que no haya caducado. Compruebe también que la persona tenga permiso de escritura y que `repo` y `branch` sean correctos en `config.yml`.
- **Se guardó, pero el sitio no cambió.** Busque una compilación fallida en la pestaña **Actions** del repositorio. Con el flujo editorial activado, puede que la entrada aún esté esperando a publicarse.
- **No aparece "Work with Local Repository".** Está usando Firefox o Safari, o la página no está en `localhost` ni en HTTPS.

## El CMS de este sitio

El CMS de este sitio permite editar todas las páginas, en inglés y en español ([src/admin/config.yml](https://github.com/PULdischo/howto-11ty/blob/main/src/admin/config.yml)). Quienes revisan abren una página en español, corrigen la traducción automática y cambian **Translation status** a `reviewed`, lo que elimina el aviso de "aún no revisada".

```yaml
backend:
  name: github
  repo: PULdischo/howto-11ty
  branch: main

media_folder: src/assets/img
public_folder: /assets/img

i18n:
  structure: multiple_folders
  locales: [en, es]
  default_locale: en

collections:
  - name: pages
    label: Pages
    label_singular: Page
    folder: src
    extension: md
    format: frontmatter
    create: true
    i18n: true
    fields:
      - { label: Title, name: title, widget: string, i18n: true }
      - label: Navigation
        name: eleventyNavigation
        widget: object
        required: false
        i18n: true
        fields:
          - { label: Menu label, name: key, widget: string, i18n: true }
          - { label: Order, name: order, widget: number, value_type: int, i18n: duplicate }
      - label: Translation status
        name: translation
        widget: select
        options: [machine-draft, pending, reviewed]
        required: false
        i18n: true
      - { label: Template engine, name: templateEngineOverride, widget: hidden, default: md, i18n: duplicate }
      - { label: Body, name: body, widget: richtext, i18n: true }
```

Y en **eleventy.config.js**:

```js
eleventyConfig.addPassthroughCopy("src/admin");
eleventyConfig.ignores.add("src/admin/**");
```

<h2 id="migrate">Migrar desde Netlify CMS o Decap CMS</h2>

1. En `admin/index.html`, sustituya el script de `netlify-cms` o `decap-cms` por el script de Sveltia indicado arriba y elimine el script del widget de Netlify Identity.
2. En `config.yml`, cambie `name: git-gateway` por `name: github` y añada `repo: owner/repo`.
3. Elimine `local_backend` y deje de ejecutar `netlify-cms-proxy-server`. Use "Work with Local Repository" en su lugar.
4. Cambie las opciones en camelCase a snake_case (por ejemplo, `valueField` → `value_field`). Sveltia no admite las formas antiguas.
5. Configure el inicio de sesión (token o Authenticator) como se describe arriba.

El [sitio de ACH 2026](https://github.com/achorg/ach2026-website) todavía usa la configuración antigua (Decap CMS con Git Gateway y Netlify Identity), por lo que sirve como ejemplo del "antes". Vea también la [guía de migración de Sveltia](https://sveltiacms.app/docs/migration/netlify-decap-cms) (en inglés).

## Para saber más

- [Documentación de Sveltia CMS](https://sveltiacms.app/docs) (en inglés)
- [Backend de GitHub e inicio de sesión](https://sveltiacms.app/docs/backends/github) (en inglés)
- [Flujo de trabajo con repositorio local](https://sveltiacms.app/docs/workflows/local) (en inglés)
- [i18n](https://sveltiacms.app/docs/i18n) (en inglés)
