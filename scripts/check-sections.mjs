import fs from "node:fs";
import assert from "node:assert/strict";
const page = (route) => fs.readFileSync(`dist${route}index.html`, "utf8");
const nav = page("/").match(/<nav class="nav"[^>]*>(.*?)<\/nav>/s)?.[1] ?? "";
const sitemap = fs.readFileSync("dist/sitemap.xml", "utf8");
const newSections = ["/c/world-affairs/", "/c/money/", "/geography/", "/c/entertainment/", "/c/celebrity/", "/c/science/"];
const oldSections = ["/c/world/", "/c/politics/", "/c/business/", "/c/technology/", "/c/culture/"];
const paths = [...newSections, ...oldSections];
const allArticles = fs.readdirSync("dist/p", { withFileTypes: true }).filter(x => x.isDirectory()).map(x => `/p/${x.name}/`);
const hasArticle = (html) => /href="\/p\/[^"]+\/"/.test(html);
for (const path of paths) {
  const html = page(path);
  assert(html.includes(`<link rel="canonical" href="https://thenationalangle.com${path}"`), path + " canonical");
  if (newSections.includes(path)) {
    assert.equal(nav.includes(`href="${path}"`), hasArticle(html), path + " active navigation");
    if (path !== "/geography/") assert.equal(sitemap.includes(`<loc>https://thenationalangle.com${path}</loc>`), hasArticle(html), path + " sitemap");
  } else {
    assert(page("/").includes(`href="${path}"`), path + " archive access");
  }
}
for (const path of allArticles) {
  const html = page(path);
  const pill = html.match(/<a class="pill" href="([^"]+)">/)?.[1];
  assert(paths.includes(pill), path + " primary category link");
  assert(page(pill).includes(`href="${path}"`), path + " archive membership");
}
console.log(`Verified editorial and legacy routes, navigation, sitemap and ${allArticles.length} primary category links.`);
