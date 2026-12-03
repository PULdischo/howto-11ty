---
title: Google Sheets
description: "Use a published Google Sheet as a lightweight CMS: one tab or the whole workbook becomes pages."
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

This page has two recipes. **Steps 1–5** turn one tab into pages you design yourself. [Publish the whole spreadsheet automatically](#whole-spreadsheet) builds pages for every tab and every column with no template work.

## 1. Set up the sheet

- **Row 1 holds the field names.** They become the keys you use in templates. Short lowercase names (`title`, `creator`, `year`) are easiest, but readable headers work too: the code in step 3 turns "PUL Point of Contact" into `pul_point_of_contact`.
- **One row per record.** No merged cells, no blank rows in the middle, no notes below the table.
- **An `id` column** with a short, unique, permanent value for each row (`voronet-church`). It becomes the page URL, so don't change it once the page is public.
- **A `published` column** with `yes` or `no` (optional, but recommended). Only `yes` rows are built, so people can draft in the sheet safely. If the sheet has no `published` column, every row is built.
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

Two forms of the link work (checked December 2026):

- `…/pub?output=csv`: what you get when you publish the **Entire document** as CSV. It returns the first tab.
- `…/pub?gid=0&single=true&output=csv`: one specific tab. `gid` is the tab's number, shown in the sheet's address bar.

Google redirects the link to a `googleusercontent.com` address. Eleventy Fetch follows the redirect, so there's nothing to configure. Google doesn't formally document this URL format, so if a build suddenly gets a web page instead of CSV, copy the link again from the publish dialog.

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

// Turn headers like "PUL Point of Contact" into keys like "pul_point_of_contact".
const toKey = (header) =>
  header.trim().toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_|_$/g, "");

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
    columns: (headers) => headers.map(toKey), // header row → field names
    skip_empty_lines: true,
    trim: true,              // remove stray spaces around values
  });

  return rows
    .filter((row) => (row.published ?? "yes").toLowerCase() === "yes")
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
- **Headers become keys.** `toKey` lowercases each header and replaces spaces and punctuation with `_`, so every column can be used as `item.some_name` in templates.
- **The `published` filter.** Rows marked anything other than `yes` are skipped. A sheet without a `published` column builds every row.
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

Use `slugify`, not the old `slug` filter, which was removed in [Eleventy v4](/en/v4/). No `id` column? Use any column whose values are unique and won't change, such as `item.title | slugify`. Two rows with the same URL stop the build with an error.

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

<h2 id="whole-spreadsheet">Publish the whole spreadsheet automatically</h2>

Steps 1–5 give you pages you design, from one tab. Sometimes you just want the site to show **whatever is in the spreadsheet**: every tab, every column, including ones curators add next month. This variant does that with one data file and two templates that never need editing.

What you get:
- **One page per tab**, with a table of all its columns, at `/tab-name/`.
- **One page per row**, listing every filled-in field with its header as the label, at `/tab-name/row-title/`.
- **Tabs can have different columns.** Each tab uses its own header row.

Conventions for the people editing the sheet:
- **Row 1 of each tab holds the headers.** Write them however you like ("Date acquired", "PUL Point of Contact"); they're shown as labels.
- **The first column names each row.** It becomes the page URL and title. If a tab has an `id` column, the URL comes from it and the title from the first other column.
- **Start a tab or column name with `_`** (`_notes`, `_internal contact`) to leave it off the site.
- **A `published` column** (optional) works as in step 1: only `yes` rows appear.
- Blank rows are skipped. Two rows with the same name get separate URLs (`ana-perez`, `ana-perez-2`).

`_` only keeps content off your **site**. The published file still contains it, so anyone with the link can read it. Keep private data out of a published spreadsheet entirely.

### Publish the whole spreadsheet as Excel

CSV only holds one tab, so publish the workbook as an Excel file instead: **File → Share → Publish to web**, choose **Entire document** and **Microsoft Excel (.xlsx)**, then copy the link. It ends in `pub?output=xlsx`. Google adds new tabs to this file automatically, as long as "Automatically republish when changes are made" is on.

### The data file

