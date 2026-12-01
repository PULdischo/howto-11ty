# Eleventy best practices, tips and tricks (research notes, Dec 2026)

This is a **menu of candidate ideas** to pick from. It is not a plan. Each item is a checkbox you can tick if you want it written up for the site or adopted in a project. The list leaves out things the howto site already covers or uses: ESM config, `src/` input, HtmlBasePlugin + `PATH_PREFIX`, I18nPlugin, eleventy-navigation, syntax highlighting, self-hosted Bootstrap, Pagefind Component UI, Sveltia CMS, Leaflet/MapLibre, and GitHub Actions deploy.

Legend:
- **Effort:** S = under an hour, M = half a day to a day, L = several days or a new pattern to teach.
- **↺ dogfood:** also worth adopting in this howto site.
- **(unverified):** I could not confirm it against a primary source.
- Versions were checked against npm on 2026-12-01: `@11ty/eleventy` latest 3.1.8 (2026-11-03), canary 4.0.0-alpha.12 (2026-11-19); `@11ty/eleventy-img` 7.1.1; `@11ty/eleventy-fetch` 6.0.1; `@11ty/eleventy-plugin-rss` 3.1.0; `@11ty/is-land` 5.3.0; `@11ty/eleventy-plugin-webc` 0.11.2; `pagefind` 1.6.0.

---

## 1. The Eleventy → Build Awesome transition (v4 watch list)

