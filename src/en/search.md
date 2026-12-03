---
title: Search
description: "Add full-text search with Pagefind, including multilingual indexes and a path prefix."
eleventyNavigation:
  key: Search
  order: 9
templateEngineOverride: md
---

[Pagefind](https://pagefind.app/) adds full-text search to a static site without a server. It runs **after** Eleventy has built the site. It reads the HTML files in `_site` and writes a search index next to them, in `_site/pagefind/`.

The index is split into small pieces, and the browser only downloads the pieces it needs for each search. That makes it fast even on large sites. Lunr, by comparison, downloads the whole index before you can search. This site, Mapping Eastern Europe and ACH 2026 all use Pagefind.

## 1. Install

```
npm install --save-dev pagefind
```

## 2. Run it after every build

In **package.json**, add a `postbuild` script. npm runs it automatically after `npm run build`:

```json
"scripts": {
  "build": "eleventy",
  "postbuild": "pagefind --site _site",
  "serve": "eleventy --serve",
  "serve:search": "npm run build && pagefind --site _site --serve"
}
```

Use `npm run build` in your deploy workflow (see [Deployment](/en/deployment/)), so the index is built every time.

To also index while `npm run serve` is running, run Pagefind from the Eleventy config instead. See [Configuration](/en/configuration/), "Run code after each build: Pagefind".

## 3. Add the search box

Pagefind 1.5+ comes with the **Component UI**: a search button that opens a search window. Add the files Pagefind generates to your layout's `<head>`:

```html
<link rel="stylesheet" href="/pagefind/pagefind-component-ui.css">
<script src="/pagefind/pagefind-component-ui.js" type="module"></script>
```

Then put the button and the search window wherever you want them. This site has them in the navbar (`src/_includes/navbar.njk`):

```html
<pagefind-config bundle-path="{{ '/pagefind/' | htmlBaseUrl }}" base-url="{{ '/' | htmlBaseUrl }}"></pagefind-config>
<pagefind-modal-trigger></pagefind-modal-trigger>
<pagefind-modal></pagefind-modal>
```

Both attributes matter when the site lives under a path prefix, as this one does at `/howto-11ty/` on GitHub Pages. `bundle-path` tells the search UI where Pagefind's files are: because the script loads as a module, it can't work that out on its own and falls back to `/pagefind/`, so search fails with a 404. `base-url` adds the prefix to result links, which would otherwise point to the wrong place. The `htmlBaseUrl` filter comes from Eleventy's HTML base plugin and outputs `/howto-11ty/` in production and `/` locally.

## 4. Control what gets indexed

By default Pagefind indexes the whole page, including menus and footers. Add these attributes to your templates to change that:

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

When any page uses `data-pagefind-body`, pages *without* it are left out of the index completely. This site uses that to skip untranslated placeholder pages.

To give readers a filter menu, add a dropdown next to the search window:

```html
<pagefind-filter-dropdown filter="category" label="Category"></pagefind-filter-dropdown>
```

Front matter works well as a filter source. For example, in a layout:

```html
<span hidden data-pagefind-filter="category">{{ category }}</span>
```

## 5. Several languages

Pagefind reads the `lang` attribute on `<html>`. It builds a separate index for each language and loads the right one in the browser. On this site, a search from a Spanish page only searches Spanish pages. See [Multilingual Sites](/en/multilingual-sites/).

## 6. Test search locally

`eleventy --serve` doesn't build a search index, so the search box shows no results during normal development. To try search locally, build the site and let Pagefind serve it:

```
npm run serve:search
# or, without the npm script:
npx @11ty/eleventy && npx pagefind --site _site --serve
```

The search index is only rebuilt when you run one of these commands again.

## The older Default UI

Before 1.5, Pagefind's search box was `PagefindUI`. You'll still see it in older projects, and it still works:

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

For new sites, use the Component UI.

## When to build your own search

Pagefind fits almost every site. [China Archive & Local History Guides](https://github.com/PULdischo/china-archive-guides) is the exception. It searches very large amounts of OCR'd Chinese text, where simplified and traditional characters must match each other and words have no spaces between them. That project builds its own index in its Python pipeline and searches it with a small script on the page. Only take that approach when Pagefind's results aren't good enough for your material.

## Further reading

- [Pagefind docs](https://pagefind.app/docs/)
- [Component UI](https://pagefind.app/docs/search-ui/)
- [Indexing options](https://pagefind.app/docs/indexing/)
- [Multilingual search](https://pagefind.app/docs/multilingual/)
