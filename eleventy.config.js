import { HtmlBasePlugin, I18nPlugin } from "@11ty/eleventy";
import navigationPlugin from "@11ty/eleventy-navigation";
import syntaxHighlight from "@11ty/eleventy-plugin-syntaxhighlight";

/** @param {import("@11ty/eleventy/UserConfig").default} eleventyConfig */
export default function (eleventyConfig) {
  // Rewrites root-relative URLs (href="/assets/...") to include pathPrefix,
  // so templates never need the old `| url` filter.
  eleventyConfig.addPlugin(HtmlBasePlugin);
  eleventyConfig.addPlugin(I18nPlugin, { defaultLanguage: "en", errorMode: "never" });
  eleventyConfig.addPlugin(navigationPlugin);
  eleventyConfig.addPlugin(syntaxHighlight);

  // Every page uses the default layout unless its front matter says otherwise.
  eleventyConfig.addGlobalData("layout", "default.njk");

  // One collection per language (collections.en, collections.es) for navigation.
  for (const lang of ["en", "es"]) {
    eleventyConfig.addCollection(lang, (api) => api.getFilteredByGlob(`src/${lang}/**/*`));
  }

  eleventyConfig.addPassthroughCopy({ "src/assets": "assets" });
  // Sveltia CMS: copy admin/ as-is and don't render admin/index.html as a template.
  eleventyConfig.addPassthroughCopy("src/admin");
  eleventyConfig.ignores.add("src/admin/**");
  // Self-host Bootstrap from node_modules instead of a CDN.
  eleventyConfig.addPassthroughCopy({
    "node_modules/bootstrap/dist/css/bootstrap.min.css": "assets/vendor/bootstrap.min.css",
    "node_modules/bootstrap/dist/js/bootstrap.bundle.min.js": "assets/vendor/bootstrap.bundle.min.js",
    // Colors for the code blocks marked up by the syntax highlighting plugin.
    "node_modules/prismjs/themes/prism.min.css": "assets/vendor/prism.min.css",
  });
}

export const config = {
  dir: { input: "src" },
  // GitHub Pages project sites live under /<repo>/; CI sets PATH_PREFIX.
  pathPrefix: process.env.PATH_PREFIX || "/",
};
