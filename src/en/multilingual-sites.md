---
title: Multilingual Sites
description: "Build a site in several languages with language folders and the I18n plugin, using this site as the example."
eleventyNavigation:
  key: Multilingual Sites
  order: 5
templateEngineOverride: md
---

Eleventy has built-in support for sites in more than one language. This site is the worked example: it is published in English and Spanish, and everything on this page comes from [its source code](https://github.com/PULdischo/howto-11ty).

## 1. One folder per language

Put each language's pages in its own folder. Use the same file names in both folders, so every page has the same slug in each language:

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

The result is `/en/search/` and `/es/search/`.

## 2. Tell Eleventy which language each folder is

A JSON file with the same name as its folder is a [directory data file](https://www.11ty.dev/docs/data-template-dir/). Its data applies to every page in that folder and its subfolders.

**src/en/en.json**
```json
{ "lang": "en" }
```

**src/es/es.json**
```json
{ "lang": "es" }
```

## 3. Turn on the i18n plugin

The plugin ships with Eleventy, so there is nothing to install. In **eleventy.config.js**:

```js
import { I18nPlugin } from "@11ty/eleventy";

export default function (eleventyConfig) {
  eleventyConfig.addPlugin(I18nPlugin, {
    defaultLanguage: "en", // required
    errorMode: "never",    // don't stop the build if a translation is missing
  });
}
```

The plugin adds `page.lang` to every page. It also adds two filters: `locale_url` and `locale_links`.

`errorMode: "never"` matters more in v4. Without it, `locale_url` stops the build when you pass it a URL that doesn't match any page.

Use `page.lang` in the layout so browsers, screen readers and Pagefind know the page's language:

```html
<html lang="{{ page.lang or 'en' }}">
```

## 4. Navigation per language

This site makes one collection per language in **eleventy.config.js**:

```js
for (const lang of ["en", "es"]) {
  eleventyConfig.addCollection(lang, (api) => api.getFilteredByGlob(`src/${lang}/**/*`));
}
```

The navbar only lists pages in the current language:

```html
{% for entry in collections[page.lang or 'en'] | eleventyNavigation %}
  <a href="{{ entry.url }}">{{ entry.title }}</a>
{% endfor %}
```

## 5. A language switcher

`locale_links` returns the same page in the other languages as a list of `{ url, lang, label }`. The current page is left out. This site's switcher:

```html
{% for link in page.url | locale_links %}
  <a href="{{ link.url }}" lang="{{ link.lang }}" hreflang="{{ link.lang }}">
    {{ i18n[link.lang].languageName }}
  </a>
{% endfor %}
```

The layout uses the same filter to tell search engines about the translations. Search engines want every language version listed on every page, including the page itself, as full URLs, plus an `x-default` for visitors whose language you don't have. v4 added an `includeCurrent` option to `locale_links` for this. From this site's **src/_includes/default.njk**:

```html
{%- for link in page.url | locale_links({ includeCurrent: true }) %}
<link rel="alternate" hreflang="{{ link.lang }}" href="{{ site.url }}{{ link.url | htmlBaseUrl }}">
{%- endfor %}
<link rel="alternate" hreflang="x-default" href="{{ site.url }}{{ '/' | htmlBaseUrl }}">
```

`site.url` comes from **src/_data/site.js**:

```js
// Site-wide settings. SITE_URL lets a fork or custom domain override the address.
export default {
  title: "howto-11ty",
  url: process.env.SITE_URL || "https://puldischo.github.io",
};
```

`htmlBaseUrl` adds the path prefix (`/howto-11ty/` on GitHub Pages). It has to be applied by hand here, because the HTML base plugin leaves full URLs alone. On a Spanish page the result is:

```html
<link rel="alternate" hreflang="en" href="https://puldischo.github.io/howto-11ty/en/data/">
<link rel="alternate" hreflang="es" href="https://puldischo.github.io/howto-11ty/es/data/">
<link rel="alternate" hreflang="x-default" href="https://puldischo.github.io/howto-11ty/">
```

To link to another page in the current language, use `locale_url`: `{{ "/search/" | locale_url }}` gives `/es/search/` on a Spanish page.

## 6. Interface text

Page text lives in the language folders. Short interface strings, like button labels and notices, live in one global data file, **src/_data/i18n.js**:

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

In the layout, pick the current language's strings once, then use them anywhere:

```html
{% set t = i18n[page.lang] or i18n.en %}
<button aria-label="{{ t.toggleNav }}">…</button>
```

## 7. The home page and old URLs

GitHub Pages can't redirect on the server, so this site's root page (`src/index.njk`) picks a language in the browser. It sends Spanish-language browsers to `/es/` and everyone else to `/en/`. It also shows plain links in case JavaScript is off:

```html
<script>
  const lang = (navigator.languages || [navigator.language]).find(Boolean) || "en";
  location.replace(lang.toLowerCase().startsWith("es") ? "{{ '/es/' | htmlBaseUrl }}" : "{{ '/en/' | htmlBaseUrl }}");
</script>
<p><a href="/en/">English</a> · <a href="/es/" lang="es">Español</a></p>
```

When the site moved its pages under `/en/`, the old URLs (like `/installation/`) were kept working with small redirect pages. Those pages are generated from a list in `src/_data/redirects.js` by a paginated template, `src/redirects.njk`:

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

## Same slugs or translated slugs?

This site uses **the same slugs** in every language (`/en/search/`, `/es/search/`). The i18n plugin can then match each page to its translation automatically, so `locale_links` works without extra setup.

The [ACH 2026 conference site](https://github.com/achorg/ach2026-website) **translates the slugs** (`/en/workshops/` and `/es/talleres/`). The URLs read better for Spanish speakers, but the plugin can no longer tell which pages match. ACH keeps a hand-made map in `_data/lang_map.js` for its switcher:

```js
const en2es = {
  '/en/': '/es/',
  '/en/workshops/': '/es/talleres/',
  '/en/hubs/': '/es/grupos/',
  // …one line per page
};
```

The trade-off: translated slugs are friendlier, but every new or renamed page needs a matching change to the map. For a small team, same slugs are easier to maintain.

## Language redirects on Netlify

Netlify *can* redirect on the server, based on the browser's language. ACH does this in `netlify.toml`:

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

Rules are checked from top to bottom, so put the specific languages first and the default last.

## Translation workflow

This site's Spanish pages are machine-drafted first, then reviewed by a person. The front matter shows where each page is:

```yaml
translation: machine-draft   # shows a "not yet reviewed" banner
translation: pending         # not translated yet: shows a link to the English page
```

The layout reads that value and shows the banner:

```html
{% if translation == "machine-draft" %}
  <div class="alert alert-warning" role="note">{{ t.machineDraft }}</div>
{% endif %}
```

After someone has reviewed the translation, they change the value to `reviewed` (or delete the line) and the banner goes away. Reviewers can make this change in the [CMS](/en/cms/) without touching code.

## Search in each language

[Pagefind](/en/search/) reads the `lang` attribute on each page's `<html>` element and builds a separate index for each language. A search from a Spanish page only finds Spanish pages. There is nothing extra to set up, as long as the layout sets `lang`.

## Further reading

- [Eleventy i18n plugin](https://www.11ty.dev/docs/plugins/i18n/)
- [Eleventy internationalization overview](https://www.11ty.dev/docs/i18n/)
