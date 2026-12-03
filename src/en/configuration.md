---
title: Configuration
description: "The eleventy.config.js file: passthrough copy, plugins, filters, collections, events and ignores."
eleventyNavigation:
  key: Configuration
  order: 3
templateEngineOverride: md
---

Eleventy works without any configuration. Once a project grows, you'll want a config file to set folders, copy assets, add plugins and define filters and collections.

## The config file

Create `eleventy.config.js` in the project root, next to `package.json`. With `"type": "module"` in `package.json` (see [Getting started](/en/getting-started/)), the file uses `import` and `export`:

```js
// eleventy.config.js
export default function (eleventyConfig) {
  // Add plugins, filters, collections and passthrough copies here.
}

export const config = {
  dir: {
    input: "src",          // where your content lives (default: ".")
    output: "_site",       // where the site is written (default: "_site")
    // includes: "_includes" and data: "_data" are relative to input
  },
  // Sites hosted under a subfolder (e.g. GitHub Pages) need a path prefix.
  // CI sets PATH_PREFIX; locally it is "/".
  pathPrefix: process.env.PATH_PREFIX || "/",
};
```

- The **function** (`export default`) receives `eleventyConfig`, which has methods like `addPlugin`, `addFilter` and `addPassthroughCopy`. It can be `async` if you need to `await` something.
- The **`config` object** holds settings: folders, `pathPrefix`, template formats and the template engine used for Markdown.

This site's own [eleventy.config.js](https://github.com/PULdischo/howto-11ty/blob/main/eleventy.config.js) is a short working example. Its function starts with a comment that tells editors like VS Code what `eleventyConfig` is, so you get autocomplete and inline docs for every method:

```js
/** @param {import("@11ty/eleventy/UserConfig").default} eleventyConfig */
export default function (eleventyConfig) {
```

## Copy files with passthrough copy

Eleventy only processes templates. Images, CSS, JavaScript and PDFs need to be copied to the output folder with `addPassthroughCopy`:

```js
// Copy src/assets/ to _site/assets/
eleventyConfig.addPassthroughCopy("src/assets");

// Same thing, written as { from: to } (paths are relative to the project root)
eleventyConfig.addPassthroughCopy({ "src/assets": "assets" });

// Copy every image anywhere in src/ (keeps the folder structure; globs are slower)
eleventyConfig.addPassthroughCopy("src/**/*.jpg");
```

The `{ from: to }` form can also copy files out of `node_modules`. That lets you install a library with npm and serve it from your own site instead of a CDN. This site does it for Bootstrap:

```js
eleventyConfig.addPassthroughCopy({
  "node_modules/bootstrap/dist/css/bootstrap.min.css": "assets/vendor/bootstrap.min.css",
  "node_modules/bootstrap/dist/js/bootstrap.bundle.min.js": "assets/vendor/bootstrap.bundle.min.js",
  // Colors for the code blocks marked up by the syntax highlighting plugin.
  "node_modules/prismjs/themes/prism.min.css": "assets/vendor/prism.min.css",
});
```

