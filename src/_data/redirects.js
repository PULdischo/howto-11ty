// Pages that moved: the site became bilingual (2026-12) and some slugs were
// renamed. Each old URL gets a small redirect page so existing links keep working.
const moved = {
  installation: "getting-started",
  "eleventy-js": "configuration",
  "netlify-CMS": "cms",
};
const slugs = [
  "installation", "how-11ty-works", "eleventy-js", "data", "multilingual-sites",
  "netlify-CMS", "mapping", "search", "deployment",
];
export default [
  ...slugs.map((slug) => ({ from: `/${slug}/`, to: `/en/${moved[slug] ?? slug}/` })),
  ...Object.entries(moved).flatMap(([old, now]) =>
    ["en", "es"].map((lang) => ({ from: `/${lang}/${old}/`, to: `/${lang}/${now}/` }))),
];
