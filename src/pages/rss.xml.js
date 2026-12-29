import { getCollection } from "astro:content";
import { sortPostsNewest } from "../lib/posts";
import { coverFor } from "../lib/covers";

function escapeXml(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&apos;");
}

function publishedAt(post) {
  // Article timestamps and the news sitemap use UTC.
  return new Date(`${post.data.publishDate}T${post.data.publishTime ?? "00:00"}:00Z`);
}

export async function GET({ site }) {
  const base = site ?? new URL("https://thenationalangle.com");
  const now = Date.now();
  // Preserve the existing feed's 50-item selection, including the cutoff
  // when older posts share a publication date; order those items by time.
  const posts = sortPostsNewest((await getCollection("posts"))
    .filter((post) => publishedAt(post).getTime() <= now)
    .sort((a, b) => b.data.publishDate.localeCompare(a.data.publishDate))
    .slice(0, 50));

  const items = posts
    .map((p) => {
      // Keep historical RSS IDs unchanged, even though canonical links have a slash.
      const guid = escapeXml(new URL(`/p/${p.slug}`, base).toString());
      const link = escapeXml(new URL(`/p/${p.slug}/`, base).toString());
      // Reference the same public preview advertised in the article's Open Graph data.
      const preview = p.data.shareImage?.path ?? coverFor(p);
      const imageUrl = escapeXml(new URL(preview, base).toString());
      const caption = p.data.shareImage?.alt ?? p.data.coverCaption;
      const categories = [...new Set([p.data.category, ...p.data.tags])]
        .map((category) => `<category>${escapeXml(category)}</category>`)
        .join("\n        ");
      const dimensions = p.data.shareImage
        ? ` width="${p.data.shareImage.width}" height="${p.data.shareImage.height}"`
        : "";
      return `
      <item>
        <title>${escapeXml(p.data.title)}</title>
        <link>${link}</link>
        <guid>${guid}</guid>
        <pubDate>${publishedAt(p).toUTCString()}</pubDate>
        <description>${escapeXml(p.data.deck)}</description>
        <dc:creator>${escapeXml(p.data.author)}</dc:creator>
        ${categories}
        <media:thumbnail url="${imageUrl}"${dimensions} />
        ${caption ? `<media:description type="plain">${escapeXml(caption)}</media:description>` : ""}
      </item>
    `.trim();
    })
    .join("\n");

  const feed = escapeXml(new URL("/rss.xml", base).toString());
  const xml = `<?xml version="1.0" encoding="UTF-8" ?>
  <rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom"
    xmlns:dc="http://purl.org/dc/elements/1.1/" xmlns:media="http://search.yahoo.com/mrss/">
    <channel>
      <title>The National Angle</title>
      <link>${escapeXml(base)}</link>
      <description>The angle behind the headline.</description>
      <language>en</language>
      <atom:link href="${feed}" rel="self" type="application/rss+xml" />
      ${items}
    </channel>
  </rss>`;

  return new Response(xml, {
    headers: { "Content-Type": "application/xml; charset=utf-8" },
  });
}