[china-archive-guides](https://github.com/PULdischo/china-archive-guides/blob/main/site/eleventy.config.js) does the same for the MapLibre map library, so the site works where some CDNs are blocked. Updating the library is then just `npm update`, and the version is recorded in `package-lock.json`.

## Plugins

Plugins add features. Some ship with Eleventy and others are separate npm packages. Here are the ones this site uses:

```js
import { HtmlBasePlugin, I18nPlugin } from "@11ty/eleventy"; // built in
import navigationPlugin from "@11ty/eleventy-navigation";   // npm install -D @11ty/eleventy-navigation
import syntaxHighlight from "@11ty/eleventy-plugin-syntaxhighlight"; // npm install -D @11ty/eleventy-plugin-syntaxhighlight

export default function (eleventyConfig) {
  eleventyConfig.addPlugin(HtmlBasePlugin);
  eleventyConfig.addPlugin(I18nPlugin, { defaultLanguage: "en", errorMode: "never" });
  eleventyConfig.addPlugin(navigationPlugin);
  eleventyConfig.addPlugin(syntaxHighlight);
}
```

| Plugin | What it does |
|---|---|
| [HTML base](https://www.11ty.dev/docs/plugins/html-base/) | Adds `pathPrefix` to every root-relative URL (`href="/assets/style.css"`) in your HTML. You write normal links and they work on GitHub Pages. It replaces the old `\| url` filter. |
| [i18n](https://www.11ty.dev/docs/plugins/i18n/) | Adds `page.lang` and the `locale_url` and `locale_links` filters for [multilingual sites](/en/multilingual-sites/). |
| [Navigation](https://www.11ty.dev/docs/plugins/navigation/) | Builds menus from `eleventyNavigation` front matter (`key`, `order`, `parent`). This site's navbar uses it. |
| [Syntax highlighting](https://www.11ty.dev/docs/plugins/syntaxhighlight/) | Marks up code blocks in Markdown so a [Prism](https://prismjs.com/) theme can color them. The plugin doesn't include the colors: copy a theme CSS file, as above, and link it in your layout. |

The full list is on the [plugins page](https://www.11ty.dev/docs/plugins/).

## Filters

A filter transforms a value in a template: `{{ value | filterName }}`. Here are two small filters from [china-archive-guides](https://github.com/PULdischo/china-archive-guides/blob/main/site/eleventy.config.js):

```js
// {{ 12345 | num }} → "12,345"
eleventyConfig.addFilter("num", (n) => (n == null ? "" : Number(n).toLocaleString("en-US")));

// {{ someObject | json }} → the object as a JSON string, e.g. to hand data to a script
eleventyConfig.addFilter("json", (v) => JSON.stringify(v));
```

## Collections

Tags create collections automatically (see [How 11ty works](/en/how-11ty-works/)). Use `addCollection` when you need a different set of pages or a different order:

```js
// All pages in src/recipes/, sorted by title instead of date
eleventyConfig.addCollection("recipesByTitle", (collectionApi) =>
  collectionApi
    .getFilteredByGlob("src/recipes/**/*.md")
    .sort((a, b) => a.data.title.localeCompare(b.data.title))
);
```

Use it in a template as `collections.recipesByTitle`. `collectionApi` also has `getAll()` and `getFilteredByTag("recipes")`.

This site makes one collection per language so the English navbar lists only English pages:

```js
for (const lang of ["en", "es"]) {
  eleventyConfig.addCollection(lang, (api) => api.getFilteredByGlob(`src/${lang}/**/*`));
}
```

A collection doesn't have to contain pages. [mapping-eastern-europe](https://github.com/PULdischo/mapping-eastern-europe/blob/main/.eleventy.js) builds a GeoJSON `FeatureCollection` from its items for the map, and a list of contributors sorted by last name. See [Mapping](/en/mapping/).

## Global data from the config

`addGlobalData` makes a value available to every template. This site uses it to give every page a default layout, which any page can still override in its front matter:

```js
eleventyConfig.addGlobalData("layout", "default.njk");
```

## Transforms

A transform changes each output file after it is rendered. china-archive-guides uses one to make every external link open in a new tab with a visible label for screen readers. Keep transforms simple: they run on every page.

```js
eleventyConfig.addTransform("example", function (content) {
  if (!(this.page.outputPath || "").endsWith(".html")) return content; // HTML only
  return content; // ...modify and return the HTML
});
```

## Run code after each build: Pagefind

Eleventy fires events you can hook into. `eleventy.after` runs when a build finishes, including every rebuild while `npm run serve` is running. This makes it a good place to build the [Pagefind](/en/search/) search index, so search also works on the dev server:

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

This uses Pagefind's Node API, which comes with the `pagefind` package (`npm install --save-dev pagefind`). `directories.output` is the output folder, normally `./_site/`, so the index lands in `_site/pagefind/`.

Choose **one** way to run Pagefind. If you use this event, remove the `postbuild` script from package.json described on the [Search](/en/search/) page, or the index is built twice. The `postbuild` script is simpler, but it only runs on `npm run build`, so search on the dev server shows results from your last full build, or nothing at all.

In Eleventy v4 the same event is also called `buildawesome.after`. Both names work.

## Ignoring files

List files and folders Eleventy should skip in `.eleventyignore`, one per line, using the same syntax as `.gitignore`:

```
README.md
notes/
drafts/**
```

Eleventy also skips everything in `.gitignore`, such as `node_modules`.

## Migrating from `.eleventy.js` (Eleventy 1 or 2)

Many older projects, including earlier versions of this site, use a CommonJS `.eleventy.js`. To move them to the current version:

1. Use Node 26 (v4 needs 22.15 or newer), then `npm install -D --save-exact @11ty/eleventy@canary`. To stay on the stable release instead, use `npm install -D @11ty/eleventy@3`.
2. Run `npm pkg set type=module` and rename `.eleventy.js` to `eleventy.config.js`.
3. Change `module.exports = function (eleventyConfig) {…}` to `export default function (eleventyConfig) {…}`.
4. Change `const x = require("x")` to `import x from "x"`. For example, `const { EleventyI18nPlugin } = require("@11ty/eleventy")` becomes `import { I18nPlugin } from "@11ty/eleventy"`.
5. Move the `return { dir: … }` object to `export const config = { dir: … }`.
6. Remove the `| url` filter from templates (`href="{{ '/x/' | url }}"` becomes `href="/x/"`) and add `HtmlBasePlugin`.
7. Any `_data/*.js` files also need `export default` instead of `module.exports`.
8. Replace the `slug` filter with `slugify`. v4 removed `slug`, and using it now stops the build with an error. The two produce slightly different results for some titles, so check that your URLs didn't change.

Eleventy also has an [upgrade helper plugin](https://www.11ty.dev/docs/plugins/upgrade-help/) that warns about breaking changes during a build. If your project is already on v3, [Eleventy v4](/en/v4/) lists what changes in v4.

## Further reading

- [Configuration](https://www.11ty.dev/docs/config/) in the official docs
- [Passthrough file copy](https://www.11ty.dev/docs/copy/)
- [Filters](https://www.11ty.dev/docs/filters/)
