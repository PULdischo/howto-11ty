---
title: Primeros pasos
description: "Instala Node y Eleventy y ejecuta un primer sitio en tu computadora."
eleventyNavigation:
  key: Primeros pasos
  order: 1
translation: machine-draft
templateEngineOverride: md
---

Esta página te lleva de una carpeta vacía a un sitio de Eleventy (11ty) funcionando en tu computadora. Necesitas una terminal y un editor de texto como VS Code.

> **Este sitio enseña Eleventy v4, que es una versión preliminar.** Eleventy está cambiando de nombre a **Build Awesome**, y v4 será la primera versión de Build Awesome. Usamos la alfa de v4 (4.0.0-alpha.12) para que lo que aprendas aquí siga siendo válido cuando v4 sea definitiva. Si necesitas la versión estable para un proyecto en producción, instala v3.1.8 (`npm install -D @11ty/eleventy@3`). Casi todo lo de este sitio funciona igual en v3. Consulta [Eleventy v4 (Build Awesome)](/es/v4/) para ver qué cambió.

## Instalar Node.js

Eleventy está escrito en JavaScript. Tu navegador puede ejecutar JavaScript, pero para ejecutarlo en la terminal necesitas **Node.js**. Instala la versión **LTS** ("long-term support", soporte a largo plazo) actual, Node 26. Eleventy v4 necesita Node 22.15 o posterior.

- **Mac o Windows:** descarga el instalador LTS desde [nodejs.org](https://nodejs.org/es/download) y ejecútalo.
- **Mac con Homebrew:** `brew install node@26`
- **Linux:** el paquete de tu distribución suele estar desactualizado. Sigue las instrucciones de [nodejs.org](https://nodejs.org/es/download).

Si trabajas en varios proyectos que necesitan distintas versiones de Node, usa un gestor de versiones como [nvm](https://github.com/nvm-sh/nvm) o [fnm](https://github.com/Schniz/fnm). Con nvm:

```bash
nvm install 26     # instala Node 26
nvm use 26         # úsalo en esta terminal
nvm ls             # lista las versiones instaladas en tu equipo
```

Guarda la versión en un archivo `.nvmrc` en la raíz de cada proyecto. Así `nvm use` (sin número) elige la versión correcta, y el flujo de GitHub Actions de la página [Publicación](/es/deployment/) lee el mismo archivo:

```bash
echo 26 > .nvmrc
nvm use
```

Para comprobar qué tienes instalado:

```bash
node --version     # p. ej. v26.x.x
npm --version
```

## Un recorrido rápido por Node, npm y npx

Al instalar Node obtienes tres comandos nuevos:

- **`node`** ejecuta JavaScript. `node` por sí solo abre una consola parecida a la de tu navegador. `node miarchivo.js` ejecuta un archivo.
- **`npm`** (Node Package Manager) instala paquetes, que son conjuntos de código compartidos en [npmjs.com](https://www.npmjs.com/).
  - `npm init -y` crea un archivo `package.json`. Registra qué paquetes necesita tu proyecto y qué scripts puede ejecutar.
  - `npm install <paquete>` (o `npm i`) descarga un paquete en la carpeta `node_modules`. También registra la versión exacta en `package-lock.json`.
  - `npm install` sin nombre de paquete instala todo lo que aparece en `package.json`. Ejecútalo después de clonar el proyecto de otra persona.
  - `npm uninstall <paquete>` elimina un paquete.
- **`npx`** ejecuta un comando de un paquete instalado en tu proyecto, por ejemplo `npx @11ty/eleventy`.

Guarda `package.json` y `package-lock.json` en git. Nunca subas `node_modules`: es muy grande y cualquiera puede recrearlo con `npm install`.

## Crear un proyecto

```bash
mkdir my-project
cd my-project
npm init -y                        # crea package.json
npm pkg set type=module            # usa módulos de JavaScript modernos (import/export)
npm install -D --save-exact @11ty/eleventy@canary   # instala Eleventy v4 (versión preliminar)
```

`@canary` es la etiqueta de npm para la versión preliminar más reciente de v4, y cambia cada vez que sale una nueva alfa. `--save-exact` registra esa versión exacta (por ejemplo `4.0.0-alpha.12`) en lugar de un rango, para que una alfa posterior con cambios incompatibles no se cuele cuando alguien ejecute `npm install`. Actualiza a propósito: vuelve a ejecutar el mismo comando y prueba el sitio.

En las notas de versión de v4 quizá veas un segundo nombre de paquete, `@awesome.me/buildawesome`. Por ahora, quédate con `@11ty/eleventy`. Es el paquete que usan este sitio y sus ejemplos.

`npm pkg set type=module` le indica a Node que el proyecto usa módulos ES, así que el archivo de configuración puede usar `import` y `export`. Todos los ejemplos de este sitio lo dan por hecho.

Después, agrega dos scripts a `package.json` para no tener que recordar los comandos, y un campo `engines` que registra la versión de Node que necesita el proyecto:

```json
{
  "type": "module",
  "scripts": {
    "build": "eleventy",
    "serve": "eleventy --serve"
  },
  "engines": {
    "node": ">=22.15"
  },
  "devDependencies": {
    "@11ty/eleventy": "4.0.0-alpha.12"
  }
}
```

Crea un archivo `.gitignore` para que git ignore los archivos generados:

```
node_modules
_site
```

## Tu primera página

Crea `index.md`:

```markdown
# Hola desde Eleventy

Esta página está escrita en Markdown.
```

Luego ejecuta:

```bash
npm run serve
```

Abre <http://localhost:8080/> en tu navegador. Eleventy convirtió `index.md` en `_site/index.html` y lo está sirviendo. El servidor vigila tus archivos: si editas `index.md` y guardas, el navegador se recarga.

En v4 el servidor de desarrollo solo escucha en tu propia computadora (`localhost`), así que otros dispositivos de tu red no pueden abrirlo. Es un valor predeterminado más seguro. Si necesitas probar en un teléfono, consulta [Eleventy v4](/es/v4/).

Los dos scripts:

| Comando | Qué hace |
|---|---|
| `npm run build` | Genera el sitio una vez en `_site/`. Esto es lo que publicas. |
| `npm run serve` | Genera el sitio, lo sirve en localhost:8080 y lo regenera cada vez que cambia un archivo. |

Presiona `Ctrl+C` para detener el servidor.

## Siguientes pasos

- [Cómo funciona 11ty](/es/how-11ty-works/): layouts, front matter y colecciones.
- [Configuración](/es/configuration/): el archivo `eleventy.config.js`.
- [Eleventy v4 (Build Awesome)](/es/v4/): qué hay de nuevo en v4 y cómo actualizar un proyecto de v3.
- La guía oficial [Get Started](https://www.11ty.dev/docs/get-started/) (en inglés).
