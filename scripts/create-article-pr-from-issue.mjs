import fs from "node:fs";
import path from "node:path";
import { toPublicationTitleCase } from "./publication-style.mjs";

const categories = new Map([
  ["world", "World"],
  ["politics", "Politics"],
  ["business", "Business"],
  ["technology", "Technology"],
  ["culture", "Culture"],
  ["incredible stories", "Culture"],
]);

const contentTypes = new Map([
  ["image/jpeg", "jpg"],
  ["image/png", "png"],
  ["image/webp", "webp"],
  ["image/gif", "gif"],
]);

function fail(message) {
  console.error(message);
  process.exit(1);
}

function cleanResponse(value = "") {
  const trimmed = value.trim();
  return trimmed === "_No response_" ? "" : trimmed;
}

function parseIssueForm(body) {
  const sections = {};
  const pattern = /^###\s+(.+?)\s*\r?\n([\s\S]*?)(?=\r?\n###\s+|\s*$)/gm;
  for (const match of body.matchAll(pattern)) {
    sections[match[1].trim().toLowerCase()] = cleanResponse(match[2]);
  }
  return sections;
}

function yamlString(value) {
  return `"${String(value).replaceAll("\\", "\\\\").replaceAll('"', '\\"')}"`;
}

function slugify(value) {
  return value
    .toLowerCase()
    .replace(/['’]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

function currentDate() {
  return new Date().toISOString().slice(0, 10);
}

function currentTime() {
  return new Date().toISOString().slice(11, 16);
}

function normalizeBody(body) {
  return body
    .replace(/^\uFEFF/, "")
    .replace(/^---\r?\n[\s\S]*?\r?\n---\r?\n/, "")
    .replace(/^#\s+/gm, "## ")
    .replace(/^(#{2,3})\s+(.+)$/gm, (_match, marks, heading) => `${marks} ${toPublicationTitleCase(heading)}`)
    .trim();
}

function wordCount(body) {
  return body.split(/\s+/).filter(Boolean).length;
}

function parseTags(value) {
  return value
    .split(",")
    .map((tag) => tag.trim())
    .filter(Boolean);
}

function parseSources(value) {
  return value
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => {
      const [title, ...urlParts] = line.split("|");
      const url = urlParts.join("|").trim();
      return { title: title.trim(), url };
    })
    .filter((source) => source.title && /^https?:\/\//i.test(source.url));
}

function findImageUrl(value) {
  const markdown = value.match(/!\[[^\]]*\]\((https?:\/\/[^)\s]+)\)/i);
  if (markdown) return markdown[1];
  const rawUrl = value.match(/https?:\/\/\S+/i);
  return rawUrl ? rawUrl[0].replace(/[)>.,]+$/, "") : "";
}

async function downloadImage(url, slug) {
  if (!url) fail("Cover Image must include an uploaded image or direct image URL.");

  const response = await fetch(url, {
    headers: {
      "User-Agent": "The National Angle article submission workflow",
      ...(process.env.GITHUB_TOKEN ? { Authorization: `Bearer ${process.env.GITHUB_TOKEN}` } : {}),
    },
  });

  if (!response.ok) fail(`Could not download cover image: ${response.status} ${response.statusText}`);

  const contentType = response.headers.get("content-type")?.split(";")[0].toLowerCase() ?? "";
  const extension = contentTypes.get(contentType) ?? path.extname(new URL(url).pathname).replace(".", "").toLowerCase();
  if (!["jpg", "jpeg", "png", "webp", "gif"].includes(extension)) {
    fail(`Cover image must be jpg, png, webp, or gif. Received: ${contentType || "unknown"}`);
  }

  const normalizedExtension = extension === "jpeg" ? "jpg" : extension;
  const imagePath = path.join("public", "posts", `${slug}.${normalizedExtension}`);
  if (fs.existsSync(imagePath)) fail(`Image already exists: ${imagePath}`);

  const buffer = Buffer.from(await response.arrayBuffer());
  fs.mkdirSync(path.dirname(imagePath), { recursive: true });
  fs.writeFileSync(imagePath, buffer);
  return `/${imagePath.replaceAll(path.sep, "/").replace(/^public\//, "")}`;
}

function writeGithubEnv(values) {
  const envPath = process.env.GITHUB_ENV;
  if (!envPath) return;
  const lines = Object.entries(values).map(([key, value]) => `${key}=${String(value).replace(/\r?\n/g, " ")}`);
  fs.appendFileSync(envPath, `${lines.join("\n")}\n`);
}

const eventPath = process.env.GITHUB_EVENT_PATH;
if (!eventPath) fail("GITHUB_EVENT_PATH is required.");

const event = JSON.parse(fs.readFileSync(eventPath, "utf8"));
const issue = event.issue;
if (!issue?.body) fail("Issue body is missing.");

const form = parseIssueForm(issue.body);
const title = toPublicationTitleCase(form.title);
const deck = form.deck;
const category = categories.get((form.category ?? "").toLowerCase());
const publishDate = form["publish date"] || currentDate();
const publishTime = form["publish time"] || currentTime();
const tags = parseTags(form.tags ?? "");
const sources = parseSources(form.sources ?? "");
const body = normalizeBody(form["article body"] ?? "");
const featured = /^yes$/i.test(form["feature on homepage"] ?? "");

if (!title) fail("Title is required.");
if (!deck) fail("Deck is required.");
if (!category) fail("Category must be World, Politics, Business, Technology, or Incredible Stories.");
if (!/^\d{4}-\d{2}-\d{2}$/.test(publishDate)) fail("Publish Date must use YYYY-MM-DD.");
if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(publishTime)) fail("Publish Time must use HH:mm.");

const count = wordCount(body);
if (count < 80) fail("Article Body must contain at least 80 words.");
if (count > 660) fail(`Article Body is ${count} words. Keep submissions under about 660 words for a 3-minute read.`);

const slug = slugify(title);
const articlePath = path.join("src", "content", "posts", `${publishDate}-${slug}.md`);
if (fs.existsSync(articlePath)) fail(`Article already exists: ${articlePath}`);

const cover = await downloadImage(findImageUrl(form["cover image"] ?? ""), slug);

const sourceYaml = sources.length
  ? `\n${sources.map((source) => `  - title: ${yamlString(source.title)}\n    url: ${yamlString(source.url)}`).join("\n")}`
  : "[]";

const markdown = `---
title: ${yamlString(title)}
deck: ${yamlString(deck)}
category: ${yamlString(category)}
publishDate: ${yamlString(publishDate)}
publishTime: ${yamlString(publishTime)}
author: "The National Angle Desk"
tags: ${JSON.stringify(tags)}
cover: ${yamlString(cover)}
sources: ${sourceYaml}
featured: ${featured}
---

${body}
`;

fs.mkdirSync(path.dirname(articlePath), { recursive: true });
fs.writeFileSync(articlePath, markdown, "utf8");

writeGithubEnv({
  ARTICLE_TITLE: title,
  ARTICLE_BRANCH: `article/${issue.number}-${slug}`.slice(0, 120),
  ARTICLE_PATH: articlePath,
});

console.log(`Created ${articlePath}`);
console.log(`Cover: ${cover}`);
console.log(`Words: ${count}`);