Install [Eleventy Fetch](https://www.11ty.dev/docs/plugins/fetch/) and [read-excel-file](https://www.npmjs.com/package/read-excel-file), which reads every tab of an `.xlsx` file:

```bash
npm install -D @11ty/eleventy-fetch read-excel-file
```

`src/_data/workbook.js`:

```js
import Fetch from "@11ty/eleventy-fetch";
import readExcelFile from "read-excel-file/node";
import { readFile } from "node:fs/promises";

// "Publish to web" link for the WHOLE spreadsheet, as Microsoft Excel (.xlsx).
// Set WORKBOOK_URL to override it.
const WORKBOOK_URL = process.env.WORKBOOK_URL ||
  "https://docs.google.com/spreadsheets/d/e/YOUR-SHEET-ID/pub?output=xlsx";

// A copy of the spreadsheet committed to the repo, used if Google can't be reached.
const FALLBACK = new URL("../../data/workbook.xlsx", import.meta.url);

// "Primary Audience" → "primary-audience" (for URLs)
const slugify = (text) =>
  String(text).normalize("NFKD").replace(/[̀-ͯ]/g, "")
    .toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

// Turn a cell value into text for display.
function show(value) {
  if (value == null) return "";
  if (value instanceof Date) return value.toISOString().slice(0, 10); // 2026-12-01
  return String(value).trim();
}

async function getWorkbook() {
  try {
    // Downloads at most once a day; later builds reuse the copy in .cache/
    return await Fetch(WORKBOOK_URL, { duration: "1d", type: "buffer" });
  } catch (error) {
    console.warn(`[workbook] Could not fetch the spreadsheet (${error.message}). Using data/workbook.xlsx instead.`);
    return readFile(FALLBACK);
  }
}

export default async function () {
  const sheets = await readExcelFile(await getWorkbook());
  const tabs = [];
  const records = [];

  for (const { sheet, data } of sheets) {
    if (sheet.startsWith("_")) continue; // tabs named "_notes" etc. stay off the site
    const [header = [], ...rows] = data;

    const columns = header.map((label, index) => {
      const text = show(label) || `Column ${index + 1}`;
      return { index, label: text, hidden: text.startsWith("_") || /^published$/i.test(text) };
    });
    const visible = columns.filter((column) => !column.hidden);
    const published = columns.find((column) => /^published$/i.test(column.label));
    // URLs come from an "id" column if there is one, otherwise from the first column.
    // The page title is the first column that isn't "id".
    const explicitId = columns.find((column) => /^id$/i.test(column.label));
    const idColumn = explicitId ?? visible[0];
    const titleColumn = visible.find((column) => column !== explicitId) ?? visible[0];

    const tab = { name: sheet, slug: slugify(sheet), columns: visible.map((c) => c.label), records: [] };
    const usedSlugs = new Set();

    for (const row of rows) {
      if (row.every((cell) => show(cell) === "")) continue;                       // blank row
      if (published && show(row[published.index]).toLowerCase() !== "yes") continue; // not published

      let slug = slugify(show(row[idColumn?.index])) || "row";
      for (let n = 2; usedSlugs.has(slug); n++) slug = `${slugify(show(row[idColumn.index])) || "row"}-${n}`;
      usedSlugs.add(slug);

      const record = {
        tab: sheet,
        tabSlug: tab.slug,
        slug,
        title: show(row[titleColumn?.index]) || slug,
        fields: visible.map((column) => {
          const value = show(row[column.index]);
          return { label: column.label, value, isLink: /^https?:\/\/\S+$/.test(value) };
        }),
      };
      tab.records.push(record);
      records.push(record);
    }
    tabs.push(tab);
  }

  return { tabs, records };
}
```

How it works:
- `readExcelFile` returns every tab as `{ sheet, data }`, where `data` is a list of rows. Numbers arrive as numbers and date cells as dates. `show()` formats dates as `2026-12-01`.
- The file returns `workbook.tabs` (each with its column labels and records) and `workbook.records` (every row from every tab). The two templates below paginate over these.
- Caching and the fallback work as in step 3 above. Keep a recent copy as `data/workbook.xlsx` (**File → Download → Microsoft Excel**).

### The templates

`src/tabs.njk` makes one page per tab:

```njk
---
pagination:
  data: workbook.tabs
  size: 1
  alias: tab
permalink: "{{ tab.slug }}/"
---
<h1>{{ tab.name }}</h1>
<p>{{ tab.records.length }} records</p>
<table>
  <thead>
    <tr>{% for label in tab.columns %}<th>{{ label }}</th>{% endfor %}</tr>
  </thead>
  <tbody>
    {% for record in tab.records %}
    <tr>
      {% for field in record.fields %}
      <td>{% if loop.first %}<a href="/{{ tab.slug }}/{{ record.slug }}/">{{ field.value }}</a>{% elif field.isLink %}<a href="{{ field.value }}">{{ field.value }}</a>{% else %}{{ field.value }}{% endif %}</td>
      {% endfor %}
    </tr>
    {% endfor %}
  </tbody>
</table>
```

`src/records.njk` makes one page per row. Empty fields are left out, and web addresses become links:

```njk
---
pagination:
  data: workbook.records
  size: 1
  alias: record
permalink: "{{ record.tabSlug }}/{{ record.slug }}/"
---
<p><a href="/{{ record.tabSlug }}/">{{ record.tab }}</a></p>
<h1>{{ record.title }}</h1>
<dl>
  {% for field in record.fields %}{% if field.value %}
  <dt>{{ field.label }}</dt>
  <dd>{% if field.isLink %}<a href="{{ field.value }}">{{ field.value }}</a>{% else %}{{ field.value }}{% endif %}</dd>
  {% endif %}{% endfor %}
</dl>
```

A home page that lists the tabs, `src/index.njk`:

```njk
---
permalink: /
---
<h1>All tabs</h1>
<ul>
  {% for tab in workbook.tabs %}
  <li><a href="/{{ tab.slug }}/">{{ tab.name }}</a> ({{ tab.records.length }})</li>
  {% endfor %}
</ul>
```

Add your layout (`layout: default.njk`, or whatever your site uses) to each template's front matter. Rebuilding on a schedule works exactly as in step 5 above.

**Tested** (December 2026, Eleventy 4.0.0-alpha.12, read-excel-file 9.3.20) with a six-tab spreadsheet published from Google Sheets, and offline with a workbook containing different columns per tab, a `_` tab and column, a `published` column, dates, blank rows and duplicate names.

### Going from automatic to designed

Start automatic, then design pages for the tabs that deserve it. A custom template can loop over the records of a single tab and lay them out however you like:

```njk
{% for record in workbook.records %}{% if record.tabSlug == "objects" %}
  ...
{% endif %}{% endfor %}
```

When a tab needs real design, switch that tab to the CSV recipe in steps 1–5 and keep the automatic pages for the rest.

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
