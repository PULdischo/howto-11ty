---
title: Publicación
description: "Publicar el sitio con GitHub Pages y Actions, Netlify o FTP a un servidor cPanel."
eleventyNavigation:
  key: Publicación
  order: 10
templateEngineOverride: md
translation: machine-draft
---

Eleventy construye tu sitio en la carpeta `_site`. Publicar consiste en poner esa carpeta en un servidor web. Lo más sencillo es dejar que un servicio construya y publique el sitio cada vez que haces push a GitHub. Esta página cubre las tres configuraciones que usamos.

| Opción | Útil para | Ejemplo |
|---|---|---|
| GitHub Pages | Alojamiento gratuito de sitios de proyecto en `org.github.io/repo/` | este sitio, [China Archive Guides](https://github.com/PULdischo/china-archive-guides) |
| Netlify | Redirecciones, detección de idioma, vistas previas | [ACH 2026](https://github.com/achorg/ach2026-website) |
| FTP a cPanel | Un servidor web universitario ya existente | [Mapping Eastern Europe](https://github.com/PULdischo/mapping-eastern-europe) |

Elijas lo que elijas, pon los comandos de construcción en `package.json` para que funcionen igual en tu computadora y en el servidor:

```json
"scripts": {
  "build": "eleventy",
  "postbuild": "pagefind --site _site",
  "serve": "eleventy --serve"
}
```

npm ejecuta `postbuild` automáticamente después de `npm run build`, así que el [índice de búsqueda de Pagefind](/es/search/) siempre se construye junto con el sitio.

## GitHub Pages

### 1. Añadir el flujo de trabajo

Guarda esto como **.github/workflows/build.yml**. Es exactamente el flujo de trabajo que usa este sitio ([código fuente](https://github.com/PULdischo/howto-11ty/blob/main/.github/workflows/build.yml)).

```yaml
# Build the site (with its Pagefind index) and deploy to GitHub Pages.
# Repo Settings → Pages → Source must be set to "GitHub Actions".
name: Deploy site

on:
  push:
    branches: [main]
  workflow_dispatch:

permissions:
  contents: read
  pages: write
  id-token: write

concurrency:
  group: pages
  cancel-in-progress: true

jobs:
  build:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v7
      - uses: actions/setup-node@v7
        with:
          node-version-file: .nvmrc
          cache: npm
      - run: npm ci
      - run: npm run build
        env:
          PATH_PREFIX: /${{ github.event.repository.name }}/
      - uses: actions/upload-pages-artifact@v5
        with:
          path: _site

  deploy:
    needs: build
    runs-on: ubuntu-latest
    environment:
      name: github-pages
      url: ${{ steps.deployment.outputs.page_url }}
    steps:
      - id: deployment
        uses: actions/deploy-pages@v5
```

Qué hace:

- **on:** se ejecuta con cada push a `main`. `workflow_dispatch` añade un botón "Run workflow" en la pestaña Actions.
- **permissions:** permite que el flujo de trabajo publique en Pages.
- **trabajo build:** descarga el repositorio, instala la versión de Node indicada en `.nvmrc` (26 en este sitio; consulta [Primeros pasos](/es/getting-started/)), instala las versiones exactas de los paquetes según `package-lock.json` (`npm ci`), construye el sitio y sube `_site`.
- **trabajo deploy:** publica los archivos subidos.

### 2. Activar Pages

En el repositorio en GitHub, ve a **Settings → Pages** y elige **GitHub Actions** como **Source**. Sin este paso el flujo de trabajo se ejecuta, pero no se publica nada.

### 3. Corregir las URL para la subcarpeta

Un sitio de proyecto vive en una subcarpeta: `https://pulDischo.github.io/howto-11ty/`, no en la raíz del dominio. Un enlace a `/assets/css/style.css` apuntaría a `https://pulDischo.github.io/assets/css/style.css` y fallaría.

La solución es el plugin integrado HTML base más un prefijo de ruta:

**eleventy.config.js**
```js
import { HtmlBasePlugin } from "@11ty/eleventy";

export default function (eleventyConfig) {
  eleventyConfig.addPlugin(HtmlBasePlugin);
}

export const config = {
  // Los sitios de proyecto de GitHub Pages viven en /<repo>/; el flujo de trabajo define PATH_PREFIX.
  pathPrefix: process.env.PATH_PREFIX || "/",
};
```

Ahora escribe todos los enlaces como si el sitio estuviera en la raíz (`href="/assets/css/style.css"`). Cuando el flujo de trabajo define `PATH_PREFIX=/howto-11ty/`, el plugin reescribe los atributos `href` y `src` en el HTML final. En local no hay prefijo, así que `npm run serve` funciona como siempre.

Para las URL que el plugin no ve, como las que están dentro de JavaScript, usa el filtro `htmlBaseUrl`: `{{ '/places.geojson' | htmlBaseUrl }}`. La página de [Mapas](/es/mapping/) muestra cómo pasar esas URL a un script.

> Los tutoriales antiguos usan el filtro `| url` en cada enlace. Ya no hace falta y está obsoleto.

Para probar el prefijo en local:

```bash
PATH_PREFIX=/howto-11ty/ npm run build
```

### Dominio propio

Con un dominio propio (`https://maps.example.edu/`), el sitio vuelve a estar en la raíz. Elimina la línea `PATH_PREFIX` del flujo de trabajo y configura el dominio en **Settings → Pages → Custom domain**.

## Netlify

Netlify construye a partir de tu repositorio y ofrece funciones que GitHub Pages no tiene: redirecciones, vistas previas de los pull requests y formularios. Añade un **netlify.toml** al repositorio:

```toml
[build]
  command = "npm run build"
  publish = "_site"

[build.environment]
  NODE_VERSION = "26"

# Una página que cambió de lugar
[[redirects]]
  from = "/en/schedule"
  to = "/en/program/"
  status = 301
```

`NODE_VERSION` debe ser 22.15 o posterior para Eleventy v4. Netlify también lee un archivo `.nvmrc`, así que si tu proyecto lo tiene puedes omitir este ajuste. Luego, en Netlify, elige **Add new site → Import an existing project** y selecciona el repositorio. No hace falta prefijo de ruta, porque cada sitio de Netlify tiene su propio dominio.

En un sitio bilingüe, Netlify puede enviar a cada visitante a su idioma según la configuración de su navegador. [ACH 2026](https://github.com/achorg/ach2026-website/blob/master/netlify.toml) lo hace así:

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

Las reglas se revisan en orden, así que la regla general va al final. GitHub Pages no puede hacer esto; por eso la página de inicio de este sitio elige el idioma con un pequeño script.

## FTP a un servidor cPanel

Si el sitio tiene que vivir en un servidor web existente, GitHub Actions puede construirlo y subir `_site` por FTP. Esto se basa en el [flujo de trabajo de Mapping Eastern Europe](https://github.com/PULdischo/mapping-eastern-europe/blob/main/.github/workflows/deploy.yml), actualizado:

**.github/workflows/deploy.yml**
```yaml
name: Build and deploy via FTP

on:
  push:
    branches: [main]
  workflow_dispatch:

jobs:
  build-and-deploy:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v7
      - uses: actions/setup-node@v7
        with:
          node-version-file: .nvmrc
          cache: npm
      - run: npm ci
      - run: npm run build
      - name: Deploy via FTP
        uses: SamKirkland/FTP-Deploy-Action@v4.4.0
        with:
          server: ${{ secrets.FTP_SERVER }}
          username: ${{ secrets.FTP_USERNAME }}
          password: ${{ secrets.FTP_PASSWORD }}
          local-dir: ./_site/
          server-dir: ./public_html/
          protocol: ftps
```

- Nunca pongas la contraseña en el archivo. Añade `FTP_SERVER`, `FTP_USERNAME` y `FTP_PASSWORD` en **Settings → Secrets and variables → Actions**.
- `protocol: ftps` cifra la conexión. El FTP simple envía tu contraseña sin cifrar.
- `server-dir` es la carpeta del servidor desde la que se sirve el sitio web. Pregunta al proveedor si no estás seguro.
- Si el sitio está en una subcarpeta del dominio (`example.edu/maps/`), define `PATH_PREFIX: /maps/` en el paso de construcción, como en el flujo de trabajo de GitHub Pages.

## Solución de problemas

- **La página carga pero sin estilos, o faltan imágenes.** Falta el prefijo de ruta o es incorrecto. Comprueba que `HtmlBasePlugin` esté añadido y que `PATH_PREFIX` empiece y termine con `/`. Busca enlaces construidos en JavaScript que no usen `htmlBaseUrl`.
- **GitHub Pages muestra un 404 para todo el sitio.** Comprueba que **Settings → Pages → Source** esté en **GitHub Actions** y que la última ejecución en la pestaña **Actions** haya terminado bien.
- **Funciona en local, pero falta una página en línea.** Los servidores distinguen mayúsculas y minúsculas: `Images/Map.png` e `images/map.png` son archivos distintos en el servidor. Eleventy v4 también lo exige durante el build, en todos los sistemas operativos, así que un layout, include o ruta de copia directa con mayúsculas incorrectas ahora falla en tu computadora en lugar de en el servidor. Usa nombres de archivo en minúsculas.
- **La construcción falla en GitHub pero funciona en local.** Haz commit de `package-lock.json` y `.nvmrc`, y comprueba que `node --version` en tu equipo coincida con `.nvmrc`. Eleventy v4 necesita Node 22.15 o posterior.
- **La construcción falla con un error sobre escribir fuera de la carpeta de salida.** En v4, un `permalink` o un destino de copia directa debe quedar dentro de `_site`. Busca valores de `permalink` que empiecen con `../`. Consulta [Eleventy v4](/es/v4/).
- **La búsqueda no encuentra nada en línea.** El índice de Pagefind se crea después de la construcción de Eleventy. Asegúrate de que el flujo de trabajo ejecute `npm run build` (que dispara `postbuild`), no `npx @11ty/eleventy`.
