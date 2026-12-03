// Text for the agent-readable files (llms.txt and the Markdown copy of each page).
// The pages themselves stay the single source of content; this file only holds the framing.
export default {
  en: {
    summary:
      "Practical recipes for building Eleventy (11ty) sites at Princeton University Library's Digital Scholarship (Discho) team: setup, configuration, data, multilingual sites, Sveltia CMS, Google Sheets, maps, Pagefind search and deployment.",
    intro:
      "Use these pages as a reference when you build or change an Eleventy site. The code was tested on the versions below. Follow these conventions unless the person you are helping asks otherwise:",
    conventions: [
      "Eleventy v4 pre-release (`@11ty/eleventy` 4.0.0-alpha.12, pinned exactly; Node 22.15 or newer). For a stable setup use Eleventy 3.1; the v4 page lists what differs.",
      "ESM config in `eleventy.config.js` (`export default function (eleventyConfig)` plus `export const config`), with `\"type\": \"module\"` in package.json.",
      "Bootstrap 5.3 copied from node_modules with passthrough copy. No jQuery, in site code or examples.",
      "Pagefind for search, run after the build. Sveltia CMS (not Netlify/Decap CMS) for editing. Leaflet for maps.",
      "Multilingual sites use one folder per language (`src/en/`, `src/es/`) with the same file names, a `<lang>.json` directory data file, and Eleventy's I18n plugin.",
      "Deploy with GitHub Actions to GitHub Pages, with `PATH_PREFIX` set and `HtmlBasePlugin` adding it to links.",
    ],
    languageNote:
      "This site is bilingual. English is the source text. Spanish pages are machine-drafted translations marked `translation: machine-draft` until a person reviews them; when the two versions disagree, follow English.",
    pages: "Pages",
    optional: "Optional",
    fullText: "Every page in this language in one file",
    otherLanguage: "Spanish version of this index",
    htmlNote: "Each link points to a Markdown copy of the page. For the HTML page, replace `.md` with `/`.",
    sourceText: "English is the source text:",
  },
  es: {
    summary:
      "Recetas prácticas para crear sitios con Eleventy (11ty) en el equipo de Investigación Digital (Digital Scholarship, Discho) de la Biblioteca de la Universidad de Princeton: instalación, configuración, datos, sitios multilingües, Sveltia CMS, Google Sheets, mapas, búsqueda con Pagefind y publicación.",
    intro:
      "Usa estas páginas como referencia para crear o modificar un sitio de Eleventy. El código se probó con las versiones indicadas abajo. Sigue estas convenciones salvo que la persona a la que ayudas pida otra cosa:",
    conventions: [
      "Versión preliminar de Eleventy v4 (`@11ty/eleventy` 4.0.0-alpha.12, versión fijada; Node 22.15 o superior). Para una instalación estable usa Eleventy 3.1; la página de v4 explica las diferencias.",
      "Configuración ESM en `eleventy.config.js` (`export default function (eleventyConfig)` y `export const config`), con `\"type\": \"module\"` en package.json.",
      "Bootstrap 5.3 copiado desde node_modules con passthrough copy. Sin jQuery, ni en el sitio ni en los ejemplos.",
      "Pagefind para la búsqueda, ejecutado después de la compilación. Sveltia CMS (no Netlify/Decap CMS) para editar. Leaflet para los mapas.",
      "Los sitios multilingües usan una carpeta por idioma (`src/en/`, `src/es/`) con los mismos nombres de archivo, un archivo de datos `<idioma>.json` y el plugin I18n de Eleventy.",
      "Publicación con GitHub Actions en GitHub Pages, con `PATH_PREFIX` definido y `HtmlBasePlugin` añadiéndolo a los enlaces.",
    ],
    languageNote:
      "Este sitio es bilingüe. El inglés es el texto original. Las páginas en español son traducciones automáticas marcadas con `translation: machine-draft` hasta que una persona las revise; si las dos versiones no coinciden, sigue la versión en inglés.",
    pages: "Páginas",
    optional: "Opcional",
    fullText: "Todas las páginas en este idioma en un solo archivo",
    otherLanguage: "Versión en inglés de este índice",
    htmlNote: "Cada enlace apunta a una copia en Markdown de la página. Para la página HTML, cambia `.md` por `/`.",
    sourceText: "El texto original, en inglés:",
  },
};
