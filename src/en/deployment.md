---
title: Deployment
description: "Publish the site with GitHub Pages and Actions, Netlify, or FTP to a cPanel host."
eleventyNavigation:
  key: Deployment
  order: 10
templateEngineOverride: md
---

Eleventy builds your site into the `_site` folder. Deploying means putting that folder on a web server. The easiest way is to let a service build and publish the site every time you push to GitHub. This page covers the three setups we use.

| Option | Good for | Example |
|---|---|---|
| GitHub Pages | Free hosting for project sites at `org.github.io/repo/` | this site, [China Archive Guides](https://github.com/PULdischo/china-archive-guides) |
| Netlify | Redirects, language detection, preview builds | [ACH 2026](https://github.com/achorg/ach2026-website) |
| FTP to cPanel | An existing university web host | [Mapping Eastern Europe](https://github.com/PULdischo/mapping-eastern-europe) |

Whichever you choose, put the build commands in `package.json` so they work the same way locally and on the server:

```json
"scripts": {
  "build": "eleventy",
  "postbuild": "pagefind --site _site",
  "serve": "eleventy --serve"
}
```

npm runs `postbuild` automatically after `npm run build`, so the [Pagefind search index](/en/search/) is always built with the site.

## GitHub Pages

### 1. Add the workflow

Save this as **.github/workflows/build.yml**. It is the exact workflow this site uses ([source](https://github.com/PULdischo/howto-11ty/blob/main/.github/workflows/build.yml)).

```yaml
# Build the site (with its Pagefind index) and deploy to GitHub Pages.
# Repo Settings → Pages → Source must be set to "GitHub Actions".
name: Deploy site

on:
  push:
    branches: [main]
  workflow_dispatch:

permissions:
  contents: read
  pages: write
  id-token: write

concurrency:
  group: pages
  cancel-in-progress: true

jobs:
  build:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v7
      - uses: actions/setup-node@v7
        with:
          node-version-file: .nvmrc
          cache: npm
      - run: npm ci
      - run: npm run build
        env:
          PATH_PREFIX: /${{ github.event.repository.name }}/
      - uses: actions/upload-pages-artifact@v5
        with:
          path: _site

  deploy:
    needs: build
    runs-on: ubuntu-latest
    environment:
      name: github-pages
      url: ${{ steps.deployment.outputs.page_url }}
    steps:
      - id: deployment
        uses: actions/deploy-pages@v5
```

What it does:

- **on:** runs on every push to `main`. `workflow_dispatch` adds a "Run workflow" button on the Actions tab.
- **permissions:** lets the workflow publish to Pages.
- **build job:** checks out the repo, installs the Node version named in `.nvmrc` (26 on this site; see [Getting Started](/en/getting-started/)), installs the exact package versions from `package-lock.json` (`npm ci`), builds, and uploads `_site`.
- **deploy job:** publishes the uploaded files.

### 2. Turn on Pages

In the repository on GitHub, go to **Settings → Pages** and set **Source** to **GitHub Actions**. Without this step the workflow runs but nothing is published.

### 3. Fix URLs for the subfolder

A project site lives in a subfolder: `https://pulDischo.github.io/howto-11ty/`, not at the root of the domain. A link to `/assets/css/style.css` would point to `https://pulDischo.github.io/assets/css/style.css` and fail.

The fix is the built-in HTML base plugin plus a path prefix:

**eleventy.config.js**
```js
import { HtmlBasePlugin } from "@11ty/eleventy";

export default function (eleventyConfig) {
  eleventyConfig.addPlugin(HtmlBasePlugin);
}

export const config = {
  // GitHub Pages project sites live under /<repo>/; the workflow sets PATH_PREFIX.
  pathPrefix: process.env.PATH_PREFIX || "/",
};
```

Now write every link as if the site were at the root (`href="/assets/css/style.css"`). When the workflow sets `PATH_PREFIX=/howto-11ty/`, the plugin rewrites `href` and `src` attributes in the finished HTML. Locally there is no prefix, so `npm run serve` works as usual.

For URLs the plugin can't see, such as those inside JavaScript, use the `htmlBaseUrl` filter: `{{ '/places.geojson' | htmlBaseUrl }}`. The [Mapping](/en/mapping/) page shows how to pass such URLs to a script.

> Older tutorials use the `| url` filter on every link. It is no longer needed and is deprecated.

To check the prefix locally:

```bash
PATH_PREFIX=/howto-11ty/ npm run build
```

### Custom domain

With a custom domain (`https://maps.example.edu/`), the site is at the root again. Remove the `PATH_PREFIX` line from the workflow and set the domain under **Settings → Pages → Custom domain**.

## Netlify

Netlify builds from your repository and adds features GitHub Pages lacks: redirects, preview builds of pull requests, and form handling. Add a **netlify.toml** to the repo:

```toml
[build]
  command = "npm run build"
  publish = "_site"

[build.environment]
  NODE_VERSION = "26"

# A page that moved
[[redirects]]
  from = "/en/schedule"
  to = "/en/program/"
  status = 301
```

`NODE_VERSION` must be 22.15 or newer for Eleventy v4. Netlify also reads a `.nvmrc` file, so if your project has one you can leave this setting out. Then in Netlify choose **Add new site → Import an existing project** and pick the repository. No path prefix is needed, because each Netlify site has its own domain.

For a bilingual site, Netlify can send visitors to their language based on their browser settings. [ACH 2026](https://github.com/achorg/ach2026-website/blob/master/netlify.toml) does this:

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

Rules are checked in order, so put the general fallback last. GitHub Pages can't do this, which is why this site's home page picks a language with a short script instead.

## FTP to a cPanel host

If the site has to live on an existing web host, GitHub Actions can build the site and upload `_site` over FTP. This is based on the [Mapping Eastern Europe workflow](https://github.com/PULdischo/mapping-eastern-europe/blob/main/.github/workflows/deploy.yml), updated:

**.github/workflows/deploy.yml**
```yaml
name: Build and deploy via FTP

on:
  push:
    branches: [main]
  workflow_dispatch:

jobs:
  build-and-deploy:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v7
      - uses: actions/setup-node@v7
        with:
          node-version-file: .nvmrc
          cache: npm
      - run: npm ci
      - run: npm run build
      - name: Deploy via FTP
        uses: SamKirkland/FTP-Deploy-Action@v4.4.0
        with:
          server: ${{ secrets.FTP_SERVER }}
          username: ${{ secrets.FTP_USERNAME }}
          password: ${{ secrets.FTP_PASSWORD }}
          local-dir: ./_site/
          server-dir: ./public_html/
          protocol: ftps
```

- Never put the password in the file. Add `FTP_SERVER`, `FTP_USERNAME` and `FTP_PASSWORD` under **Settings → Secrets and variables → Actions**.
- `protocol: ftps` encrypts the connection. Plain FTP sends your password unencrypted.
- `server-dir` is the folder on the server that the website is served from. Ask the host if you're unsure.
- If the site is in a subfolder of the domain (`example.edu/maps/`), set `PATH_PREFIX: /maps/` on the build step, as in the GitHub Pages workflow.

## Troubleshooting

- **The page loads but has no styling, or images are missing.** The path prefix is missing or wrong. Check that `HtmlBasePlugin` is added and that `PATH_PREFIX` starts and ends with `/`. Look for links built in JavaScript that skip `htmlBaseUrl`.
- **GitHub Pages shows a 404 for the whole site.** Check **Settings → Pages → Source** is set to **GitHub Actions**, and that the last run on the **Actions** tab succeeded.
- **It works locally but a page is missing online.** Servers are case-sensitive: `Images/Map.png` and `images/map.png` are different files on the server. Eleventy v4 enforces this during the build too, on every operating system, so a wrong-case layout, include or passthrough path now fails on your laptop instead of on the server. Use lowercase file names.
- **The build fails on GitHub but works locally.** Commit `package-lock.json` and `.nvmrc`, and check that `node --version` locally matches `.nvmrc`. Eleventy v4 needs Node 22.15 or newer.
- **The build fails with an error about writing outside the output folder.** In v4, a `permalink` or passthrough copy target must stay inside `_site`. Check for `permalink` values that start with `../`. See [Eleventy v4](/en/v4/).
- **Search finds nothing online.** The Pagefind index is made after the Eleventy build. Make sure the workflow runs `npm run build` (which triggers `postbuild`), not `npx @11ty/eleventy`.
