---
title: How 11ty Works
description: "How Eleventy turns input files, layouts, front matter and data into a website."
eleventyNavigation:
  key: How 11ty Works
  order: 2
templateEngineOverride: md
---

Eleventy reads the files in your **input** folder and writes a website to an **output** folder (`_site` by default). The folder structure of your project becomes the URL structure of your site.

## From files to pages

Every Markdown, HTML or Nunjucks file in the input folder becomes a page. Nested folders become nested URLs:

| Input file | Output file | URL |
|---|---|---|
| `src/index.md` | `_site/index.html` | `/` |
| `src/about.md` | `_site/about/index.html` | `/about/` |
| `src/recipes/cakes/chocolate.md` | `_site/recipes/cakes/chocolate/index.html` | `/recipes/cakes/chocolate/` |
| `src/news/news.md` | `_site/news/news/index.html` | `/news/news/` |

Two v4 details to know about:

- **A file named like its folder keeps its own URL.** In v3, `src/news/news.md` was published at `/news/`. In v4 it is published at `/news/news/`. To get `/news/`, name the file `index.md`. (A project upgrading from v3 can restore the old behavior with `eleventyConfig.setPermalinkCollapseMatchingFolder(true)`.)
- **File names are case-sensitive on every operating system.** `About.md` and `about.md` are different files, and a layout called `Default.njk` won't be found as `default.njk`, even on a Mac or Windows laptop. This matches how the web server will behave once you deploy.

The examples on this site keep content in a `src/` folder so it is separate from config files and `node_modules`. You set that up in the [config file](/en/configuration/). Without it, Eleventy treats the whole project folder as the input.

For example, this Markdown:

```markdown
# I am markdown
```

becomes this HTML:

```html
<h1>I am markdown</h1>
```

To keep Eleventy from processing a file, list it in an `.eleventyignore` file. To copy files as they are (images, CSS, PDFs), use [passthrough copy](/en/configuration/).

## Layouts

Layouts keep content separate from design: you write the page wrapper once and every page reuses it. Eleventy looks for layouts in the `_includes` folder inside your input folder (`src/_includes/`).

Here is a minimal layout in [Nunjucks](https://mozilla.github.io/nunjucks/). Eleventy also supports [Liquid](https://liquidjs.com/) and plain HTML.

**src/_includes/default.njk**

```html
<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8">
    <title>{{ title }}</title>
  </head>
  <body>
    {{ content | safe }}
  </body>
</html>
```

`{{ content | safe }}` is where the page's content goes. The `safe` filter tells Nunjucks not to escape the HTML.

## Front matter

Front matter is a block of YAML at the top of a file, between `---` lines. It holds data about the page, such as its title, author, tags or layout.

**src/index.md**

```markdown
---
title: My page
layout: default.njk
---

# I am markdown
```

`layout: default.njk` tells Eleventy to wrap the page in `src/_includes/default.njk`. `title` fills the `{{ title }}` placeholder. The output is:

```html
<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8">
    <title>My page</title>
  </head>
  <body>
    <h1>I am markdown</h1>
  </body>
</html>
```

## Directory data files

Rather than repeating the same front matter in every file, put a JSON file in the folder with the **same name as the folder**. Its data applies to every page in that folder and its subfolders:

```
src/
  recipes/
    recipes.json        ← applies to everything in recipes/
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

Every recipe now uses the default layout and is tagged `recipes`. This site does the same thing with `src/en/en.json` and `src/es/es.json`, which set the language for each folder (see [Multilingual sites](/en/multilingual-sites/)).

## The data cascade

A page can get data from several places. When two sources set the same key, the more specific one wins. From highest to lowest priority:

1. Computed data (`eleventyComputed`)
2. The page's own front matter
3. Template data files (`chocolate.11tydata.json`, next to the page)
4. Directory data files (`recipes.json`), then parent folders
5. Front matter in layouts
6. Global data added in the config (`addGlobalData`)
7. Global data files in `src/_data/`

So a page can override its folder's layout simply by setting `layout:` in its own front matter. Tags and other arrays are merged rather than replaced. See [Data](/en/data/) for global data files, and the docs on [the data cascade](https://www.11ty.dev/docs/data-cascade/).

## Collections and tags

Pages that share a tag form a **collection**. Because of `recipes.json` above, all the recipes are in `collections.recipes`:

```html
<ul>
{% for recipe in collections.recipes %}
  <li><a href="{{ recipe.url }}">{{ recipe.data.title }}</a></li>
{% endfor %}
</ul>
```

Each item has `url`, `date`, `inputPath` and `data`, where `data` holds everything from the cascade (so the title is `recipe.data.title`). See the [collection item data structure](https://www.11ty.dev/docs/collections/#collection-item-data-structure).

- `collections.all` holds every page on the site, whether or not it has tags.
- To leave a page out of all collections, add `eleventyExcludeFromCollections: true` to its front matter.
- Collections are sorted by **date**, oldest first, using the file's creation date unless you set `date:` in front matter. Nunjucks's `reverse` filter flips the order: `{% for post in collections.posts | reverse %}`.
- To sort another way, for example by title, define a custom collection in the [config file](/en/configuration/).

## Paginating a collection

A list of 200 items is easier to read across several pages. Pagination splits a collection into pages of a fixed size:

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
  {% if pagination.href.previous %}<a href="{{ pagination.href.previous }}">Previous</a>{% endif %}
  {% if pagination.href.next %}<a href="{{ pagination.href.next }}">Next</a>{% endif %}
</nav>
```

The same feature can create one page per item in a data file. See [Data](/en/data/).

## The `page` variable

Every template can use `page`, which describes the page being rendered:

| Variable | Example |
|---|---|
| `page.url` | `/recipes/cakes/chocolate/` |
| `page.inputPath` | `./src/recipes/cakes/chocolate.md` |
| `page.fileSlug` | `chocolate` |
| `page.date` | the page's date |
| `page.lang` | `en` (added by the i18n plugin) |

Older tutorials sometimes use `page.dir`. It no longer exists in v4; use `page.url` or `page.inputPath` instead. See [Eleventy v4](/en/v4/) for other changes.

A common use is highlighting the current page in a menu: `{% if entry.url == page.url %}`. This site's navbar does exactly that.

## Further reading

- [Eleventy-supplied data](https://www.11ty.dev/docs/data-eleventy-supplied/) (`page` and friends)
- [Collections](https://www.11ty.dev/docs/collections/)
- [Pagination](https://www.11ty.dev/docs/pagination/)
- [Layouts](https://www.11ty.dev/docs/layouts/)
- This site's source: [github.com/PULdischo/howto-11ty](https://github.com/PULdischo/howto-11ty)
