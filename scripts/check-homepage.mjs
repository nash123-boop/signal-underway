import fs from "node:fs";
import path from "node:path";

// Every built article must be directly discoverable on the homepage, even with JavaScript off.
const homepage = fs.readFileSync("dist/index.html", "utf8");
const articleDirectory = "dist/p";
const articles = fs.readdirSync(articleDirectory, { withFileTypes: true })
  .filter((entry) => entry.isDirectory() && fs.existsSync(path.join(articleDirectory, entry.name, "index.html")))
  .map((entry) => `/p/${entry.name}/`);
const linked = new Set([...homepage.matchAll(/href="(\/p\/[^"]+\/)"/g)].map((match) => match[1]));
const missing = articles.filter((url) => !linked.has(url));
const extra = [...linked].filter((url) => !articles.includes(url));
const feedCards = [...homepage.matchAll(/<a class="storyCard" href="(\/p\/[^"]+\/)"/g)].map((match) => match[1]);
if (missing.length || extra.length || feedCards.length !== Math.max(0, articles.length - 5)
    || new Set(feedCards).size !== feedCards.length) {
  console.error("Homepage archive check failed.", { missing, extra, feedCards: feedCards.length, expected: Math.max(0, articles.length - 5) });
  process.exit(1);
}
console.log(`Verified ${articles.length} distinct homepage article links and ${feedCards.length} archive cards.`);