- [ ] **Explain the rename calmly**: Eleventy was renamed **Build Awesome** on 2026-03-03 and joined Font Awesome. "Eleventy v4 will be Build Awesome v4", and existing plugins and build commands are meant to keep working. There is also a separate paid **Build Awesome Pro**, a hosted collaborative-editing layer that is "not required". Staff will see both names in search results, so one short explainer saves confusion. Effort S. Sources: [11ty.dev/blog/build-awesome](https://www.11ty.dev/blog/build-awesome/) (2026-03-03), [Collaborative Editing as Progressive Enhancement](https://www.11ty.dev/blog/collaborative-editing/) (2026-04-21).
- [ ] **Stay on 3.1.x for production; try v4 in a branch**: `npm install @11ty/eleventy@canary` currently installs 4.0.0-alpha.12. A second package, `@awesome.me/buildawesome` (0.0.3), was first published in alpha.8. No stable v4 date has been announced. Effort S. Sources: [releases](https://github.com/11ty/eleventy/releases), npm dist-tags (checked 2026-12-01).
- [ ] **Known v4 breaking changes to plan for**:
  - Node **22.15+** is required (alpha.8, 2026-06).
  - `page.inputPathDir` and `page.dir` are removed.
  - `.data.js` and `.server.js` become special file suffixes.
  - The Nunjucks fork is fully async (alpha.9).
  - Global data is frozen (alpha.12; opt out with `setFreezeGlobalData(false)`).
  - A `permalink` or passthrough target outside the output dir now throws.
  - A file named like its folder (`2025/08/08.md`) no longer collapses.
  - URL case must match files on disk.
  - The dev server binds to localhost only and stops serving dotfiles (alpha.11).

  A DH site that mutates a global data object inside a filter will break under frozen data. Effort M when the time comes. Source: [GitHub releases](https://github.com/11ty/eleventy/releases) (alpha.8 2026-06-18, alpha.11 2026-11-18, alpha.12 2026-11-19).
- [ ] **v4 features worth waiting for**:
  - Much smarter `--incremental`: includes, data files, JS dependencies and the render plugin are now tracked.
  - Batched incremental (`--incremental=a.md,b.md`).
  - Only changed files are written during `--serve`.
  - Live reload uses Server-Sent Events.
  - TypeScript type definitions for the config API.
  - Zero-config TS type stripping.
  - `getData()` in filters and shortcodes.
  - `locale_links` gains `includeCurrent`.

  Effort S (awareness). Sources: [Incremental docs](https://www.11ty.dev/docs/usage/incremental/), releases above.
- [ ] **Use the Upgrade Helper for every major bump**: `npm i @11ty/eleventy-upgrade-help@3` and add it as the **last** `addPlugin`. It logs every v2→v3 issue it finds, then you remove it. A v4 helper is promised. Many legacy DH project sites are still on v1/v2 with `.eleventy.js` and CommonJS. Effort S–M. Source: [Upgrade Helper docs](https://www.11ty.dev/docs/plugins/upgrade-help/) (helper v3.0.2, 2025-12-02).

## 2. Project structure and config organization

- [ ] **Split config into local plugins**: Move filters and shortcodes into `_config/filters.js` and similar files, each exporting `function(eleventyConfig)`, then call `eleventyConfig.addPlugin(pluginFilters)`. This is the pattern in eleventy-base-blog v9. The main config stays a readable table of contents, and non-devs can find "where the date filter lives". Effort S. ↺ dogfood once the config grows. Sources: [base-blog eleventy.config.js](https://github.com/11ty/eleventy-base-blog/blob/main/eleventy.config.js) (v9, checked 2026-12-01), [quicktip: local plugin](https://www.11ty.dev/docs/quicktips/local-plugin/).
- [ ] **Directory data files as "content types"**: Put `src/en/projects/projects.11tydata.js` (or `.json`) next to the content to set `layout`, `tags`, `permalink` and `eleventyComputed` once. Editors and CMS users then only fill in real fields. This is the single biggest win for CMS-friendly content. Effort S. Source: [Template & Directory Data Files](https://www.11ty.dev/docs/data-template-dir/).
- [ ] **Validate front matter and data with `eleventyDataSchema`**: Available since v3.0. Set it anywhere in the cascade and throw on bad data. Zod is what base-blog uses. It catches CMS or CSV mistakes (a missing `date`, a string `"true"` for `draft`) at build time with a readable error instead of a broken page. Effort S–M. ↺ dogfood (validate `translation` ∈ `machine-draft|pending|undefined`). Source: [Validate Data](https://www.11ty.dev/docs/data-validate/).
  ```js
  // src/en/en.11tydata.js
  import { z } from "zod";
  export default { eleventyDataSchema(data) {
    const r = z.object({ translation: z.enum(["machine-draft","pending"]).optional() }).safeParse(data);
    if (r.error) throw new Error(`${data.page.inputPath}: ${z.prettifyError(r.error)}`);
  }};
  ```
- [ ] **Type hints in the config without TypeScript**: The `/** @param {import("@11ty/eleventy").UserConfig} eleventyConfig */` JSDoc gives autocomplete in VS Code. base-blog uses the import path `@11ty/eleventy` and the howto site uses `@11ty/eleventy/UserConfig`, so check which one resolves. Real `.ts` configs need Node 22.6+ type stripping. Effort S. Sources: [cjs-esm docs](https://www.11ty.dev/docs/cjs-esm/) (updated Dec 2025), base-blog.
- [ ] **`InputPathToUrlTransformPlugin`**: Link to source files (`[see](../data.md)`) and Eleventy rewrites them to the output URL. Links survive permalink changes and work in GitHub's Markdown preview. Effort S. ↺ dogfood (cross-links between en/es how-to pages). Source: [InputPath to URL](https://www.11ty.dev/docs/plugins/inputpath-to-url/), base-blog.
- [ ] **`IdAttributePlugin` + `<heading-anchors>`**: The core plugin adds `id`s to headings. Zach's tiny `@zachleat/heading-anchors` web component (1.1.0, 2026-11) adds accessible "#" links. Long how-to pages and finding aids become deep-linkable. Effort S. ↺ dogfood. Source: [Id Attribute plugin](https://www.11ty.dev/docs/plugins/id-attribute/), base-blog layout.
- [ ] **Declare collection dependencies with `eleventyImport`**: `eleventyImport: { collections: ["en"] }` in front matter tells `--incremental` which pages to rebuild when the collection changes. Effort S. ↺ dogfood (navbar/index pages). Source: [Collections docs](https://www.11ty.dev/docs/collections/).

## 3. Images

- [ ] **Image HTML Transform instead of shortcodes**: `eleventyImageTransformPlugin` rewrites every `<img>` in the output into `<picture>` with AVIF/WebP, `width`/`height` and `srcset`. Markdown and CMS-authored `![alt](photo.jpg)` gets optimized with no template changes. In base-blog this is "fully automated image optimization". Effort S. Sources: [Image docs](https://www.11ty.dev/docs/plugins/image/) (img v7.1.1, 2026-10-21), base-blog.
  ```js
  import { eleventyImageTransformPlugin } from "@11ty/eleventy-img";
  eleventyConfig.addPlugin(eleventyImageTransformPlugin, {
    formats: ["avif", "webp", "auto"], widths: [400, 800, 1600, "auto"],
    failOnError: false,
    htmlOptions: { imgAttributes: { loading: "lazy", decoding: "async", sizes: "auto" } },
  });
  ```
- [ ] **Know the per-image escape hatches**:
  - `eleventy:ignore` skips an image (logos, SVG).
  - `eleventy:widths="300,600"` sets widths for one image.
  - `eleventy:formats="webp"` sets formats for one image.
  - `eleventy:optional="keep|placeholder"` keeps a remote image (or swaps in a placeholder) when it fails, so one flaky archive server cannot break the build.
  - Set `sizes` whenever you have more than one width.

  Effort S. Source: [Image docs](https://www.11ty.dev/docs/plugins/image/).
- [ ] **Images are optimized on request during `--serve`**: The transform's `transformOnRequest` is on only in the dev server, so `npm start` stays fast even with thousands of collection images. Only production builds process everything. Mention this so people don't "optimize" their dev loop by disabling images. Effort S. Source: same.
- [ ] **Cache `.cache` (and optionally `_site/img`) in CI**: Remote images and Fetch responses live in `.cache`. GitHub runners start empty unless you add `actions/cache`. base-blog's sample Pages workflow caches `./.cache`. Persist the image output folder too if you don't commit it. This is a big win for sites that pull hundreds of IIIF or remote thumbnails. Effort S. Sources: [Deployment: persisting cache](https://www.11ty.dev/docs/deployment/#persisting-cache), [base-blog gh-pages.yml.sample](https://github.com/11ty/eleventy-base-blog/blob/main/.github/workflows/gh-pages.yml.sample).
  ```yaml
  - uses: actions/cache@v4
    with: { path: ./.cache, key: "${{ runner.os }}-eleventy-fetch-cache" }
  ```
- [ ] **Decide whether to commit optimized images for big collections**: With 5,000+ masters, a cold CI build that regenerates every AVIF can take tens of minutes. Options: (a) persist the image output dir in the CI cache; (b) pre-process once and commit; (c) serve via IIIF instead (see §9). AVIF is the slowest format, so drop it for huge sets. Effort M. Source: [Image docs: build performance](https://www.11ty.dev/docs/plugins/image/) (format and width cost notes).
- [ ] **Data URIs are now valid image sources** (img 7.1.0, 2026-10-20; `transformDataUris: true`). This is niche. It is useful when a data export embeds base64 thumbnails. Effort S. Source: [image v7.1.0 release](https://github.com/11ty/image/releases/tag/v7.1.0).

## 4. Remote data (Fetch) and large datasets

- [ ] **Wrap every API call in `@11ty/eleventy-fetch`**: This covers ArchivesSpace, Omeka S, Zotero, IIIF manifests, Google Sheets CSV exports and similar sources. Responses are cached to disk with a `duration`. If a request fails, it falls back to an **expired** cache entry instead of failing. Builds stay fast and survive an archive API outage. Effort S. Source: [Fetch docs](https://www.11ty.dev/docs/plugins/fetch/) (v6.0.1, 2026-10-21).
  ```js
  // src/_data/items.js
  import Fetch from "@11ty/eleventy-fetch";
  export default () => Fetch("https://example.org/api/items.json", { duration: "1d", type: "json" });
  ```
- [ ] **Fetch v6 notes**:
  - It needs Node 22+ and is ESM.
  - A **default 60 s timeout** was added (`timeout: "5m"` or `false` for slow archive APIs).
  - The named export was renamed to `createFetch`.
  - `removeUrlQueryParams` keeps API keys out of cache keys.
  - Use `fetchOptions.headers` to send a polite User-Agent.

  Effort S. Source: [fetch v6.0.0 release](https://github.com/11ty/fetch/releases/tag/v6.0.0) (2026-10).
- [ ] **Google Sheets as a lightweight CMS**: Publish a sheet as CSV, fetch it with `type: "text"` and parse it with `csv-parse/sync`. Curators keep editing a spreadsheet they already know, and a scheduled Action (`on: schedule`) rebuilds nightly. Effort M. Source: pattern composed from the [Fetch docs](https://www.11ty.dev/docs/plugins/fetch/) and [custom data formats](https://www.11ty.dev/docs/data-custom/). The Sheets "publish to web" CSV URL format is (unverified for 2026).
- [ ] **Teach Eleventy to read CSV / JSONL / YAML directly**: `addDataExtension` lets `_data/objects.csv` or `items.jsonl` become global data with no build script. Effort S. Source: [Custom Data File Formats](https://www.11ty.dev/docs/data-custom/).
  ```js
  import { parse } from "csv-parse/sync";
  eleventyConfig.addDataExtension("csv", (c) => parse(c, { columns: true, skip_empty_lines: true }));
  eleventyConfig.addDataExtension("jsonl", (c) => c.trim().split("\n").map((l) => JSON.parse(l)));
  ```
- [ ] **Pages-from-data for item/record pages**: Use `pagination: { data: objects, size: 1, alias: obj }` + `permalink: "objects/{{ obj.id | slugify }}/"`. This is the core pattern for any collection site, so give it its own page with a "one row, one page" mental model. Effort S. Source: [Create Pages From Data](https://www.11ty.dev/docs/pages-from-data/).
- [ ] **Diagnose before raising the heap limit**: china_archive_handbooks runs with `NODE_OPTIONS=--max-old-space-size=16384`. That works, but it hides the cause and may exceed CI runner RAM. GitHub's standard Linux runner is about 16 GB for public repos and less for private ones (unverified). Profile first:
  - `DEBUG=Eleventy:Benchmark* npx @11ty/eleventy` shows aggregate timings.
  - `npx --node-options="--cpu-prof" @11ty/eleventy` produces a profile you can open in speedscope.

  Common memory culprits:
  - Huge objects in global data that every page sees.
  - `collections.all` iterated with `templateContent` (sitemaps, search JSON).
  - Mutating or cloning large arrays inside filters (unverified as ranked causes).

  Try `eleventyExcludeFromCollections: true` on mass-generated record pages that don't need to be in collections. v4's frozen global data targets exactly this problem. Effort M. Sources: [Analyzing Build Performance](https://www.11ty.dev/docs/debug-performance/), v4.0.0-alpha.12 notes.
- [ ] **Memoize expensive filters**: Use `memoize` around filters that hit the network, parse XML or format citations. Eleventy already memoizes `slugify`, `slug` and `inputPathToUrl`. Effort S. Source: [Filters: memoize](https://www.11ty.dev/docs/filters/#memoize-filters).
- [ ] **Directory Output plugin**: `@11ty/eleventy-plugin-directory-output` prints per-template time and size, which shows which paginated template is slow. Effort S. Source: [plugin page](https://www.11ty.dev/docs/plugins/directory-output/) (1.0.2, 2025-08).

## 5. Build speed and dev-server tricks

- [ ] **Emulate passthrough copy during `--serve`**: `eleventyConfig.setServerPassthroughCopyBehavior("passthrough")` serves passthrough files in place instead of copying them on every rebuild. It is commented in base-blog's config as the "when you need it" speedup, and it helps with large `assets/`, PDFs and TIFF derivatives. Watch for edge cases with tools that read `_site` during serve (e.g. Pagefind). Effort S. ↺ dogfood (test with the Bootstrap node_modules mapping). Source: [Copy docs](https://www.11ty.dev/docs/copy/#emulate-passthrough-copy-during-serve).
- [ ] **`--incremental` npm script**: Add `"dev": "eleventy --serve --incremental"`. On v3 it rebuilds only changed templates, layouts, collections and passthrough. v4 adds includes and data files. Use `--ignore-initial` to skip the first full build. Effort S. ↺ dogfood. Source: [Incremental docs](https://www.11ty.dev/docs/usage/incremental/).
- [ ] **`addWatchTarget` for things Eleventy doesn't know about**: Examples are CSS you include via `{% include %}`, image folders for the transform, and a `data/` folder outside `src/`. base-blog watches `css/**/*.css` and `content/**/*.{svg,webp,png,jpg,jpeg,gif}`. Effort S. Source: [Watch & Serve](https://www.11ty.dev/docs/watch-serve/), base-blog.
- [ ] **Dev server options worth knowing**: `setServerOptions({ showAllHosts: true })` lets you test on a phone over Wi-Fi. `port`, `domDiff: false` helps when a map library dislikes DOM diffing. `watch: ["_site/**/*.css"]` covers an external bundler. In v4 the server is localhost-only by default. Effort S. Source: [Dev Server docs](https://www.11ty.dev/docs/dev-server/) (dev-server 2.1.2, 3.0 in alpha).
- [ ] **Drafts via a preprocessor**: base-blog's `addPreprocessor("drafts", "*", …)` returns `false` for `draft: true` when `ELEVENTY_RUN_MODE === "build"`. Drafts show (with "(draft)" appended) during `--serve` and never ship. This lets you preview unfinished exhibit pages safely. Effort S. ↺ dogfood. Source: [base-blog config](https://github.com/11ty/eleventy-base-blog/blob/main/eleventy.config.js), [Preprocessors](https://www.11ty.dev/docs/config-preprocessors/).
  ```js
  eleventyConfig.addPreprocessor("drafts", "*", (data) => {
    if (data.draft && process.env.ELEVENTY_RUN_MODE === "build") return false;
  });
  ```
- [ ] **PR preview deployments**: GitHub Pages has no native per-PR previews. Options are Netlify, Cloudflare Pages or Vercel deploy previews (all also persist `.cache` per the docs), or a `pr-preview` Action that deploys to a subfolder (unverified which action is current). This lets a curator review an exhibit before merge. Effort M. Source: [Deployment docs](https://www.11ty.dev/docs/deployment/).

## 6. Bundles, components and progressive enhancement

- [ ] **Bundle plugin for per-page CSS/JS**: Built into core v3 but opt-in. `eleventyConfig.addBundle("css")` gives `{% css %}…{% endcss %}` plus `{% getBundle "css" %}` / `{% getBundleFileUrl "css" %}`. A map page can add Leaflet CSS only where it's used instead of site-wide. With `bundleHtmlContentFromSelector: "style"`, plain `<style>` blocks in Markdown are collected automatically. This is far simpler than Vite for non-devs. Effort S–M. ↺ dogfood (mapping/search demo pages). Sources: [Bundle docs](https://www.11ty.dev/docs/plugins/bundle/) (plugin 4.1.0, 2026-11-18), base-blog.
- [ ] **`<is-land>` to lazy-load heavy widgets**: `<is-land on:visible import="/assets/map.js">` loads Leaflet, MapLibre, a IIIF viewer or a timeline only when it scrolls into view. Also available: `on:idle`, `on:interaction`, `on:media="(prefers-reduced-motion: no-preference)"`. It is 1.8 kB with zero dependencies and is framework-agnostic. Pages with several maps or viewers stay fast, and the HTML fallback inside the island stays meaningful. Effort S. ↺ dogfood (mapping page demo). Source: [is-land docs](https://www.11ty.dev/docs/plugins/is-land/) (v5.3.0, 2026-10-28).
- [ ] **WebC: probably skip for non-dev teams (for now)**: WebC (0.11.2) is still pre-1.0. It adds a third template language next to Nunjucks and Markdown, and its "a component is an HTML file" model can be confusing to debug. Reach for Nunjucks macros plus vanilla custom elements first. Revisit if a component library is shared across many projects. Effort L if adopted. Source: npm `@11ty/eleventy-plugin-webc` (2026-10-20). This is an opinion based on project scope.
- [ ] **Nunjucks macros as the "component" layer**: Put `{% macro card(item) %}` in `_includes/macros.njk` and import it where needed. Everyone on the team can read it, and it's the lowest-ceremony reusable component. Effort S. Source: [Nunjucks docs](https://mozilla.github.io/nunjucks/templating.html#macro) (long-standing).
- [ ] **Render plugin for Markdown inside data or front matter**: `{% renderTemplate "md" %}…{% endrenderTemplate %}` and the `renderContent` filter render Markdown stored in CSV, JSON or CMS string fields (curator descriptions, captions). `renderFile` includes a template from outside `_includes`. Effort S. Source: [Render plugin](https://www.11ty.dev/docs/plugins/render/).
- [ ] **Virtual templates (`addTemplate`) for generated files**: Since v3.0, a config or plugin can create pages without a file on disk. Examples are a `places.geojson`, an IIIF collection, or a `robots.txt` that differs per environment. This is how the RSS plugin ships its feed. Effort S–M. Source: [Virtual Templates](https://www.11ty.dev/docs/virtual-templates/).
  ```js
  eleventyConfig.addTemplate("robots.njk", "User-agent: *\nAllow: /\nSitemap: {{ '/sitemap.xml' | htmlBaseUrl(site.url) }}", { permalink: "/robots.txt", eleventyExcludeFromCollections: true });
  ```

## 7. Quality checks in CI: accessibility, links, HTML

- [ ] **pa11y-ci (axe runner) on the built site**: Serve `_site` (e.g. `npx http-server _site` or a `start-server-and-test` wrapper) and run `pa11y-ci --sitemap http://localhost:8080/sitemap.xml` with `"runners": ["axe"]`, `"standard": "WCAG2AA"`. It catches missing alt text, contrast problems and empty links on every PR, and libraries have WCAG obligations (ADA Title II rule deadlines start April 2026 for large public entities (unverified applicability to private universities)). pa11y-ci 5.0.0 (2026-11-26). Known flakiness on very large page counts, so sample or shard. Effort M. ↺ dogfood. Sources: [pa11y-ci README](https://github.com/pa11y/pa11y-ci), [Arizona CI/CD guide](https://accessibility.arizona.edu/web-apps/cicd-testing), [CivicActions write-up](https://accessibility.civicactions.com/posts/automated-accessibility-testing-leveraging-github-actions-and-pa11y-ci-with-axe), [18F guide](https://guides.18f.gov/engineering/tools/accessibility-scanning) (older Node versions), [Eleventy accessibility page](https://www.11ty.dev/docs/accessibility/).
- [ ] **Link checking with lychee**: `lycheeverse/lychee-action@v2` with `args: "--root-dir $(pwd)/_site './_site/**/*.html'"` checks internal and external links. Add `--cache --max-cache-age 1d` plus an `actions/cache` on `.lycheecache`. DH sites rot fast because they link to finding aids, DOIs and partner archives. Run it on a weekly schedule, not just on push. Effort S. ↺ dogfood. Source: [lychee-action README](https://github.com/lycheeverse/lychee-action) (checked 2026-12-01).
- [ ] **HTML validation with `html-validate`**: Run `npx html-validate "_site/**/*.html"` (11.24.0, 2026-11-29) for unclosed tags, duplicate `id`s, invalid nesting and missing `lang`. It's fast, runs offline and catches broken templates that a11y tools misreport. Start with the `html-validate:recommended` preset and relax rules gradually. Effort S. ↺ dogfood. Source: npm `html-validate` (unverified preset name for v11).
- [ ] **Lighthouse CI or a scheduled audit**: The Eleventy Leaderboards ("Speedlify") audit with Lighthouse + axe. For a team, `treosh/lighthouse-ci-action` on a few key URLs gives performance and a11y budgets (unverified current version). Effort M. Source: [Eleventy accessibility statement](https://www.11ty.dev/docs/accessibility/).
- [ ] **Inclusive language linting**: `@11ty/eleventy-plugin-inclusive-language` warns on words like "just" and "simply" in Markdown. It fits how-to pages written for non-developers. Effort S. ↺ dogfood. Source: [plugin docs](https://www.11ty.dev/docs/plugins/inclusive-language/) (1.0.3, 2024-09; old but stable).

## 8. Feeds, sitemaps, SEO, social previews, favicons

- [ ] **RSS/Atom via the virtual-template feed plugin**: `feedPlugin` (rss 3.1.0) creates `/feed.xml` from a collection with no template file. It fixes up URLs and works with path prefixes and the Image transform. The old `absoluteUrl` and `htmlToAbsoluteUrls` filters are deprecated. Useful for "news / new additions to the collection". Effort S. Source: [RSS plugin docs](https://www.11ty.dev/docs/plugins/rss/).
- [ ] **A 15-line sitemap**: base-blog's `sitemap.xml.njk` loops `collections.all`, skips `permalink: false`, and builds `<loc>` with `page.url | htmlBaseUrl(metadata.url)`. Add `xhtml:link` alternates for en/es. Effort S. ↺ dogfood (the site has none; pa11y-ci and lychee can consume it). Source: [base-blog sitemap](https://github.com/11ty/eleventy-base-blog/blob/main/content/sitemap.xml.njk).
- [ ] **Absolute hreflang plus self-reference and x-default**: Google wants fully qualified `hreflang` URLs, a self-reference and `x-default`. The howto layout emits relative `locale_links` without the current page. Use `| htmlBaseUrl(site.url)`, add the current page, and add `x-default` → en. v4's `locale_links` `includeCurrent` helps. Effort S. ↺ dogfood. Sources: [I18n plugin docs](https://www.11ty.dev/docs/plugins/i18n/), [Google localized versions](https://developers.google.com/search/docs/specialty/international/localized-versions).
- [ ] **Open Graph / meta description from front matter**: A `_includes/meta.njk` that outputs `<meta name="description">`, `og:title`, `og:description`, `og:image` (absolute URL) and `og:locale` / `og:locale:alternate`. Shared exhibit links look intentional in Slack and social media. Effort S. ↺ dogfood (no description or OG tags today). Sources: [ogp.me](https://ogp.me/), base-blog layout.
- [ ] **Generated OG images**: `eleventy-plugin-og-image` (4.3.0, 2026-07) renders a template to PNG with Satori at build time, with no headless browser. Satori supports only a CSS subset and needs fonts loaded explicitly. The alternative is Eleventy's hosted [OpenGraph image service](https://www.11ty.dev/docs/services/opengraph/) (screenshot-based). Effort M. Source: [KiwiKilian/eleventy-plugin-og-image](https://github.com/KiwiKilian/eleventy-plugin-og-image).
- [ ] **Scholarly metadata for citation managers**: Add Highwire-style `citation_title`, `citation_author`, `citation_publication_date` and `citation_publisher` meta tags (and/or schema.org JSON-LD) on essay and exhibit pages. The Zotero Connector then captures a proper item instead of a "web page" snapshot. This is a real differentiator for DH publications. Effort S. Source: [Zotero: exposing metadata](https://www.zotero.org/support/dev/exposing_metadata) (unverified current page). `@quasibit/eleventy-plugin-schema` (1.14.0, 2026-07) is an option for JSON-LD.
- [ ] **Favicons the minimal modern way**: One `favicon.ico` (32×32), one SVG icon (it can include a dark-mode media query), one 180×180 `apple-touch-icon.png` and a small `manifest.webmanifest`. Generate them once instead of using a plugin. `eleventy-plugin-gen-favicons` exists but was last released 2024-06. Effort S. ↺ dogfood. Source: Evil Martians "How to Favicon" guide (widely cited; unverified 2026 revision).

## 9. Digital humanities / library-specific patterns

- [ ] **IIIF thumbnails without downloading images**: For items with a IIIF Image API service, build `srcset` straight from the service URL (`{id}/full/!400,400/0/default.jpg`, `!800,800`, …) and add `eleventy:ignore` so the Image transform leaves it alone. You get responsive images with no build cost or storage, and the image server does the work. Effort S–M. Source: [IIIF Image API 3.0](https://iiif.io/api/image/3.0/) (stable spec).
- [ ] **Fetch and normalize IIIF manifests at build**: Use eleventy-fetch to fetch and cache manifests, then `@iiif/parser` (4.0.7, 2026-11) to upgrade v2 to v3 so templates only handle one shape. Pull label, summary, metadata, rights and thumbnail into static HTML. The browse page stays crawlable and Pagefind-searchable even though the viewer is JS. Effort M. Sources: [Fetch docs](https://www.11ty.dev/docs/plugins/fetch/), [@iiif/parser](https://www.npmjs.com/package/@iiif/parser), [eatyourgreens/iiif-browser](https://github.com/eatyourgreens/iiif-browser) (2022 hackday, Eleventy + BL manifest).
- [ ] **Viewer in an island**: Put Clover IIIF (`@samvera/clover-iiif` 3.17.0), Mirador or OpenSeadragon (6.1.1) inside `<is-land on:visible>`, with the static thumbnail and metadata as the fallback content. Only load the viewer on item pages. Effort S–M. Sources: [is-land docs](https://www.11ty.dev/docs/plugins/is-land/), npm (checked 2026-12-01).
- [ ] **Publish your own IIIF (Level 0) from Eleventy**: Templates with `permalink: "iiif/{{ item.id }}/manifest.json"` can emit Presentation 3.0 manifests and a IIIF Collection, so items appear in any IIIF viewer or aggregator. HMML's "11ty IIIF Manifest Generator" uses Eleventy Image to make Level 0 tiles plus Mirador pages with no image server. Effort L. Sources: [HMML 11ty-IIIF-Manifest-Generator](https://github.com/hmmlsystems/11ty-IIIF-Manifest-Generator) (unverified recency), [IIIF Presentation 3.0](https://iiif.io/api/presentation/3.0/).
- [ ] **Faceted collection browsing with Pagefind filters**: Add `data-pagefind-filter="subject"`, `data-pagefind-filter="decade"`, `data-pagefind-meta="image"` and `data-pagefind-sort="date"` attributes on record pages. Pagefind then gives search plus facets with no server, which builds on what the site already teaches. Effort M. ↺ dogfood (search page: "faceting" section). Source: [Pagefind filtering docs](https://pagefind.app/docs/filtering/). Exact Component UI filter element in 1.6 (unverified).
- [ ] **Static facet pages via grouped pagination**: In a JS data file or `addCollection`, group records by facet (`{ facet, value, items }[]`), then paginate over the groups to output `/subjects/<value>/` pages. These are crawlable, archivable browse pages that work without JS and complement Pagefind. Effort M. Source: [Pagination docs](https://www.11ty.dev/docs/pagination/), [quicktip: tag pages](https://www.11ty.dev/docs/quicktips/tag-pages/).
- [ ] **TEI → HTML with a custom template extension + CETEIcean**: The TEI Consortium's own website (live 2024-09) registers an `xml` extension. `getData` reads `titleStmt/title` via JSDOM, and `compile` runs CETEIcean's `domToHTML5` server-side to produce static TEI custom elements styled with CSS. It is under 30 lines and needs no XSLT server. Effort M–L. Source: [Cayless, "…TEI website…", Balisage Proceedings vol. 30](https://balisage.net/Proceedings/vol30/html/Cayless01/BalisageVol30-Cayless01.html).
- [ ] **TEI Publisher → static site**: `@teipublisher/pb-eleventy-plugin` crawls a running TEI Publisher at build time and saves `pb-view` responses as static files (`static` attribute). This suits editions already in TEI Publisher. Effort L. Source: [e-editiones "Going static"](https://www.e-editiones.org/posts/community-event-going-static/) (2022-12-06; check plugin is maintained).
- [ ] **Zotero bibliographies**: The simplest route is to Fetch `https://api.zotero.org/groups/<id>/items?format=bib&style=chicago-note-bibliography` (pre-formatted HTML) and cache it for a day. The richer route is `format=csljson` + `citation-js` to render citations with any CSL style. Existing plugins (`eleventy-plugin-citeproc` 2022, `eleventy-plugin-citations` 2024) are stale. Effort M. Sources: [Zotero Web API v3](https://www.zotero.org/support/dev/web_api/v3/basics) (unverified params re-checked), [citation-js](https://github.com/citation-js/citation-js).
- [ ] **One data source → map + list + GeoJSON**: Generate `places.geojson` from the same `_data/places.csv` that drives the HTML list (a `permalink: /data/places.geojson` template with `{{ places | toGeoJSON | dump | safe }}`). The map reads the file, so the map and the accessible list view never drift apart. Effort S. ↺ dogfood (mapping page). Source: pattern built from the [Custom data formats](https://www.11ty.dev/docs/data-custom/) and [Permalinks](https://www.11ty.dev/docs/permalinks/) docs.
- [ ] **"Last updated" from git**: Use `date: git Last Modified` in a directory data file. It shows provenance on finding aids and guides, which archivists care about. It is CPU-heavy, so enable it only in CI via an env check in a `.11tydata.js`. It needs `fetch-depth: 0` in `actions/checkout`, otherwise every page shows the clone date (the fetch-depth point is my inference). Effort S. ↺ dogfood. Source: [Content Dates](https://www.11ty.dev/docs/dates/).
- [ ] **Import legacy sites with `@11ty/import`**: `npx @11ty/import wordpress https://old-project.example.edu` converts a whole WordPress site (or RSS/Atom, Bluesky, Mastodon, even Wayback captures with `--until=2015`) to Markdown with co-located assets. It is resumable and repeatable. This is the rescue path for ageing WordPress/Omeka-era project sites (Omeka itself is not a listed source). Effort M. Source: [11ty/eleventy-import README](https://github.com/11ty/eleventy-import) (2.0.1, 2026-11-10), [WordPress migration docs](https://www.11ty.dev/docs/migrate/wordpress/).
- [ ] **Starters worth showing**: Eleventy LibDoc (a11y-first documentation starter with search, nested nav, print styles and i18n keys) is close to a guide or handbook site. base-blog v9 is the canonical reference config. Effort S. Sources: [eleventy-libdoc](https://eleventy-libdoc.netlify.app/) (v0.15.0; featured in [2025 in Review](https://www.11ty.dev/blog/review-2025/)), [eleventy-base-blog](https://github.com/11ty/eleventy-base-blog).
- [ ] **PDF display**: Raymond Camden's 2026 post on embedding PDFs in Eleventy is relevant for digitized reports and theses. Effort S. Source: [raymondcamden.com](https://www.raymondcamden.com/2026/10/21/adding-a-pdf-display-to-eleventy) (2026-10-21, not read in full: unverified approach).

## 10. CMS-friendly content modeling (Sveltia)

- [ ] **Match Sveltia's i18n to the folder layout**: Use `i18n: { structure: multiple_folders, locales: [en, es] }` at top level, collection level and field level. Field values are `true`/`translate` or `duplicate`. Duplicate non-translatable fields (dates, coordinates, IIIF URLs) so they can't drift between languages. Effort S. ↺ dogfood (cms page). Source: [Sveltia CMS i18n docs](https://sveltiacms.app/en/docs/i18n) (checked 2026-12-01).
- [ ] **Keep CMS content "boring"**: Flat front matter, Markdown body, no shortcodes in editor-authored content (the CMS preview can't render them), and images as plain `![alt](…)` (the Image transform handles them). Put layout, permalink and tags in directory data, and validate with `eleventyDataSchema`. Effort S. Sources: synthesis of the [Directory data](https://www.11ty.dev/docs/data-template-dir/), [Validate data](https://www.11ty.dev/docs/data-validate/) and [Image transform](https://www.11ty.dev/docs/plugins/image/) docs.
- [ ] **Make alt text required in the CMS**: Set `required: true` plus a `hint` on image `alt` fields, and pair it with `failOnError`/html-validate or pa11y in CI. Effort S. Source: Sveltia/Decap field options (unverified field-level hint syntax in Sveltia 5).
- [ ] **Watch Build Awesome Pro's "editable" model**: The announced Pro product would let you mark data fields `| editable` and commit inline edits back to git. That is relevant if Sveltia ever proves too heavy for curators. Nothing has shipped publicly yet (unverified status). Effort S (awareness). Source: [Collaborative Editing post](https://www.11ty.dev/blog/collaborative-editing/) (2026-04-21).

## 11. Dates and i18n formatting

- [ ] **Prefer `Intl.DateTimeFormat` over Luxon for display**: A 3-line filter `(d, lang) => new Intl.DateTimeFormat(lang, { dateStyle: "long", timeZone: "UTC" }).format(d)` gives localized en/es dates with no dependency. Keep Luxon only for parsing odd strings. base-blog still uses Luxon. Always pass `timeZone: "UTC"` to avoid the "off by one day" pitfall with YAML dates. Effort S. ↺ dogfood. Sources: [Content Dates](https://www.11ty.dev/docs/dates/) + [Common Pitfalls](https://www.11ty.dev/docs/pitfalls/), [MDN Intl.DateTimeFormat](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Intl/DateTimeFormat).
- [ ] **`addDateParsing` for archival dates and time zones**: Since v3.0 you can parse custom date strings or force a project time zone. It is also a hook for EDTF-ish values like `1923-uu` (map them to a sortable Date and keep the original string for display). Effort S–M. Source: [Content Dates: custom parsing](https://www.11ty.dev/docs/dates/#configuration-api-for-custom-date-parsing).
- [ ] **Intl for numbers and lists too**: `Intl.NumberFormat` (item counts, "1.234" vs "1,234") and `Intl.ListFormat` ("A, B y C") in filters keep the Spanish pages idiomatic. Effort S. ↺ dogfood. Source: MDN (stable).

## 12. Dependency hygiene, security and Node versions

- [ ] **Pin Node with `.nvmrc` + `engines` + `node-version-file`**: Node 26 became Active LTS on 2026-10-28, Node 24 entered Maintenance on 2026-10-20, and Node 22 reaches end-of-life on 2027-04-30. Image 7 and Fetch 6 need 22+, and v4 needs 22.15+. Add `.nvmrc` (`24` or `26`), `"engines": { "node": ">=22.15" }`, and use `node-version-file: .nvmrc` in `setup-node` so local and CI match. Effort S. ↺ dogfood (CI is hard-coded to 22). Source: [nodejs/Release schedule.json](https://github.com/nodejs/Release/blob/main/schedule.json) (checked 2026-12-01).
- [ ] **Dependabot with cooldown and grouping**: `.github/dependabot.yml` with weekly `npm` + `github-actions` updates. Group minor and patch updates into one PR. Use `cooldown: { default-days: 7 }` (Dependabot defaults to 3) so brand-new, possibly compromised releases aren't proposed immediately. This means less PR noise for a small team. Effort S. ↺ dogfood. Source: [Dependabot options reference](https://docs.github.com/en/code-security/dependabot/working-with-dependabot/dependabot-options-reference) (checked 2026-12-01).
- [ ] **npm `min-release-age`**: npm 11.10+ (Feb 2026) supports `min-release-age=7` in a project `.npmrc` (days). Installs then skip versions younger than a week, which defends against the 2025–26 wave of npm worm and takeover incidents. pnpm 11 enables a similar cooldown by default. Effort S. ↺ dogfood. Sources: [npm config docs](https://docs.npmjs.com/cli/v11/using-npm/config), [Socket](https://socket.dev/blog/npm-introduces-minimumreleaseage-and-bulk-oidc-configuration), [Simon Willison](https://simonwillison.net/2026/mar/24/package-managers-need-to-cool-down) (2026-03-24).
- [ ] **`npm ci --ignore-scripts` and SHA-pinned actions**: Install scripts are the usual malware vector, and Eleventy, Pagefind (prebuilt binary via optional deps) and Bootstrap don't need them. Pin actions to a full commit SHA with a version comment, as base-blog's sample workflow does, and let Dependabot bump them. sharp (used by eleventy-img) should still work with `--ignore-scripts` (unverified; test first). Effort S. ↺ dogfood. Sources: [Eleventy on GitHub Pages in 2026](https://eclecticdreams.com/blog/eleventy-on-github-pages.2026/) (2026-10-04), base-blog workflow.
- [ ] **Commit the lockfile and prefer few dependencies**: Eleventy core cut dependencies from 187 to 134 (v3.0 to v3.1.2), and v4 alphas go lower. Follow the same ethos: Intl over Luxon, Bundle plugin over Vite, vanilla JS over jQuery or frameworks. Fewer dependencies mean fewer emergency upgrades on a 10-year-old project site. Exact pins (`--save-exact`) are optional once a lockfile and Dependabot exist. Effort S. Sources: [Dependency Watch 2025](https://www.11ty.dev/blog/dependency-watch/) (2025-12-12), [npm security post](https://www.11ty.dev/blog/npm-security/) (2025-12-03).
- [ ] **Run the build in a container for reproducibility** (optional): One 2026 guide pins a Node LTS Alpine image by SHA and runs build, serve and audit through Docker Compose. This is overkill for most projects, but it fits archival "will this still build in 2032?" concerns. Effort M. Source: [Eleventy on GitHub Pages in 2026](https://eclecticdreams.com/blog/eleventy-on-github-pages.2026/) (2026-10-04).

## 13. Testing and linting

- [ ] **Smoke-test the build output with `node:test`**: A tiny `test/build.test.js` runs `new Eleventy("src", "_site").toJSON()` (the programmatic API) and asserts that key pages exist, that every `es` page has an `en` sibling, and that no page title is empty. No extra test framework is needed. Effort M. ↺ dogfood. Source: [Programmatic API](https://www.11ty.dev/docs/programmatic/) (exact `toJSON` return shape unverified for 3.1).
- [ ] **Prettier + markdownlint for content**: `markdownlint-cli2` catches heading-level jumps (which also hurt accessibility) and bare URLs in Markdown. Prettier keeps Nunjucks and JS consistent. Run both in CI or as a VS Code recommendation (`.vscode/extensions.json`). Effort S. ↺ dogfood. Source: tool READMEs (unverified current versions).
- [ ] **Debug mode for "why is my page missing?"**: Running `DEBUG=Eleventy* npx @11ty/eleventy` shows which files were found, ignored and written. Show people `DEBUG=Eleventy:TemplateWriter*` to narrow the output. Effort S. Source: [Debugging docs](https://www.11ty.dev/docs/debugging/).

## 14. Community and learning sources to cite on the site

- [ ] **Point readers to the right current sources**:
  - the 11ty Bundle newsletter and firehose (issue 97, 2026-11-19);
  - versioned docs at v0, v1, v2 and v3 subdomains, so readers on old projects read matching docs;
  - the docs' interactive playground ("try" page, build in browser);
  - Eleventy meetups.

  Warn that many blog posts are v0/v1-era: `.eleventy.js`, CommonJS, `| url` filter, `addPassthroughCopy` without mapping. Effort S. ↺ dogfood. Sources: [11tybundle.dev](https://11tybundle.dev/), [2025 in Review](https://www.11ty.dev/blog/review-2025/) (2026-01-05).

---

## Suggested new pages for the site

1. **Images** (Image transform, `sizes`, `eleventy:*` attributes, CI caching, IIIF-served images as the alternative).
2. **Working with collection data** (CSV/JSONL `addDataExtension`, pages-from-data, grouped facet pages, `eleventyDataSchema` validation, Google Sheets via Fetch).
3. **IIIF with Eleventy** (thumbnails from Image API, manifests via Fetch + `@iiif/parser`, viewer in `<is-land>`, publishing Level 0 manifests).
4. **Quality checks in CI** (pa11y-ci/axe, lychee, html-validate, a reusable workflow file to copy).
5. **SEO, sharing and citation metadata** (sitemap, absolute hreflang, Open Graph, favicons, Zotero-friendly `citation_*` tags, RSS feed plugin).
6. **Performance and big sites** (`--incremental`, emulated passthrough, Benchmark/CPU profiling, memory diagnosis before `--max-old-space-size`).
7. **Keeping a project healthy** (Node LTS + `.nvmrc`, Dependabot cooldown/groups, `min-release-age`, `--ignore-scripts`, SHA-pinned actions, Upgrade Helper).
8. **Eleventy → Build Awesome: what's changing** (rename, v4 breaking changes, when to upgrade).
9. **Drafts, previews and editorial workflow** (draft preprocessor, PR previews, Sveltia i18n field settings).
10. **TEI and bibliographies** (CETEIcean custom extension, TEI Publisher static plugin, Zotero API → CSL).
