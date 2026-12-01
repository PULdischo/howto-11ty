---
title: Google Sheets
eleventyNavigation:
  key: Google Sheets
  order: 7
templateEngineOverride: md
---

Many curators already keep their records in a spreadsheet. With this recipe the spreadsheet *is* the CMS: people edit a Google Sheet, and Eleventy turns each row into a page at build time. Nobody has to learn Git, Markdown or a new editor.

## When it fits, and when it doesn't

**Good fit:** tabular records with the same fields every time, such as exhibit items, people, events, places, a bibliography or a project list. Also good when several people already maintain the data together in Sheets.

**Poor fit:**
- Long formatted text, images, or pages that each look different. Use [Sveltia CMS](/en/cms/) for those.
- Anything private. A published sheet is public: anyone with the link can read every cell, including tabs and columns your site never shows.
- Changes that need review before they go live. See [Option B](#option-b), which commits the CSV to the repo instead.

The two approaches combine well: Sveltia for the narrative pages, a sheet for the records.

## 1. Set up the sheet

- **Row 1 holds the field names.** Use short lowercase names without spaces (`title`, `creator`, `year`). They become the keys you use in templates.
- **One row per record.** No merged cells, no blank rows in the middle, no notes below the table.
- **An `id` column** with a short, unique, permanent value for each row (`voronet-church`). It becomes the page URL, so don't change it once the page is public.
- **A `published` column** with `yes` or `no`. Only `yes` rows are built, so people can draft in the sheet safely.
- **Lists in one cell** separated by semicolons: `frescoes; monasteries`.
- Optional `latitude` and `longitude` columns, if you want a [map](/en/mapping/).

| id | title | creator | year | latitude | longitude | subjects | description | published |
|---|---|---|---|---|---|---|---|---|
| voronet-church | Voroneț Monastery Church | Stephen the Great | 1488 | 47.5172 | 25.8656 | frescoes; monasteries | Painted church… | yes |
| sucevita | Sucevița Monastery | Movilă family | 1585 | 47.7781 | 25.7117 | frescoes; fortifications | Fortified monastery… | yes |

## 2. Publish the sheet as CSV

In Google Sheets, open the file and choose **File → Share → Publish to web**. Pick the tab that holds your records (not "Entire document") and the **Comma-separated values (.csv)** format. Check that **Automatically republish when changes are made** is on, then click **Publish** and copy the link. ([Google's help page](https://support.google.com/docs/answer/183965))

The link looks like this:

```text
https://docs.google.com/spreadsheets/d/e/2PACX-…/pub?gid=0&single=true&output=csv
```

Open it in your browser. You should get a CSV download.

A few things to know:
- After an edit, the published CSV can take a few minutes to update.
- Work and school accounts can have publishing turned off by an administrator. If "Publish to web" is missing or greyed out on your Princeton account, ask IT, or use a sheet owned by an account that can publish.
- To take the data offline, use **Publish to web → Published content & settings → Stop publishing**.

(Google doesn't document the URL format itself. The `output=csv` pattern above is what the publish dialog produces today, but it isn't guaranteed to stay the same.)

## 3. Load the sheet as Eleventy data

Install two packages: [Eleventy Fetch](https://www.11ty.dev/docs/plugins/fetch/), which downloads and caches the sheet, and [csv-parse](https://csv.js.org/parse/), which turns the CSV into objects.

```bash
npm install -D @11ty/eleventy-fetch csv-parse
```

Create `src/_data/items.js`. Because the file is called `items.js`, every template can use the data as `items`.

```js
import Fetch from "@11ty/eleventy-fetch";
import { parse } from "csv-parse/sync";
import { readFile } from "node:fs/promises";

// The sheet's "Publish to web" CSV link. Set SHEET_CSV_URL to override it.
const SHEET_URL = process.env.SHEET_CSV_URL ||
  "https://docs.google.com/spreadsheets/d/e/YOUR-SHEET-ID/pub?gid=0&single=true&output=csv";

// A copy of the sheet committed to the repo, used if Google can't be reached.
const FALLBACK = new URL("../../data/items.csv", import.meta.url);

async function getCsv() {
  try {
    // Downloads at most once a day; later builds reuse the copy in .cache/
    return await Fetch(SHEET_URL, { duration: "1d", type: "text" });
  } catch (error) {
    console.warn(`[items] Could not fetch the sheet (${error.message}). Using data/items.csv instead.`);
    return readFile(FALLBACK, "utf8");
  }
}

export default async function () {
  const rows = parse(await getCsv(), {
    columns: true,           // use the header row as field names
    skip_empty_lines: true,
    trim: true,              // remove stray spaces around values
  });

  return rows
    .filter((row) => row.published.toLowerCase() === "yes")
    .map((row) => ({
      ...row,
      year: row.year ? Number(row.year) : null,
      latitude: row.latitude ? Number(row.latitude) : null,
      longitude: row.longitude ? Number(row.longitude) : null,
      subjects: row.subjects ? row.subjects.split(";").map((s) => s.trim()) : [],
    }));
}
```

What each part does:
- **Every CSV value is text.** The `map` turns numbers into numbers and the semicolon lists into arrays, so you can sort by year or loop over subjects.
- **Caching.** Eleventy Fetch saves the download in a `.cache/` folder and reuses it for a day (`duration: "1d"`), so `npm run serve` doesn't hit Google on every save. Add `.cache` to `.gitignore`. To see a change from the sheet immediately, delete `.cache/` and rebuild.
- **If Google can't be reached, the build still works.** Eleventy Fetch uses the last cached copy if there is one, even an expired one. If there's no cache at all, the `catch` reads `data/items.csv`, a copy of the sheet kept in the repo. Refresh that copy now and then with **File → Download → Comma-separated values**.

## 4. One page per row, plus a list

Create `src/items.njk`. [Pagination](https://www.11ty.dev/docs/pages-from-data/) with `size: 1` makes one page per record:

```njk
---
pagination:
  data: items
  size: 1
  alias: item
permalink: "items/{{ item.id | slugify }}/"
---
<h1>{{ item.title }}</h1>
<p>{{ item.creator }}{% if item.year %}, {{ item.year }}{% endif %}</p>
<p>{{ item.description }}</p>
{% if item.subjects.length %}
<ul>
  {% for subject in item.subjects %}<li>{{ subject }}</li>{% endfor %}
</ul>
{% endif %}
```

Use `slugify`, not the old `slug` filter, which was removed in [Eleventy v4](/en/v4/).

Then add a list page, for example `src/items/index.njk`:

```njk
---
title: Items
---
<table class="table">
  <thead><tr><th>Title</th><th>Creator</th><th>Year</th></tr></thead>
  <tbody>
  {%- for item in items | sort(false, false, "title") %}
    <tr>
      <td><a href="/items/{{ item.id | slugify }}/">{{ item.title }}</a></td>
      <td>{{ item.creator }}</td>
      <td>{{ item.year }}</td>
    </tr>
  {%- endfor %}
  </tbody>
</table>
```

## 5. Rebuild when the sheet changes

The site only changes when it is rebuilt. With the [GitHub Actions workflow](/en/deployment/) this site uses, add a schedule (a nightly rebuild) and keep `workflow_dispatch` (a **Run workflow** button on the repo's **Actions** tab, for when someone wants a change live right away):

```yaml
on:
  push:
    branches: [main]
  workflow_dispatch:          # "Run workflow" button in the Actions tab
  schedule:
    - cron: "0 6 * * *"       # every day at 06:00 UTC
```

Then keep `.cache` between runs by adding a step before `npm run build`:

```yaml
      - uses: actions/cache@v6
        with:
          path: .cache
          key: eleventy-fetch-${{ github.run_id }}
          restore-keys: eleventy-fetch-
```

Each run restores the most recent cache and saves a new one, so a nightly build always has yesterday's copy to fall back on if Google is down.

Two GitHub details:
- Scheduled workflows run only on the default branch.
- In public repos, GitHub turns schedules off after 60 days with no repository activity. It sends an email first, and you can turn the schedule back on from the Actions tab.

If editors want a button inside the sheet itself, a small Google Apps Script can call GitHub's API to start the workflow. That needs a GitHub token stored in the script, so set it up with care. It's beyond this recipe.

<h2 id="option-b">Option B: commit the CSV to the repo</h2>

If every change should be reviewed before it goes live, skip the live link. Someone downloads the sheet as CSV and commits it, or opens a pull request with it. Eleventy can then read CSV files in `_data` directly:

```js
// eleventy.config.js
import { parse } from "csv-parse/sync";

export default function (eleventyConfig) {
  // Any .csv file in _data becomes an array of rows (header row = field names).
  eleventyConfig.addDataExtension("csv", (contents) =>
    parse(contents, { columns: true, skip_empty_lines: true, trim: true }),
  );
}
```

`src/_data/items.csv` is now available as `items`, with no fetching or caching. Values are still text, so filter the `published` column and convert numbers in your templates, or in a JavaScript data file. Git history shows exactly what changed in each update.

## Going further

- **Map:** with `latitude` and `longitude` columns, build a GeoJSON file from `items` and draw it with Leaflet. See [Mapping](/en/mapping/).
- **Search filters:** add `data-pagefind-filter` attributes to the item template (for example `<span data-pagefind-filter="subject">{{ subject }}</span>`) so people can narrow search results by subject or year. See [Search](/en/search/).
- **Several tabs:** publish each tab separately (each has its own `gid`) and create one data file per tab, for example `people.js` and `places.js`.
