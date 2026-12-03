---
title: Data
description: "Read JSON, YAML and JavaScript data files, and make one page per record with pagination."
eleventyNavigation:
  key: Data
  order: 4
templateEngineOverride: md
---

Most of our projects are really data projects: a spreadsheet of items, a catalog export, records from an API. Eleventy can read data from files, make it available to every template, and even create one page per record. This page covers the common recipes.

## Global data: the `_data` folder

Any file in `_data` (inside your input folder, so `src/_data/` on this site) becomes a variable available in **every** template. The file name becomes the variable name.

| File | Available in templates as |
|---|---|
| `_data/site.json` | `site` |
| `_data/people.yaml` | `people` (needs one line of config, below) |
| `_data/guides.js` | `guides` (whatever the file exports) |
| `_data/users/staff.json` | `users.staff` (folders add nesting) |

### JSON

**src/_data/site.json**
```json
{
  "title": "Mapping Eastern Europe",
  "url": "https://example.princeton.edu"
}
```

```html
<title>{{ site.title }}</title>
```

### YAML

YAML is easier than JSON to edit by hand (no quotes or commas to forget). Eleventy needs to be told how to read it. The [ACH 2026 site](https://github.com/achorg/ach2026-website) does this for its people and navigation files.

```bash
npm install js-yaml
```

**eleventy.config.js**
```js
import yaml from "js-yaml";

export default function (eleventyConfig) {
  eleventyConfig.addDataExtension("yaml,yml", (contents) => yaml.load(contents));
}
```

### JavaScript data files

A `.js` file in `_data` can compute or fetch its data. Whatever it exports (default export) becomes the variable. It can be `async`, which is handy for pulling records from an API at build time:

**src/_data/collection.js**
```js
// Fetch item metadata from an API when the site builds.
export default async function () {
  const response = await fetch("https://example.org/api/items.json");
  if (!response.ok) throw new Error(`API returned ${response.status}`);
  return response.json();
}
```

Node has `fetch` built in. The API is called on **every** build, so for slow or rate-limited APIs, save a copy of the data to a file instead, or use the official [Fetch plugin](https://www.11ty.dev/docs/plugins/fetch/), which caches responses.

### Large data: reading a file line by line

Very large datasets can be too big to load as one JSON file. The [China Archive Guides site](https://github.com/PULdischo/china-archive-guides/blob/main/site/src/_data/guides.js) stores one record per line (JSON Lines) and reads it as a stream:

```js
import { createReadStream } from "node:fs";
import { createInterface } from "node:readline";

const path = new URL("../../../data/export/site/guides.jsonl", import.meta.url);

let cache;
export default async function () {
  if (!cache) {
    cache = [];
    for await (const line of createInterface({ input: createReadStream(path), crlfDelay: Infinity })) {
      if (line.trim()) cache.push(JSON.parse(line));
    }
  }
  return cache;
}
```

## Data for one folder or one page

You don't always want data everywhere. A JSON file with the **same name as its folder** applies to every page in that folder (and subfolders):

```
src/
  recipes/
    recipes.json      ← applies to everything in recipes/
    cakes/chocolate.md
    pasta/tortellini.md
```

**src/recipes/recipes.json**
```json
{
  "layout": "recipe.njk",
  "tags": ["recipes"]
}
```

This site uses the same trick for languages: [`src/en/en.json`](https://github.com/PULdischo/howto-11ty/blob/main/src/en/en.json) contains `{ "lang": "en" }`. You can also name the file `recipes.11tydata.json` or `recipes.11tydata.js` (to compute values). A file next to a single page, such as `chocolate.11tydata.json`, applies to that page only.

When the same key is set in several places, the most specific wins. Front matter beats folder data, and folder data beats `_data`. The full order is in the [data cascade docs](https://www.11ty.dev/docs/data-cascade/).

## Using data in templates

Loop over an array with Nunjucks:

```html
<ul>
{% for person in people %}
  <li>{{ person.name }}, {{ person.affiliation }}</li>
{% endfor %}
</ul>
```

Data can also be used in Markdown pages, since Markdown files are run through a template engine first (Liquid by default).

## Global data is read-only in v4

In v4, objects from `_data` are **frozen**: a filter, shortcode or collection can read them but not change them. Code that adds or changes a property stops the build with an error like this:

```
TypeError: Cannot add property century, object is not extensible
```

So instead of changing a record, build a new one:

```js
// src/_data/places.json is { "voronet": { "title": "Voroneț", "year": 1488 }, ... }

// Breaks in v4: changes the shared data object
eleventyConfig.addFilter("withCentury", (place) => {
  place.century = Math.ceil(place.year / 100);
  return place;
});

// Works: returns a copy with the extra field
eleventyConfig.addFilter("withCentury", (place) => ({
  ...place,
  century: Math.ceil(place.year / 100),
}));
```

Freezing stops one template from quietly changing what another template sees, and it makes large data sets faster to build. Projects upgrading from v3 can turn it off with `eleventyConfig.setFreezeGlobalData(false)` while they fix their code. See [Eleventy v4](/en/v4/).

## One page per record (pagination)

To make a page for every item in a data file, use `pagination` with `size: 1`. Given **src/_data/possums.json**:

```json
[
  { "name": "Fluffy", "age": 2 },
  { "name": "Bandit", "age": 5 }
]
```

**src/possums.njk**
```html
---
pagination:
  data: possums
  size: 1
  alias: possum
permalink: "possums/{{ possum.name | slugify }}/"
---
<h1>{{ possum.name }}</h1>
<p>{{ possum.name }} is {{ possum.age }} years old.</p>
```

This writes `/possums/fluffy/` and `/possums/bandit/`. `alias` gives each record a friendly name, and `slugify` turns any text into a safe URL. China Archive Guides builds a page for every guide this way. More options are in the [pages from data docs](https://www.11ty.dev/docs/pages-from-data/).

## Writing data out as JSON

Sometimes the browser needs the data: for a map, a filterable table or a timeline. A template can output JSON instead of HTML. First add a `json` filter:

**eleventy.config.js**
```js
export default function (eleventyConfig) {
  eleventyConfig.addFilter("json", (value) => JSON.stringify(value));
}
```

(Nunjucks also has a built-in `dump` filter that does the same thing.)

Then make a template whose `permalink` ends in `.json`. To output a data file as-is:

**src/people.json.njk**
```html
---
permalink: /people.json
eleventyExcludeFromCollections: true
---
{{ people | json | safe }}
```

`eleventyExcludeFromCollections: true` keeps the JSON file itself out of your page lists.

A collection holds whole page objects, which are too big (and too circular) to turn into JSON directly. Pick the fields you want in a small JavaScript collection in your config:

**eleventy.config.js**
```js
eleventyConfig.addCollection("itemsData", (collectionApi) =>
  collectionApi.getFilteredByTag("items").map((item) => ({
    title: item.data.title,
    year: item.data.year,
    url: item.url,
  }))
);
```

**src/items.json.njk**
```html
---
permalink: /items.json
eleventyExcludeFromCollections: true
---
{{ collections.itemsData | json | safe }}
```

[Mapping Eastern Europe](https://github.com/PULdischo/mapping-eastern-europe/blob/main/.eleventy.js) uses this approach to build a GeoJSON `FeatureCollection` of every item with coordinates. The [Mapping](/en/mapping/) page walks through a cleaner version of that pattern.
