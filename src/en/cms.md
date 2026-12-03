---
title: CMS
description: "Add Sveltia CMS to an Eleventy site so editors can change content in the browser."
eleventyNavigation:
  key: CMS
  order: 6
templateEngineOverride: md
---

How to add [Sveltia CMS](https://sveltiacms.app/) to an Eleventy site, and how editors use it day to day.

## What Sveltia is, and when to use it

A content management system (CMS) gives colleagues a web form for editing pages, so they don't need a text editor or Git. Sveltia is a **Git-based** CMS. It is a single JavaScript file that runs in the browser. When an editor saves, it commits the Markdown file to your GitHub repository, and your normal build (GitHub Actions or Netlify) republishes the site. There is no database or server to look after, and every edit is in the Git history.

**Use it when** people who don't use Git will add or update content: project pages, exhibit items, events, translations. **Skip it when** only developers edit the site, or the content comes from a data pipeline (like [China Archive Guides](https://github.com/PULdischo/china-archive-guides)) rather than people.

Sveltia replaces Netlify CMS (later renamed Decap CMS). It reads the same `config.yml` format. See [Migrating from Netlify or Decap CMS](#migrate) at the end.

Projects that use it: [Mapping Eastern Europe](https://github.com/PULdischo/mapping-eastern-europe/tree/main/admin) and this site ([src/admin/](https://github.com/PULdischo/howto-11ty/tree/main/src/admin)).

## Add Sveltia to an Eleventy site

This checklist works for any project. You need two files and two lines of Eleventy config.

### 1. Find your input folder

Every path in the CMS config is relative to the **repository root**, not to Eleventy's input folder. Check which kind of site you have:

| | Flat site (like Mapping Eastern Europe) | `src/` site (like this one) |
|---|---|---|
| Eleventy input | `.` (the repo root) | `src` |
| Admin files | `admin/` | `src/admin/` |
| Pages | `category/case-studies/*.md` | `src/en/*.md` |
| Images (in the repo) | `assets/img/` | `src/assets/img/` |
| Images (on the site) | `/assets/img/` | `/assets/img/` |

### 2. Create admin/index.html

```html
<!doctype html>
<html>
  <head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <meta name="robots" content="noindex">
    <title>Content Manager</title>
  </head>
  <body>
    <script src="https://unpkg.com/@sveltia/cms/dist/sveltia-cms.js"></script>
  </body>
</html>
```

Sveltia's docs recommend this unversioned URL so you get security fixes. To stay on the current major version, use `https://unpkg.com/@sveltia/cms@^5/dist/sveltia-cms.js`. Don't add a stylesheet or `type="module"`.

### 3. Copy the admin folder, and don't render it

Add both lines to **eleventy.config.js**:

```js
// Flat site:
eleventyConfig.addPassthroughCopy("admin");
eleventyConfig.ignores.add("admin/**");

// src/ site:
eleventyConfig.addPassthroughCopy("src/admin");
eleventyConfig.ignores.add("src/admin/**");
```

You need **both** lines. With passthrough copy alone, Eleventy also treats `index.html` as a template and wraps it in your site layout, which breaks the CMS. Without passthrough copy, `config.yml` is never copied.

### 4. Write admin/config.yml

Start with the backend and media settings:

```yaml
backend:
  name: github
  repo: PULdischo/my-project   # owner/repo
  branch: main

media_folder: src/assets/img   # where uploads are saved, from the repo root
public_folder: /assets/img     # the URL pages use for them
```

`media_folder` must be a folder that Eleventy passes through. On a `src/` site, `src/assets/img` is copied to `_site/assets/img` (by `addPassthroughCopy({ "src/assets": "assets" })`), so `public_folder` is `/assets/img`. On a flat site, both are `assets/img`.

On GitHub Pages, don't add the repository name (`/my-project/`) to `public_folder`. Eleventy's [HTML base plugin](https://www.11ty.dev/docs/plugins/html-base/) adds the prefix to `<img src="/assets/img/…">` when it builds the site.

### 5. One collection per kind of page

A **collection** is a folder of Markdown files that share the same fields. Each entry is one file. Point `folder` at an Eleventy content folder, using the path from the repo root:

```yaml
collections:
  - name: projects
    label: Projects
    label_singular: Project
    folder: src/projects
    create: true
    slug: "{{slug}}"          # filename made from the title
    fields:
      - { label: Title, name: title, widget: string }
      - { label: Date, name: date, widget: datetime, type: date }
      - { label: Summary, name: summary, widget: text, required: false }
      - { label: Image, name: image, widget: image, required: false }
      - { label: Body, name: body, widget: richtext }
```

Each field becomes a front matter key in the saved file. `body` becomes the Markdown under the front matter. Your templates read the values the usual way, like `{{ title }}` and `{{ image }}`.

Sveltia's docs call a folder collection an "entry collection" and call widgets "field types". The old Decap names still work.

### 6. Fields for the front matter Eleventy uses

| Eleventy key | What it does | Sveltia field |
|---|---|---|
| `title` | page title | `{ name: title, widget: string }` |
| `date` | sorting; `page.date` | `{ name: date, widget: datetime, type: date }` |
| `layout` | which template | `{ name: layout, widget: hidden, default: project.njk }` or a `select` |
| `tags` | adds the page to collections | `{ name: tags, widget: list, required: false }` |
| `permalink` | custom URL | `{ name: permalink, widget: string, required: false }` |
| `eleventyNavigation` | menu label and order | an `object` with `key` (string) and `order` (number) |
| `eleventyExcludeFromCollections` | hide from lists | `{ name: eleventyExcludeFromCollections, widget: boolean, default: false, required: false }` |

**Tip:** don't ask editors to type `layout` or `tags`. Put them in a [directory data file](https://www.11ty.dev/docs/data-template-dir/) instead. For example, `src/projects/projects.json`:

```json
{ "layout": "project.njk", "tags": ["projects"] }
```

Every file the CMS creates in `src/projects/` then gets the right layout, and appears in `collections.projects` automatically.

### 7. Multilingual sites

For a site with one folder per language (see [Multilingual Sites](/en/multilingual-sites/)), turn on i18n at the top level, on the collection, and on each field:

```yaml
i18n:
  structure: multiple_folders   # src/en/<slug>.md and src/es/<slug>.md
  locales: [en, es]
  default_locale: en

collections:
  - name: pages
    folder: src
    i18n: true
    fields:
      - { label: Title, name: title, widget: string, i18n: true }
      - { label: Date, name: date, widget: datetime, type: date, i18n: duplicate }
      - { label: Body, name: body, widget: richtext, i18n: true }
```

Field `i18n` values:
- `true`: each language has its own value (titles, body text).
- `duplicate`: edited in the default language and copied to the others (dates, coordinates, page order).
- `false` (default): only stored in the default language.

Editors see the languages side by side. Other folder layouts (`multiple_files`, `{{locale}}` in the folder path) are described in [Sveltia's i18n docs](https://sveltiacms.app/docs/i18n).

### 8. Check it

Run `npx @11ty/eleventy --serve` and open `http://localhost:8080/admin/`. You should see the Sveltia sign-in screen. If you don't, see [Troubleshooting](#troubleshooting).

## Signing in and hosting

Editors sign in with GitHub, and they need **write access** to the repository. Add them as collaborators, or to a team with write access.

- **Personal access token (works anywhere, including GitHub Pages).** On the sign-in screen, choose "Sign In Using Access Token". Each editor creates a [fine-grained token](https://github.com/settings/personal-access-tokens) for the one repository, with **Contents: read and write**. They add **Pull requests: read and write** if you use the editorial workflow below. The token is stored only in that browser. This is the simplest option for a small team.
- **"Sign In with GitHub" button.** This needs a small authentication service. Sveltia recommends [Sveltia CMS Authenticator](https://github.com/sveltia/sveltia-cms-auth), which runs for free on Cloudflare Workers. Once it is deployed, add its address to the backend:

  ```yaml
  backend:
    name: github
    repo: PULdischo/my-project
    base_url: https://sveltia-cms-auth.<your-account>.workers.dev
  ```

- **Netlify.** If the site is hosted on Netlify and you don't set `base_url`, Sveltia can use Netlify as the GitHub sign-in provider. Netlify Identity and Git Gateway are **not** supported.

### From save to live site

When an editor clicks **Save**, Sveltia commits the file to `branch`. That push starts your deploy workflow (see [Deployment](/en/deployment/)), and the change is live a minute or two later. Editors can follow the build in the repository's **Actions** tab.

### Review before publishing

Add `publish_mode: editorial_workflow` to `config.yml` (Mapping Eastern Europe does). Each new or changed entry then becomes a pull request instead of a direct commit, and it only goes live when someone publishes it. Publishing merges the pull request, and the merge starts the deploy. A reviewer can also comment on or merge the pull request on GitHub.

## Using it day to day

These steps are for editors.

1. **Open the CMS.** Go to `https://<site>/admin/`. On GitHub Pages, include the repository name, for example `https://puldischo.github.io/howto-11ty/admin/`.
2. **Sign in** with your token, or with the GitHub button if your site has one.
3. **Edit a page.** Pick a collection on the left, then an entry. Change the fields and click **Save**.
4. **Create a page.** Click **New** in a collection. The title becomes the file name. Check that the file name is right on first save, because changing it later changes the page's URL.
5. **Images.** Use an image field, or the image button in the body editor. Uploads go to the media folder and are committed with the entry. Use reasonably small files (under about 1 MB) and always fill in alt text.
6. **Preview.** The preview pane shows your text and fields, but not the site's design. To see the real page, wait for the build and reload the live site. To turn the pane off, add `editor: { preview: false }` to `config.yml`.
7. **Publishing.** Without the editorial workflow, **Save** publishes. With it, the entry waits as a pull request until someone publishes it in the CMS or merges it on GitHub.
8. **Working locally (for developers).** Run `npx @11ty/eleventy --serve` and open `http://localhost:8080/admin/` in **Chrome, Edge or another Chromium browser** (this doesn't work in Firefox or Safari). Click **Work with Local Repository** and choose the project folder, which must be a Git repository. Edits are written straight to the files and the dev server reloads. You commit and push yourself. You don't need the old `netlify-cms-proxy-server`.

<h2 id="troubleshooting">Troubleshooting</h2>

- **The admin page is blank, or shows your site's header and footer.** Eleventy rendered `admin/index.html` as a template. Add `eleventyConfig.ignores.add("src/admin/**")` (or `"admin/**"` on a flat site) next to the passthrough copy. Also check the browser console for a blocked script.
- **"config.yml not found" or a 404.** The admin folder wasn't copied. Check that `_site/admin/config.yml` exists after a build. On GitHub Pages, open the admin page *with* the repository name in the URL. Sveltia loads `config.yml` from the same folder as the admin page.
- **Collections are empty, or new files appear in the wrong place.** `folder` and `media_folder` are paths from the **repo root**. On a `src/` site they must start with `src/`. Compare them with the table in step 1.
- **Images are broken on the live site but work locally.** `public_folder` should be the path without the repository name (`/assets/img`), and the HTML base plugin should be turned on. Check that `media_folder` is inside a folder Eleventy copies through.
- **Sign-in fails, or "Not Found" / "Resource not accessible".** Check that the token covers this repository, that it has **Contents: read and write** (plus **Pull requests** for the editorial workflow), and that it hasn't expired. Also check that the person has write access, and that `repo` and `branch` in `config.yml` are correct.
- **Saved, but the site didn't change.** Look in the repository's **Actions** tab for a failed build. With the editorial workflow on, the entry may still be waiting to be published.
- **"Work with Local Repository" isn't shown.** You're in Firefox or Safari, or the page isn't on `localhost` or HTTPS.

## This site's admin

The CMS for this site edits every page, in English and Spanish ([src/admin/config.yml](https://github.com/PULdischo/howto-11ty/blob/main/src/admin/config.yml)). Reviewers open a Spanish page, correct the machine translation, and set **Translation status** to `reviewed`, which removes the "not yet reviewed" banner.

```yaml
backend:
  name: github
  repo: PULdischo/howto-11ty
  branch: main

media_folder: src/assets/img
public_folder: /assets/img

i18n:
  structure: multiple_folders
  locales: [en, es]
  default_locale: en

collections:
  - name: pages
    label: Pages
    label_singular: Page
    folder: src
    extension: md
    format: frontmatter
    create: true
    i18n: true
    fields:
      - { label: Title, name: title, widget: string, i18n: true }
      - label: Navigation
        name: eleventyNavigation
        widget: object
        required: false
        i18n: true
        fields:
          - { label: Menu label, name: key, widget: string, i18n: true }
          - { label: Order, name: order, widget: number, value_type: int, i18n: duplicate }
      - label: Translation status
        name: translation
        widget: select
        options: [machine-draft, pending, reviewed]
        required: false
        i18n: true
      - { label: Template engine, name: templateEngineOverride, widget: hidden, default: md, i18n: duplicate }
      - { label: Body, name: body, widget: richtext, i18n: true }
```

And in **eleventy.config.js**:

```js
eleventyConfig.addPassthroughCopy("src/admin");
eleventyConfig.ignores.add("src/admin/**");
```

<h2 id="migrate">Migrating from Netlify or Decap CMS</h2>

1. In `admin/index.html`, replace the `netlify-cms` or `decap-cms` script with the Sveltia script above, and delete the Netlify Identity widget script.
2. In `config.yml`, change `name: git-gateway` to `name: github` and add `repo: owner/repo`.
3. Remove `local_backend`, and stop running `netlify-cms-proxy-server`. Use "Work with Local Repository" instead.
4. Rename camelCase options to snake_case (for example `valueField` → `value_field`). Sveltia doesn't support the old spellings.
5. Set up sign-in (token or Authenticator) as described above.

The [ACH 2026 site](https://github.com/achorg/ach2026-website) still uses the old setup (Decap CMS with Git Gateway and Netlify Identity), so it is a useful "before" example. See also [Sveltia's migration guide](https://sveltiacms.app/docs/migration/netlify-decap-cms).

## Further reading

- [Sveltia CMS docs](https://sveltiacms.app/docs)
- [GitHub backend and sign-in](https://sveltiacms.app/docs/backends/github)
- [Local repository workflow](https://sveltiacms.app/docs/workflows/local)
- [i18n](https://sveltiacms.app/docs/i18n)
